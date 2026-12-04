"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import type { Memory } from "@/types/memory";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { PhotoCarousel } from "@/components/feed/PhotoCarousel";
import { LikeLine, PostActions } from "@/components/feed/PostActions";
import { DistanceLabel, EmotionTag, FictionalTag, Orb, excerpt, formatMemoryDate } from "./bits";
import { LockedMemory } from "./LockedMemory";

/**
 * A compact post card over the map. Bottom sheet on mobile, panel beside the
 * map on desktop. Non-modal: the map stays usable behind it.
 */
export function MemoryPreview({ memory, onClose }: { memory: Memory; onClose: () => void }) {
  const { access } = useMemories();
  const a = access(memory);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ref = useFocusTrap<HTMLDivElement>({ trap: false, onEscape: onClose, initialFocus: titleRef });
  const photo = memory.photos?.[0];
  const href = `/echo/${encodeURIComponent(memory.id)}`;

  return (
    <motion.section
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="preview-title"
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20, transition: { duration: 0.2 } }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto absolute inset-x-2 bottom-2 max-h-[64dvh] overflow-y-auto rounded-2xl border border-line bg-surface shadow-[var(--shadow)] desk:inset-x-auto desk:bottom-auto desk:left-6 desk:top-6 desk:max-h-[calc(100%-48px)] desk:w-[380px]"
    >
      <div className="flex items-center gap-3 px-4 pb-2 pt-3">
        <Orb emotion={memory.emotion} size={30} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[13.5px] font-semibold">{memory.isLocallyCreated ? "You" : "Someone"}</p>
          <p className="truncate text-[12px] text-muted">
            {memory.location.name}
            {a.distance != null && (
              <>
                {" "}
                · <DistanceLabel meters={a.distance} />
              </>
            )}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close preview" className="icon-btn -mr-2 text-muted">
          <X size={20} strokeWidth={1.9} aria-hidden />
        </button>
      </div>

      {photo && (
        <div className="max-h-[240px] overflow-hidden desk:max-h-[300px]">
          <PhotoCarousel photos={[photo]} alt={a.unlocked ? memory.title : "A blurred photo"} blurred={!a.unlocked} />
        </div>
      )}

      <div className="px-4 pb-4 pt-2">
        {a.unlocked ? (
          <>
            <PostActions memory={memory} />
            <LikeLine memory={memory} />
            <h2 id="preview-title" ref={titleRef} tabIndex={-1} className="mt-1.5 text-[16px] font-semibold leading-snug outline-none">
              <Link href={href} className="hover:underline">
                {memory.title}
              </Link>
            </h2>
            <p className="mt-0.5 text-[14px] leading-relaxed">
              {excerpt(memory.story, 150)}{" "}
              <Link href={href} className="text-muted hover:text-fg">
                Read it all
              </Link>
            </p>
          </>
        ) : (
          <>
            <h2 id="preview-title" ref={titleRef} tabIndex={-1} className="mb-2 text-[15px] font-semibold outline-none">
              A memory waits here.
            </h2>
            <LockedMemory memory={memory} />
          </>
        )}
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
          <EmotionTag emotion={memory.emotion} />
          <span aria-hidden>·</span>
          <span>{formatMemoryDate(memory)}</span>
          {memory.isDemo && <FictionalTag />}
        </p>
      </div>
    </motion.section>
  );
}
