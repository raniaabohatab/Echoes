"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { Map as MLMap } from "maplibre-gl";
import type { LatLng } from "@/types/memory";
import { STOCKHOLM } from "@/lib/map-config";
import { prefersReducedMotion } from "@/lib/motion";

export type MapMode = "explore" | "pick" | "hidden";

export interface Viewport {
  center: LatLng;
  zoom: number;
  /** [west, south, east, north] */
  bounds: [number, number, number, number] | null;
}

interface FlyOptions {
  zoom?: number;
  /** Pixel offset so the point lands clear of sheets/panels. */
  offset?: [number, number];
  duration?: number;
}

interface MapContextValue {
  mapRef: React.RefObject<MLMap | null>;
  status: "loading" | "ready" | "error";
  setStatus: (s: "loading" | "ready" | "error") => void;
  retryKey: number;
  retry: () => void;

  mode: MapMode;
  setMode: (m: MapMode) => void;

  selectedId: string | null;
  select: (id: string | null) => void;

  viewport: Viewport;
  setViewport: (v: Viewport) => void;
  cityName: string;
  setCityName: (c: string) => void;

  /** The id of a just-published echo, to play its arrival animation. */
  arrivingId: string | null;
  setArrivingId: (id: string | null) => void;

  flyTo: (target: LatLng, opts?: FlyOptions) => void;
  zoomBy: (delta: number) => void;
}

const MapContext = createContext<MapContextValue | null>(null);

export function MapProvider({ children }: { children: React.ReactNode }) {
  const mapRef = useRef<MLMap | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retryKey, setRetryKey] = useState(0);
  const [mode, setMode] = useState<MapMode>("explore");
  const [selectedId, select] = useState<string | null>(null);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const [cityName, setCityName] = useState("Stockholm");
  const [viewport, setViewport] = useState<Viewport>({ center: STOCKHOLM, zoom: 12.6, bounds: null });

  const retry = useCallback(() => {
    setStatus("loading");
    setRetryKey((k) => k + 1);
  }, []);

  const flyTo = useCallback((target: LatLng, opts: FlyOptions = {}) => {
    const map = mapRef.current;
    if (!map) return;
    const center: [number, number] = [target.longitude, target.latitude];
    const zoom = opts.zoom ?? Math.max(map.getZoom(), 15);
    if (prefersReducedMotion()) {
      map.jumpTo({ center, zoom });
      if (opts.offset) map.panBy([-opts.offset[0], -opts.offset[1]], { duration: 0 });
      return;
    }
    map.flyTo({
      center,
      zoom,
      ...(opts.offset ? { offset: opts.offset } : {}),
      duration: opts.duration ?? 900,
      curve: 1.3,
      essential: true,
    });
  }, []);

  const zoomBy = useCallback((delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: map.getZoom() + delta, duration: prefersReducedMotion() ? 0 : 300 });
  }, []);

  const value = useMemo<MapContextValue>(
    () => ({
      mapRef,
      status,
      setStatus,
      retryKey,
      retry,
      mode,
      setMode,
      selectedId,
      select,
      viewport,
      setViewport,
      cityName,
      setCityName,
      arrivingId,
      setArrivingId,
      flyTo,
      zoomBy,
    }),
    [status, retryKey, retry, mode, selectedId, viewport, cityName, arrivingId, flyTo, zoomBy],
  );

  return <MapContext.Provider value={value}>{children}</MapContext.Provider>;
}

export function useMap() {
  const ctx = useContext(MapContext);
  if (!ctx) throw new Error("useMap must be used within MapProvider");
  return ctx;
}
