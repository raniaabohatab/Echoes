"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { EchoComment, EchoStats } from "@/types/memory";
import { createSocialRepository } from "@/lib/social";
import { useAuth } from "./AuthProvider";

interface SocialValue {
  stats: Record<string, EchoStats | undefined>;
  /** Fetch counts for an echo once (cached). */
  load: (echoId: string) => void;
  toggleLike: (echoId: string) => void;
  subscribeComments: (echoId: string, cb: (c: EchoComment[]) => void) => () => void;
  addComment: (echoId: string, text: string) => Promise<boolean>;
  deleteComment: (echoId: string, commentId: string) => Promise<void>;
}

const SocialContext = createContext<SocialValue | null>(null);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const { user, getUid, requireAccount } = useAuth();
  const repo = useMemo(() => createSocialRepository(), []);
  const [stats, setStats] = useState<Record<string, EchoStats | undefined>>({});
  const requested = useRef(new Set<string>());
  const uid = user?.uid ?? null;
  const statsRef = useRef(stats);
  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  // Re-fetch "liked by me" when the visitor signs in or out.
  useEffect(() => {
    requested.current.clear();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset cache on identity change
    setStats({});
  }, [uid]);

  const load = useCallback(
    (echoId: string) => {
      if (requested.current.has(echoId)) return;
      requested.current.add(echoId);
      repo
        .getStats(echoId, getUid())
        .then((s) => setStats((prev) => ({ ...prev, [echoId]: s })))
        .catch(() => setStats((prev) => ({ ...prev, [echoId]: { likes: 0, comments: 0, liked: false } })));
    },
    [repo, getUid],
  );

  const toggleLike = useCallback(
    (echoId: string) => {
      requireAccount("Sign in to like echoes.", () => {
        const cur = statsRef.current[echoId] ?? { likes: 0, comments: 0, liked: false };
        const next = !cur.liked;
        setStats((prev) => {
          const c = prev[echoId] ?? cur;
          return { ...prev, [echoId]: { ...c, liked: next, likes: Math.max(0, c.likes + (next ? 1 : -1)) } };
        });
        repo.setLiked(echoId, next, getUid()).catch(() => {
          // Roll back on failure.
          setStats((prev) => {
            const cur = prev[echoId];
            if (!cur) return prev;
            return { ...prev, [echoId]: { ...cur, liked: !next, likes: Math.max(0, cur.likes + (next ? -1 : 1)) } };
          });
        });
      });
    },
    [repo, getUid, requireAccount],
  );

  const subscribeComments = useCallback(
    (echoId: string, cb: (c: EchoComment[]) => void) =>
      repo.subscribeComments(echoId, getUid(), (list) => {
        cb(list);
        setStats((prev) => {
          const cur = prev[echoId] ?? { likes: 0, comments: 0, liked: false };
          return cur.comments === list.length ? prev : { ...prev, [echoId]: { ...cur, comments: list.length } };
        });
      }),
    // uid in deps so subscriptions re-bind "isMine" after sign-in
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [repo, getUid, uid],
  );

  const addComment = useCallback(
    (echoId: string, text: string) =>
      new Promise<boolean>((resolve) => {
        let ran = false;
        requireAccount("Sign in to leave a comment.", () => {
          ran = true;
          repo.addComment(echoId, text, getUid()).then(
            () => resolve(true),
            () => resolve(false),
          );
        });
        if (!ran && !getUid()) resolve(false);
      }),
    [repo, getUid, requireAccount],
  );

  const deleteComment = useCallback(
    (echoId: string, commentId: string) => repo.deleteComment(echoId, commentId, getUid()),
    [repo, getUid],
  );

  const value = useMemo(
    () => ({ stats, load, toggleLike, subscribeComments, addComment, deleteComment }),
    [stats, load, toggleLike, subscribeComments, addComment, deleteComment],
  );
  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial() {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error("useSocial must be used within SocialProvider");
  return ctx;
}

/** Stats for one echo; triggers a fetch the first time it's asked for. */
export function useEchoStats(echoId: string) {
  const { stats, load } = useSocial();
  useEffect(() => load(echoId), [echoId, load]);
  return stats[echoId];
}
