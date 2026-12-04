"use client";

import { Lock, Navigation2, FlaskConical } from "lucide-react";
import type { Memory } from "@/types/memory";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { formatDistance } from "@/lib/distance";

/**
 * What a visitor sees before they're within the discovery radius:
 * teaser, distance and how to unlock. The story itself is never rendered.
 */
export function LockedMemory({ memory }: { memory: Memory }) {
  const { demoMode, setDemoMode, setSimulatedLocation, requestLocation, geoStatus, showToast } = useAppState();
  const { access } = useMemories();
  const { distance } = access(memory);
  const remaining = distance != null ? Math.max(0, distance - memory.unlockRadiusMeters) : null;

  function simulate() {
    if (!demoMode) setDemoMode(true);
    setSimulatedLocation({ latitude: memory.location.latitude, longitude: memory.location.longitude, label: memory.location.name });
    showToast("You've arrived. The echo opens.");
  }

  return (
    <div className="space-y-3">
      <p className="text-[15px] italic leading-relaxed text-fg">&ldquo;{memory.teaser}&rdquo;</p>

      <div className="flex gap-3 rounded-xl bg-surface-2 p-3.5 text-[13.5px] leading-relaxed text-muted">
        <Lock size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-fg" aria-hidden />
        <div>
          <p>
            <span className="font-semibold text-fg">Discover in person.</span> Opens within {memory.unlockRadiusMeters} m of{" "}
            {memory.location.name}.
          </p>
          {remaining != null ? (
            <p className="mt-0.5" aria-live="polite">
              You&rsquo;re about <strong className="font-semibold text-fg">{formatDistance(remaining)}</strong> away.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => requestLocation()}
              disabled={geoStatus === "requesting"}
              className="mt-1 inline-flex min-h-9 items-center gap-1.5 font-semibold text-accent-text hover:underline"
            >
              <Navigation2 size={13} strokeWidth={2} aria-hidden />
              {geoStatus === "requesting" ? "Finding you…" : "See how far it is"}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-line-strong px-3.5 py-2.5">
        <p className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <FlaskConical size={13} strokeWidth={2} aria-hidden /> Demo mode: pretend you walked there
        </p>
        <button type="button" onClick={simulate} className="btn-secondary min-h-9 px-3 text-[13px]">
          Simulate arriving
        </button>
      </div>
    </div>
  );
}
