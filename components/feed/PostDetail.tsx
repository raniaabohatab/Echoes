"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Lock } from "lucide-react";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useMap } from "@/components/providers/MapProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useSocial, useEchoStats } from "@/components/providers/SocialProvider";
import { Menu } from "@/components/ui/Menu";
import { usePostActions } from "@/components/memory/usePostActions";
import { LockedMemory } from "@/components/memory/LockedMemory";
import { EmotionTag, FictionalTag, formatMemoryDate } from "@/components/memory/bits";
import type { Memory } from "@/types/memory";
import { PhotoCarousel } from "./PhotoCarousel";
import { PostHeader } from "./PostCard";
import { LikeLine, PostActions } from "./PostActions";
import { CommentComposer, CommentList, useComments } from "./Comments";

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const { byId, createdStatus } = useMemories();
  const { hydrated } = useAppState();
  const memory = byId(decodeURIComponent(id));
  const loading = !hydrated || (!memory && createdStatus === "loading");

  return (
    <div className="h-full overflow-y-auto">
      <div
        className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg/90 px-2 backdrop-blur-md desk:hidden"
        style={{ paddingTop: "var(--safe-top)", height: "calc(var(--safe-top) + 52px)" }}
      >
        <BackButton />
        <p className="text-[16px] font-semibold">Echo</p>
      </div>
      {loading ? (
        <p className="py-24 text-center text-[14px] text-muted" role="status">
          Loading…
        </p>
      ) : !memory ? (
        <div className="px-6 py-24 text-center">
          <p className="text-[20px] font-semibold">This echo has faded.</p>
          <p className="mt-2 text-[15px] text-muted">It may have been removed by its author, or hidden on this device.</p>
          <Link href="/" className="btn-primary mt-6">
            Back to the feed
          </Link>
        </div>
      ) : (
        <Detail key={memory.id} memory={memory} />
      )}
    </div>
  );
}

function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
      className="icon-btn"
      aria-label="Back"
    >
      <ArrowLeft size={22} strokeWidth={1.9} aria-hidden />
    </button>
  );
}

function Detail({ memory }: { memory: Memory }) {
  const router = useRouter();
  const { access } = useMemories();
  const { select } = useMap();
  const { toggleLike } = useSocial();
  const stats = useEchoStats(memory.id);
  const comments = useComments(memory.id);
  const commentInput = useRef<HTMLInputElement>(null);
  const { items, dialogs } = usePostActions(memory, { afterRemove: () => router.push("/") });
  const a = access(memory);
  const photos = memory.photos ?? [];

  useEffect(() => select(memory.id), [memory.id, select]);
  useEffect(() => {
    if (window.location.hash === "#comments") {
      setTimeout(() => {
        document.getElementById("comments")?.scrollIntoView({ block: "start" });
        commentInput.current?.focus({ preventScroll: true });
      }, 150);
    }
  }, []);

  const caption = (
    <div className="space-y-3">
      <h1 className="text-[20px] font-bold leading-tight desk:text-[22px]">{a.unlocked ? memory.title : `A memory waits at ${memory.location.name}.`}</h1>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
        <EmotionTag emotion={memory.emotion} />
        <span aria-hidden>·</span>
        <span>{formatMemoryDate(memory)}</span>
        <span aria-hidden>·</span>
        <span>{memory.location.city}</span>
        {memory.isDemo && <FictionalTag />}
      </p>
      {a.unlocked ? (
        <>
          <div className="space-y-3 text-[15.5px] leading-[1.65]">
            {memory.story.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <p className="text-[14px] italic text-muted">— Someone who was here.</p>
          {(a.reason === "nearby" || a.reason === "discovered") && (
            <p className="text-[12.5px] font-semibold text-[var(--emo-hope)]">Discovered in person</p>
          )}
        </>
      ) : (
        <LockedMemory memory={memory} />
      )}
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1000px] desk:px-8 desk:py-8"
    >
      <div className="hidden desk:mb-4 desk:flex desk:items-center desk:gap-2">
        <BackButton />
      </div>
      <article
        aria-labelledby="detail-title"
        className={`desk:card desk:overflow-hidden ${photos.length ? "desk:grid desk:grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]" : "desk:mx-auto desk:max-w-[620px]"}`}
      >
        {photos.length > 0 && (
          <div className="aspect-[4/5] bg-black desk:aspect-auto desk:h-[min(86dvh,760px)]">
            <PhotoCarousel
              fill
              photos={photos}
              alt={a.unlocked ? `Photo for “${memory.title}”` : `A blurred photo at ${memory.location.name}`}
              blurred={!a.unlocked}
              onDoubleTap={a.unlocked && !stats?.liked ? () => toggleLike(memory.id) : undefined}
            >
              {!a.unlocked && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-white">
                  <Lock size={34} strokeWidth={1.5} aria-hidden />
                </div>
              )}
            </PhotoCarousel>
          </div>
        )}

        <div className={`flex min-h-0 flex-col ${photos.length ? "desk:h-[min(86dvh,760px)]" : "desk:max-h-[86dvh]"}`}>
          <div className="desk:border-b desk:border-line desk:px-4">
            <PostHeader memory={memory} menu={<Menu items={items} />} />
          </div>
          <div className="flex-1 space-y-6 overflow-y-auto px-4 pb-4 pt-1 desk:pt-4">
            <span id="detail-title" className="sr-only">
              {memory.title}
            </span>
            {caption}
            {a.unlocked && (
              <section id="comments" aria-label="Comments" className="scroll-mt-20 border-t border-line pt-5">
                <h2 className="mb-4 text-[14px] font-semibold">
                  Comments{comments && comments.length ? ` · ${comments.length}` : ""}
                </h2>
                <CommentList memory={memory} comments={comments} />
              </section>
            )}
          </div>
          {a.unlocked && (
            <div className="sticky bottom-0 border-t border-line bg-bg px-4 pb-2 pt-1 desk:bg-surface">
              <PostActions memory={memory} onComment={() => commentInput.current?.focus()} />
              <LikeLine memory={memory} />
              <div className="mt-1 border-t border-line">
                <CommentComposer echoId={memory.id} inputRef={commentInput} />
              </div>
            </div>
          )}
        </div>
      </article>
      {dialogs}
    </motion.div>
  );
}
