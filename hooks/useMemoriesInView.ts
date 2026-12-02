"use client";

import { useMemo } from "react";
import type { Memory } from "@/types/memory";
import { useMap } from "@/components/providers/MapProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";

/** Filtered echoes inside the current map viewport. */
export function useMemoriesInView(): Memory[] {
  const { viewport } = useMap();
  const { filtered } = useMemories();
  return useMemo(() => {
    const b = viewport.bounds;
    if (!b) return filtered;
    const [w, s, e, n] = b;
    return filtered.filter(
      (m) =>
        m.location.longitude >= w && m.location.longitude <= e && m.location.latitude >= s && m.location.latitude <= n,
    );
  }, [filtered, viewport.bounds]);
}
