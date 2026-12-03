"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Memory, ReportReason, SavedEntry } from "@/types/memory";
import { DEMO_MEMORIES } from "@/data/memories";
import { isFirebaseConfigured } from "@/lib/firebase";
import { createLocalRepository } from "@/lib/repository/local";
import { createFirestoreRepository } from "@/lib/repository/firestore";
import type { EchoRepository, PublishInput } from "@/lib/repository/types";
import { KEYS, clearAllStorage, isStringArray, readStorage, writeStorage } from "@/lib/storage";
import { haversineMeters } from "@/lib/distance";
import { clearLocalPhotos } from "@/lib/photos";
import { useAuth } from "./AuthProvider";
import { useAppState } from "./AppStateProvider";

export interface MemoryAccess {
  /** True when the full story may be shown. */
  unlocked: boolean;
  /** Metres from the effective position, when known. */
  distance: number | null;
  /** Why it's unlocked: open, own, nearby, or previously discovered in person. */
  reason: "open" | "own" | "nearby" | "discovered" | "locked";
}

interface MemoriesValue {
  /** Every echo the visitor can see (demo + created, minus locally hidden). */
  memories: Memory[];
  /** `memories` narrowed by the active emotion filters. */
  filtered: Memory[];
  byId: (id: string) => Memory | undefined;
  createdStatus: "loading" | "ready" | "error";

  saved: SavedEntry[];
  isSaved: (id: string) => boolean;
  toggleSave: (id: string) => Promise<boolean | null>;

  mine: Memory[];
  publish: (input: PublishInput) => Promise<Memory>;
  update: (id: string, input: PublishInput) => Promise<void>;
  remove: (id: string) => Promise<void>;

  access: (m: Memory) => MemoryAccess;

  hidden: string[];
  /** Records a report (cloud mode only). Call `hideLocally` afterwards. */
  report: (id: string, reason: ReportReason) => Promise<{ sentToServer: boolean }>;
  hideLocally: (id: string) => void;
  unhideAll: () => void;
  resetLocalData: () => void;
}

const MemoriesContext = createContext<MemoriesValue | null>(null);

