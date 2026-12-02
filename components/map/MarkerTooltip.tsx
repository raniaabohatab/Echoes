"use client";

import { EMOTION_MAP } from "@/data/categories";
import type { Emotion } from "@/types/memory";

export interface HoverInfo {
  id: string;
  title: string;
  emotion: string;
  locked: boolean;
  x: number;
  y: number;
}

/** Small desktop hover preview: category and title only. */
export function MarkerTooltip({ info }: { info: HoverInfo }) {
  const meta = EMOTION_MAP[info.emotion as Emotion];
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
      style={{ left: info.x, top: info.y - 18 }}
    >
      <div className="max-w-[240px] rounded-xl border border-line bg-surface px-3.5 py-2.5 shadow-[var(--shadow)]">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: `var(--emo-${info.emotion})` }}>
          <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: meta?.glow }} />
          {meta?.label}
          {info.locked && <span className="font-normal text-muted">· Discover in person</span>}
        </p>
        <p className="mt-0.5 text-[15px] font-semibold leading-snug text-fg">
          {info.locked ? "A memory waits here." : info.title}
        </p>
      </div>
    </div>
  );
}
