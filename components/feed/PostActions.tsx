"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { Heart, MessageCircle, Send, Bookmark } from "lucide-react";
import type { Memory } from "@/types/memory";
import { useSocial, useEchoStats } from "@/components/providers/SocialProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { shareEcho } from "@/components/memory/usePostActions";

/** Like · comment · share … save — the Instagram action row. */
export function PostActions({ memory, onComment }: { memory: Memory; onComment?: () => void }) {
  const stats = useEchoStats(memory.id);
  const { toggleLike } = useSocial();
  const { isSaved, toggleSave } = useMemories();
  const { showToast } = useAppState();
  const [busy, setBusy] = useState(false);
  const liked = !!stats?.liked;
  const saved = isSaved(memory.id);

  async function save() {
    setBusy(true);
    try {
      const next = await toggleSave(memory.id);
      if (next === true) showToast("Saved to your collection.");
      else if (next === false) showToast("Removed from your collection.");
    } catch {
      showToast("That didn't save. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="-mx-2 flex items-center">
      <button
        type="button"
        onClick={() => toggleLike(memory.id)}
        aria-pressed={liked}
        aria-label={liked ? "Unlike" : "Like"}
        className="icon-btn"
      >
        <motion.span key={liked ? "on" : "off"} initial={{ scale: liked ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="inline-flex">
          <Heart
            size={25}
            strokeWidth={1.75}
            fill={liked ? "var(--like)" : "none"}
            className={liked ? "text-like" : ""}
            aria-hidden
          />
        </motion.span>
      </button>
      {onComment ? (
        <button type="button" onClick={onComment} aria-label="Comment" className="icon-btn">
          <MessageCircle size={25} strokeWidth={1.75} className="-scale-x-100" aria-hidden />
        </button>
      ) : (
        <Link href={`/echo/${encodeURIComponent(memory.id)}#comments`} aria-label="Comment" className="icon-btn">
          <MessageCircle size={25} strokeWidth={1.75} className="-scale-x-100" aria-hidden />
        </Link>
      )}
      <button type="button" onClick={() => shareEcho(memory, showToast)} aria-label="Share" className="icon-btn">
        <Send size={23} strokeWidth={1.75} aria-hidden />
      </button>
      <button
        type="button"
        onClick={save}
        disabled={busy}
        aria-pressed={saved}
        aria-label={saved ? "Remove from collection" : "Save to collection"}
        className="icon-btn ml-auto"
      >
        <Bookmark size={24} strokeWidth={1.75} fill={saved ? "currentColor" : "none"} aria-hidden />
      </button>
    </div>
  );
}

export function LikeLine({ memory }: { memory: Memory }) {
  const stats = useEchoStats(memory.id);
  if (!stats) return <p className="h-5 w-24 animate-pulse rounded bg-surface-2" aria-hidden />;
  if (stats.likes === 0) return <p className="text-[14px] text-muted">Be the first to like this</p>;
  return (
    <p className="text-[14px] font-semibold">
      {stats.likes.toLocaleString()} {stats.likes === 1 ? "like" : "likes"}
    </p>
  );
}
