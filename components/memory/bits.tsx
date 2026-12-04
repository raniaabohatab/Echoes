"use client";

import { EMOTION_MAP } from "@/data/categories";
import type { Emotion, Memory } from "@/types/memory";
import { formatDistance } from "@/lib/distance";

/** Emotion name in its theme-aware colour, with a glowing dot. Never colour alone. */
export function EmotionTag({ emotion, className = "" }: { emotion: Emotion; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${className}`} style={{ color: `var(--emo-${emotion})` }}>
      <EmotionDot emotion={emotion} size={7} />
      {EMOTION_MAP[emotion].label}
    </span>
  );
}

export function EmotionDot({ emotion, size = 7 }: { emotion: Emotion; size?: number }) {
  const glow = EMOTION_MAP[emotion].glow;
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: glow, boxShadow: `0 0 0 1px ${EMOTION_MAP[emotion].ink}44, 0 0 8px ${glow}` }}
    />
  );
}

/** The anonymous avatar: a small glowing orb in the echo's emotion colour. */
export function Orb({ emotion, size = 32 }: { emotion?: Emotion; size?: number }) {
  const color = emotion ? EMOTION_MAP[emotion].glow : "#D5AE78";
  return <span aria-hidden className="orb inline-block shrink-0" style={{ width: size, height: size, ["--orb" as string]: color }} />;
}

export function FictionalTag() {
  return (
    <span
      className="inline-flex items-center rounded-full border border-line px-2 py-[1px] text-[10.5px] font-medium text-muted"
      title="Fictional demonstration content written for this prototype"
    >
      Fictional
    </span>
  );
}

export function DistanceLabel({ meters }: { meters: number | null }) {
  if (meters == null) return null;
  return <span className="text-muted">{formatDistance(meters)} away</span>;
}

/** First ~N characters, cut at a word boundary. */
export function excerpt(text: string, max = 190) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}

export function formatMemoryDate(memory: Pick<Memory, "memoryDate" | "createdAt">) {
  if (memory.memoryDate) return memory.memoryDate;
  return new Date(memory.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

/** "now", "5m", "3h", "2d", "4w", then a date — like social apps. */
export function timeAgo(iso: string, long = false) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const units: [number, string, string][] = [
    [60, "s", "second"],
    [60, "m", "minute"],
    [24, "h", "hour"],
    [7, "d", "day"],
    [5, "w", "week"],
  ];
  if (s < 45) return long ? "just now" : "now";
  let v = s;
  for (const [step, short, word] of units) {
    if (v < step) {
      const n = Math.floor(v);
      return long ? `${n} ${word}${n === 1 ? "" : "s"} ago` : `${n}${short}`;
    }
    v /= step;
  }
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: s > 3e7 ? "numeric" : undefined });
}
