"use client";

import { useEffect, useState } from "react";
import { resolvePhoto } from "@/lib/photos";

/** Resolves a PhotoRef src to a displayable URL (or null while loading / if missing). */
export function usePhoto(src: string | undefined) {
  const direct = src && !src.startsWith("idb:") && !src.startsWith("fs:") ? src : null;
  const [resolved, setResolved] = useState<{ src: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!src || direct) return;
    let alive = true;
    resolvePhoto(src).then((url) => {
      if (alive) setResolved({ src, url });
    });
    return () => {
      alive = false;
    };
  }, [src, direct]);

  if (direct) return { url: direct, loading: false };
  if (!src) return { url: null, loading: false };
  const match = resolved?.src === src ? resolved : null;
  return { url: match?.url ?? null, loading: !match };
}
