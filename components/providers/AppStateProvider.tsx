"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Emotion, LatLng } from "@/types/memory";
import { isEmotion } from "@/data/categories";
import { KEYS, isBoolean, isNullableLatLng, readStorage, writeStorage } from "@/lib/storage";
import { useGeolocation, type GeoPosition, type GeoStatus } from "@/hooks/useGeolocation";

interface Toast {
  id: number;
  message: string;
}

interface SimulatedLocation extends LatLng {
  label?: string;
}

interface AppStateValue {
  hydrated: boolean;

  /** Empty array = all emotions. */
  filters: Emotion[];
  toggleFilter: (e: Emotion) => void;
  clearFilters: () => void;

  introSeen: boolean;
  setIntroSeen: (v: boolean) => void;

  demoMode: boolean;
  setDemoMode: (v: boolean) => void;
  simulatedLocation: SimulatedLocation | null;
  setSimulatedLocation: (v: SimulatedLocation | null) => void;

  geoStatus: GeoStatus;
  realPosition: GeoPosition | null;
  requestLocation: () => Promise<GeoPosition | null>;
  /** The position used for distance/unlocking: simulated (demo) wins over real. */
  effectivePosition: LatLng | null;

  toast: Toast | null;
  showToast: (message: string) => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const isEmotionArray = (v: unknown): v is Emotion[] => Array.isArray(v) && v.every(isEmotion);
const isSim = (v: unknown): v is SimulatedLocation | null => isNullableLatLng(v);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [filters, setFilters] = useState<Emotion[]>([]);
  const [introSeen, setIntroSeenState] = useState(true);
  const [demoMode, setDemoModeState] = useState(false);
  const [simulatedLocation, setSimState] = useState<SimulatedLocation | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const geo = useGeolocation();

  // Hydrate from storage after mount so server and first client render match.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage */
    setFilters(readStorage(KEYS.filters, isEmotionArray, []));
    setIntroSeenState(readStorage(KEYS.introSeen, isBoolean, false));
    setDemoModeState(readStorage(KEYS.demoMode, isBoolean, false));
    setSimState(readStorage(KEYS.simulatedLocation, isSim, null));
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const toggleFilter = useCallback((e: Emotion) => {
    setFilters((prev) => {
      const next = prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e];
      writeStorage(KEYS.filters, next);
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFilters([]);
    writeStorage(KEYS.filters, []);
  }, []);

  const setIntroSeen = useCallback((v: boolean) => {
    setIntroSeenState(v);
    writeStorage(KEYS.introSeen, v);
  }, []);

  const setDemoMode = useCallback((v: boolean) => {
    setDemoModeState(v);
    writeStorage(KEYS.demoMode, v);
    if (!v) {
      setSimState(null);
      writeStorage(KEYS.simulatedLocation, null);
    }
  }, []);

  const setSimulatedLocation = useCallback((v: SimulatedLocation | null) => {
    setSimState(v);
    writeStorage(KEYS.simulatedLocation, v);
  }, []);

  const showToast = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const { start: geoStart, status: geoStatus, position: realPosition } = geo;
  const requestLocation = useCallback(async () => {
    const pos = await geoStart();
    if (!pos) showToast("You can still explore the city without sharing your location.");
    return pos;
  }, [geoStart, showToast]);

  const effectivePosition = useMemo<LatLng | null>(() => {
    if (demoMode && simulatedLocation) return simulatedLocation;
    return realPosition ? { latitude: realPosition.latitude, longitude: realPosition.longitude } : null;
  }, [demoMode, simulatedLocation, realPosition]);

  const value = useMemo<AppStateValue>(
    () => ({
      hydrated,
      filters,
      toggleFilter,
      clearFilters,
      introSeen,
      setIntroSeen,
      demoMode,
      setDemoMode,
      simulatedLocation,
      setSimulatedLocation,
      geoStatus,
      realPosition,
      requestLocation,
      effectivePosition,
      toast,
      showToast,
    }),
    [
      hydrated,
      filters,
      toggleFilter,
      clearFilters,
      introSeen,
      setIntroSeen,
      demoMode,
      setDemoMode,
      simulatedLocation,
      setSimulatedLocation,
      geoStatus,
      realPosition,
      requestLocation,
      effectivePosition,
      toast,
      showToast,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
