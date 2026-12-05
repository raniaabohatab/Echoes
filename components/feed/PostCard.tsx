"use client";

import Link from "next/link";
import { useState } from "react";
import { Lock, MapPin } from "lucide-react";
import type { Memory } from "@/types/memory";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useSocial, useEchoStats } from "@/components/providers/SocialProvider";
import { Menu } from "@/components/ui/Menu";
import { usePostActions } from "@/components/memory/usePostActions";
import { LockedMemory } from "@/components/memory/LockedMemory";
import { DistanceLabel, EmotionTag, FictionalTag, Orb, formatMemoryDate, timeAgo } from "@/components/memory/bits";
import { PhotoCarousel } from "./PhotoCarousel";
import { LikeLine, PostActions } from "./PostActions";

export function PostHeader({ memory, menu }: { memory: Memory; menu?: React.ReactNode }) {
  const { access } = useMemories();
  const { showOnMap } = usePostActions(memory);
  return (
    <header className="flex items-center gap-3 px-4 py-3 desk:px-0">
      <Orb emotion={memory.emotion} size={34} />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-[14px]">
          <span className="font-semibold">{memory.isLocallyCreated ? "You" : "Someone"}</span>
          <span className="text-muted"> · {timeAgo(memory.createdAt)}</span>
        </p>
        <button
          type="button"
          onClick={showOnMap}
          className="mt-0.5 flex max-w-full items-center gap-1 truncate text-[12.5px] text-muted hover:text-fg"
        >
          <MapPin size={12} strokeWidth={2} className="shrink-0" aria-hidden />
          <span className="truncate">{memory.location.name}</span>
          {access(memory).distance != null && (
            <span className="shrink-0">
              {" "}
              · <DistanceLabel meters={access(memory).distance} />
            </span>
          )}
        </button>
      </div>
      {menu}
    </header>
  );
}

/** One echo in the feed, laid out like an Instagram post. */
export function PostCard({ memory }: { memory: Memory }) {
  const { access } = useMemories();
  const { toggleLike } = useSocial();
  const stats = useEchoStats(memory.id);
  const { items, dialogs } = usePostActions(memory);
  const [expanded, setExpanded] = useState(false);
  const a = access(memory);
  const photos = memory.photos ?? [];
  const href = `/echo/${encodeURIComponent(memory.id)}`;
  const long = memory.story.length > 140;

  return (
    <article aria-labelledby={`t-${memory.id}`} className="border-b border-line pb-4 desk:border-b desk:pb-6">
      <PostHeader memory={memory} menu={<Menu items={items} />} />

      {/* Media */}
      {photos.length > 0 ? (
        <div className="desk:overflow-hidden desk:rounded-lg desk:border desk:border-line">
          <PhotoCarousel
            photos={photos}
            alt={a.unlocked ? `Photo for “${memory.title}” at ${memory.location.name}` : `A blurred photo at ${memory.location.name}`}
            blurred={!a.unlocked}
            onDoubleTap={a.unlocked && !stats?.liked ? () => toggleLike(memory.id) : undefined}
          >
            {!a.unlocked && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-white">
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full border border-white/60 bg-black/20 backdrop-blur-sm">
                    <Lock size={22} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="text-[14px] font-semibold drop-shadow">Discover in person</span>
                </div>
              </div>
            )}
          </PhotoCarousel>
        </div>
      ) : !a.unlocked ? (
        <div
          className="relative mx-4 grid aspect-[16/9] place-items-center overflow-hidden rounded-xl desk:mx-0"
          style={{ background: `radial-gradient(120% 120% at 50% 40%, var(--emo-${memory.emotion}) -40%, var(--surface-2) 60%)` }}
        >
          <div className="flex flex-col items-center gap-2 text-fg">
            <span className="grid h-14 w-14 place-items-center rounded-full border border-line-strong">
              <Lock size={22} strokeWidth={1.75} aria-hidden />
            </span>
            <span className="text-[14px] font-semibold">Discover in person</span>
          </div>
        </div>
      ) : null}

      <div className="px-4 desk:px-0">
        {a.unlocked ? (
          <>
            <div className="pt-1.5">
              <PostActions memory={memory} />
            </div>
            <LikeLine memory={memory} />
            <div className="mt-1.5">
              <h2 id={`t-${memory.id}`} className={`font-semibold leading-snug ${photos.length ? "text-[14px]" : "text-[17px]"}`}>
                <Link href={href} className="hover:underline">
                  {memory.title}
                </Link>
              </h2>
              <p className={`mt-0.5 whitespace-pre-line leading-relaxed text-fg ${photos.length ? "text-[14px]" : "text-[15.5px]"}`}>
                {expanded || !long ? memory.story : `${memory.story.slice(0, 140).trimEnd()}… `}
                {long && !expanded && (
                  <button type="button" onClick={() => setExpanded(true)} className="text-muted hover:text-fg">
                    more
                  </button>
                )}
              </p>
            </div>
            {stats && stats.comments > 0 ? (
              <Link href={`${href}#comments`} className="mt-1.5 block text-[14px] text-muted hover:text-fg">
                View {stats.comments === 1 ? "1 comment" : `all ${stats.comments} comments`}
              </Link>
            ) : (
              <Link href={`${href}#comments`} className="mt-1.5 block text-[14px] text-muted hover:text-fg">
                Add a comment…
              </Link>
            )}
          </>
        ) : (
          <div className="pt-3">
            <h2 id={`t-${memory.id}`} className="mb-2 text-[15px] font-semibold">
              A memory waits at {memory.location.name}.
            </h2>
            <LockedMemory memory={memory} />
          </div>
        )}
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
          <EmotionTag emotion={memory.emotion} />
          <span aria-hidden>·</span>
          <span>{formatMemoryDate(memory)}</span>
          {memory.isDemo && <FictionalTag />}
        </p>
      </div>
      {dialogs}
    </article>
  );
}
