"use client";

import Link from "next/link";
import { Plus, Minus, LocateFixed, LoaderCircle, List } from "lucide-react";
import { useMap } from "@/components/providers/MapProvider";
import { useAppState } from "@/components/providers/AppStateProvider";

const btn =
  "glass grid h-11 w-11 place-items-center text-fg shadow-[var(--shadow)] transition-colors duration-150 hover:bg-surface disabled:opacity-50";

const plain =
  "grid h-11 w-11 place-items-center text-fg transition-colors duration-150 hover:bg-surface disabled:opacity-50";

/** Zoom, locate and list toggle — a quiet vertical stack. */
export function MapControls() {
  const { zoomBy, flyTo, status } = useMap();
  const { requestLocation, geoStatus } = useAppState();
  const disabled = status !== "ready";

  async function locate() {
    const pos = await requestLocation();
    if (pos) flyTo(pos, { zoom: 15.5 });
  }

  return (
    <div className="pointer-events-auto flex flex-col gap-2" aria-label="Map controls" role="group">
      <div className="glass flex flex-col overflow-hidden rounded-full shadow-[var(--shadow)]">
        <button type="button" className={`${plain} border-b border-line`} onClick={() => zoomBy(1)} disabled={disabled} aria-label="Zoom in">
          <Plus size={17} strokeWidth={1.75} aria-hidden />
        </button>
        <button type="button" className={plain} onClick={() => zoomBy(-1)} disabled={disabled} aria-label="Zoom out">
          <Minus size={17} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <button
        type="button"
        className={`${btn} rounded-full ${geoStatus === "active" ? "text-[#4F7590] dark:text-[#a9bccb]" : ""}`}
        onClick={locate}
        disabled={disabled || geoStatus === "requesting"}
        aria-label={geoStatus === "active" ? "Recenter on my location" : "Show my location"}
      >
        {geoStatus === "requesting" ? (
          <LoaderCircle size={17} strokeWidth={1.75} className="animate-spin" aria-hidden />
        ) : (
          <LocateFixed size={17} strokeWidth={1.75} aria-hidden />
        )}
      </button>
      <Link href="/" className={`${btn} rounded-full`} aria-label="Switch to the feed">
        <List size={17} strokeWidth={1.75} aria-hidden />
      </Link>
    </div>
  );
}
