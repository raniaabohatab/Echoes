"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type GeoStatus = "idle" | "requesting" | "active" | "denied" | "unavailable";

export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Opt-in geolocation. Nothing is requested until `start()` is called from a
 * deliberate user action. Positions live only in memory — never persisted.
 */
export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const watchId = useRef<number | null>(null);
  const firstFix = useRef<((p: GeoPosition | null) => void) | null>(null);

  const stop = useCallback(() => {
    if (watchId.current != null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchId.current);
    }
    watchId.current = null;
  }, []);

  /** Resolves with the first fix, or null if permission is denied/unavailable. */
  const start = useCallback((): Promise<GeoPosition | null> => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      return Promise.resolve(null);
    }
    if (watchId.current != null && position) return Promise.resolve(position);
    setStatus("requesting");
    return new Promise((resolve) => {
      firstFix.current = resolve;
      stop();
      watchId.current = navigator.geolocation.watchPosition(
        (pos) => {
          const p = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          };
          setPosition(p);
          setStatus("active");
          firstFix.current?.(p);
          firstFix.current = null;
        },
        (err) => {
          setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
          stop();
          firstFix.current?.(null);
          firstFix.current = null;
        },
        { enableHighAccuracy: true, maximumAge: 15_000, timeout: 20_000 },
      );
    });
  }, [position, stop]);

  useEffect(() => stop, [stop]);

  return { status, position, start, stop };
}