export function MemoriesProvider({ children }: { children: React.ReactNode }) {
  const { user, requireAccount, getUid } = useAuth();
  const { filters, effectivePosition, hydrated } = useAppState();
  const uid = user?.uid ?? null;

  const repo = useMemo<EchoRepository>(
    () => (isFirebaseConfigured ? createFirestoreRepository() : createLocalRepository()),
    [],
  );

  const [created, setCreated] = useState<Memory[]>([]);
  const [createdStatus, setCreatedStatus] = useState<"loading" | "ready" | "error">("loading");
  const [saved, setSaved] = useState<SavedEntry[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [discovered, setDiscovered] = useState<string[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    return repo.subscribeCreated(
      uid,
      (list) => {
        setCreated(list);
        setCreatedStatus("ready");
      },
      () => setCreatedStatus("error"),
    );
  }, [repo, uid, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    return repo.subscribeSaved(uid, setSaved);
  }, [repo, uid, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    /* eslint-disable react-hooks/set-state-in-effect -- hydration from localStorage */
    setHidden(readStorage(KEYS.hidden, isStringArray, []));
    setDiscovered(readStorage(KEYS.discovered, isStringArray, []));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [hydrated]);

  const memories = useMemo(() => {
    const seen = new Set<string>();
    const all: Memory[] = [];
    for (const m of [...created, ...DEMO_MEMORIES]) {
      if (seen.has(m.id) || hidden.includes(m.id)) continue;
      seen.add(m.id);
      all.push(m);
    }
    return all;
  }, [created, hidden]);

  const filtered = useMemo(
    () => (filters.length ? memories.filter((m) => filters.includes(m.emotion)) : memories),
    [memories, filters],
  );

  const index = useMemo(() => new Map(memories.map((m) => [m.id, m])), [memories]);
  const byId = useCallback((id: string) => index.get(id), [index]);

  const mine = useMemo(() => created.filter((m) => m.isLocallyCreated), [created]);

  // Remember locked echoes once the visitor (or their simulated self) has been close.
  useEffect(() => {
    if (!effectivePosition) return;
    const newly = memories
      .filter(
        (m) =>
          m.isProximityLocked &&
          !discovered.includes(m.id) &&
          haversineMeters(effectivePosition, m.location) <= m.unlockRadiusMeters,
      )
      .map((m) => m.id);
    if (newly.length) {
      const next = [...discovered, ...newly];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from position changes
      setDiscovered(next);
      writeStorage(KEYS.discovered, next);
    }
  }, [effectivePosition, memories, discovered]);

  const access = useCallback(
    (m: Memory): MemoryAccess => {
      const distance = effectivePosition ? haversineMeters(effectivePosition, m.location) : null;
      if (!m.isProximityLocked) return { unlocked: true, distance, reason: "open" };
      if (m.isLocallyCreated) return { unlocked: true, distance, reason: "own" };
      if (distance != null && distance <= m.unlockRadiusMeters) return { unlocked: true, distance, reason: "nearby" };
      if (discovered.includes(m.id)) return { unlocked: true, distance, reason: "discovered" };
      return { unlocked: false, distance, reason: "locked" };
    },
    [effectivePosition, discovered],
  );

  const savedIds = useMemo(() => new Set(saved.map((s) => s.id)), [saved]);
  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);

  /** Resolves to the new saved state, or null if the visitor still needs to sign in. */
  const toggleSave = useCallback(
    (id: string) =>
      new Promise<boolean | null>((resolve, reject) => {
        const next = !savedIds.has(id);
        let ran = false;
        requireAccount("Sign in to keep echoes in your collection.", () => {
          ran = true;
          repo.setSaved(id, next, getUid()).then(() => resolve(next), reject);
        });
        if (!ran && isFirebaseConfigured && !getUid()) resolve(null);
      }),
    [savedIds, requireAccount, repo, getUid],
  );

  const publish = useCallback((input: PublishInput) => repo.create(input, getUid()), [repo, getUid]);
  const update = useCallback((id: string, input: PublishInput) => repo.update(id, input, getUid()), [repo, getUid]);
  const remove = useCallback((id: string) => repo.remove(id, getUid()), [repo, getUid]);

  const hideLocally = useCallback((id: string) => {
    setHidden((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      writeStorage(KEYS.hidden, next);
      return next;
    });
  }, []);

  const report = useCallback(
    async (id: string, reason: ReportReason) => ({ sentToServer: await repo.report(id, reason, getUid()) }),
    [repo, getUid],
  );

  const unhideAll = useCallback(() => {
    setHidden([]);
    writeStorage(KEYS.hidden, []);
  }, []);

  const resetLocalData = useCallback(() => {
    clearAllStorage();
    // A full reload is intentional: it drops every in-memory copy of local state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    clearLocalPhotos().finally(() => window.location.assign("/"));
  }, []);

  const value = useMemo<MemoriesValue>(
    () => ({
      memories,
      filtered,
      byId,
      createdStatus,
      saved,
      isSaved,
      toggleSave,
      mine,
      publish,
      update,
      remove,
      access,
      hidden,
      report,
      hideLocally,
      unhideAll,
      resetLocalData,
    }),
    [memories, filtered, byId, createdStatus, saved, isSaved, toggleSave, mine, publish, update, remove, access, hidden, report, hideLocally, unhideAll, resetLocalData],
  );

  return <MemoriesContext.Provider value={value}>{children}</MemoriesContext.Provider>;
}

export function useMemories() {
  const ctx = useContext(MemoriesContext);
  if (!ctx) throw new Error("useMemories must be used within MemoriesProvider");
  return ctx;
}
