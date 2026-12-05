"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Shuffle } from "lucide-react";
import { EMOTIONS } from "@/data/categories";
import { useMap } from "@/components/providers/MapProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useMemoriesInView } from "@/hooks/useMemoriesInView";
import { MapSearch } from "@/components/map/MapSearch";
import { MapControls } from "@/components/map/MapControls";
import { MemoryPreview } from "@/components/memory/MemoryPreview";
import { EmotionDot } from "@/components/memory/bits";
import { previewOffset } from "@/lib/motion";

/** The Map tab: search, feeling filters, discovery, and previews over the map. */
export function ExploreView() {
  const { selectedId, select, flyTo, cityName, viewport, status } = useMap();
  const { byId, filtered } = useMemories();
  const { filters, toggleFilter, clearFilters } = useAppState();
  const inView = useMemoriesInView();
  const selected = selectedId ? byId(selectedId) : undefined;
  const count = inView.length;

  function takeMeSomewhere() {
    const pool = (inView.length > 1 ? inView : filtered).filter((m) => m.id !== selectedId);
    if (!pool.length) return;
    const m = pool[Math.floor(Math.random() * pool.length)];
    select(m.id);
    flyTo(m.location, { zoom: 15.2, offset: previewOffset(), duration: 1000 });
  }

  const chip = (active: boolean) =>
    `glass inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold shadow-[var(--shadow)] transition-colors ${
      active ? "!bg-fg !text-bg" : "text-fg"
    }`;

  return (
    <div className="absolute inset-0">
      <header className="pointer-events-auto relative space-y-2.5 px-3 desk:pl-[420px] desk:pr-6 desk:pt-6" style={{ paddingTop: "calc(var(--safe-top) + 12px)" }}>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 desk:max-w-[360px]">
            <MapSearch near={viewport.center} placeholder={`Search near ${cityName}`} onPick={(p) => flyTo(p, { zoom: 14 })} />
          </div>
        </div>
        <div role="group" aria-label="Filter by feeling" className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
          <button type="button" aria-pressed={!filters.length} onClick={clearFilters} className={chip(!filters.length)}>
            All
          </button>
          {EMOTIONS.map((e) => (
            <button key={e.id} type="button" aria-pressed={filters.includes(e.id)} onClick={() => toggleFilter(e.id)} className={chip(filters.includes(e.id))}>
              <EmotionDot emotion={e.id} size={7} />
              {e.label}
            </button>
          ))}
        </div>
      </header>

      {status !== "error" && (
        <div className={`absolute bottom-24 right-3 transition-opacity duration-300 desk:bottom-8 desk:right-6 ${selected ? "max-desk:pointer-events-none max-desk:opacity-0" : ""}`}>
          <MapControls />
        </div>
      )}

      <AnimatePresence>
        {!selected && status === "ready" && (
          <motion.div
            key="discovery"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto absolute inset-x-3 bottom-3 flex items-center gap-2 desk:inset-x-auto desk:bottom-8 desk:left-6"
          >
            <div className="glass min-w-0 flex-1 rounded-2xl px-4 py-2.5 shadow-[var(--shadow)] desk:flex-none" aria-live="polite">
              {count > 0 ? (
                <p className="text-[14px]">
                  <span className="font-semibold text-accent-text">{count}</span> {count === 1 ? "echo is" : "echoes are"} waiting here
                </p>
              ) : (
                <p className="text-[13.5px]">
                  <span className="font-semibold">It&rsquo;s quiet here, for now.</span>{" "}
                  <Link href="/leave" className="font-semibold text-accent-text hover:underline">
                    Leave the first one
                  </Link>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={takeMeSomewhere}
              disabled={filtered.length === 0}
              className="btn-primary min-h-11 shrink-0 rounded-2xl shadow-[0_8px_30px_-10px_rgba(213,174,120,0.7)]"
            >
              <Shuffle size={16} strokeWidth={2} aria-hidden />
              Take me somewhere
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && <MemoryPreview key={selected.id} memory={selected} onClose={() => select(null)} />}
      </AnimatePresence>
    </div>
  );
}
