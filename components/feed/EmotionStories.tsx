"use client";

import { EMOTIONS } from "@/data/categories";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";

/**
 * Emotion filters as a "stories" row: glowing rings, multi-select.
 * Shared with the map, so filtering here filters there too.
 */
export function EmotionStories() {
  const { filters, toggleFilter, clearFilters } = useAppState();
  const { memories } = useMemories();
  const counts = new Map<string, number>();
  memories.forEach((m) => counts.set(m.emotion, (counts.get(m.emotion) ?? 0) + 1));
  const all = filters.length === 0;

  const ring = (active: boolean, color: string) => ({
    background: active
      ? `conic-gradient(from 200deg, ${color}, #D5AE78, ${color})`
      : "var(--line-strong)",
    boxShadow: active ? `0 0 16px -2px ${color}` : "none",
  });

  return (
    <div role="group" aria-label="Filter by feeling" className="no-scrollbar flex gap-4 overflow-x-auto px-4 py-3 desk:px-0">
      <button type="button" aria-pressed={all} onClick={clearFilters} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
        <span className="grid h-16 w-16 place-items-center rounded-full p-[2.5px]" style={ring(all, "#D5AE78")}>
          <span className="grid h-full w-full place-items-center rounded-full border-[3px] border-bg bg-surface-2 text-[13px] font-semibold">
            All
          </span>
        </span>
        <span className={`text-[12px] ${all ? "font-semibold" : "text-muted"}`}>Everything</span>
      </button>
      {EMOTIONS.map((e) => {
        const active = filters.includes(e.id);
        const n = counts.get(e.id) ?? 0;
        return (
          <button
            key={e.id}
            type="button"
            aria-pressed={active}
            aria-label={`${e.label}, ${n} ${n === 1 ? "echo" : "echoes"}`}
            onClick={() => toggleFilter(e.id)}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full p-[2.5px]" style={ring(active, e.glow)}>
              <span className="grid h-full w-full place-items-center rounded-full border-[3px] border-bg bg-surface-2">
                <span className="orb h-9 w-9" style={{ ["--orb" as string]: e.glow }} aria-hidden />
              </span>
            </span>
            <span className={`text-[12px] ${active ? "font-semibold" : "text-muted"}`}>{e.label}</span>
          </button>
        );
      })}
    </div>
  );
}
