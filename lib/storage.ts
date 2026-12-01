/**
 * Versioned local storage.
 *
 * Every key is namespaced as `echoes:v1:<name>` and stored as
 * `{ v: 1, data }`. Reads validate the payload and fall back gracefully when
 * storage is missing, blocked (private mode) or corrupted.
 */

export const STORAGE_VERSION = 1;
const PREFIX = `echoes:v${STORAGE_VERSION}:`;

export const KEYS = {
  saved: "saved",
  created: "created",
  draft: "draft",
  filters: "filters",
  introSeen: "intro-seen",
  demoMode: "demo-mode",
  simulatedLocation: "simulated-location",
  hidden: "hidden",
  discovered: "discovered",
  theme: "theme",
  social: "social",
} as const;

export type StorageKey = (typeof KEYS)[keyof typeof KEYS];

type Validator<T> = (value: unknown) => value is T;

export function readStorage<T>(key: StorageKey, validate: Validator<T>, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      (parsed as { v?: unknown }).v === STORAGE_VERSION &&
      validate((parsed as { data?: unknown }).data)
    ) {
      return (parsed as { data: T }).data;
    }
    // Corrupted or from an unknown version: discard quietly.
    window.localStorage.removeItem(PREFIX + key);
    return fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: StorageKey, data: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify({ v: STORAGE_VERSION, data }));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: StorageKey) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** Remove every Echoes key (any version). */
export function clearAllStorage() {
  try {
    const doomed: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("echoes:")) doomed.push(k);
    }
    doomed.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

/* ---------- small validators ---------- */

export const isString = (v: unknown): v is string => typeof v === "string";
export const isBoolean = (v: unknown): v is boolean => typeof v === "boolean";
export const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
export const isLatLng = (v: unknown): v is { latitude: number; longitude: number } =>
  !!v &&
  typeof v === "object" &&
  Number.isFinite((v as { latitude?: unknown }).latitude) &&
  Number.isFinite((v as { longitude?: unknown }).longitude);
export const isNullableLatLng = (v: unknown): v is { latitude: number; longitude: number } | null =>
  v === null || isLatLng(v);
