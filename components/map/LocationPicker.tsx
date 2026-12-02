"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { LocateFixed, LoaderCircle, TriangleAlert, ArrowLeft } from "lucide-react";
import type { MemoryLocation } from "@/types/memory";
import { useMap } from "@/components/providers/MapProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { reverseGeocode } from "@/lib/geocode";
import { LIMITS } from "@/lib/validate";
import { MapSearch } from "./MapSearch";

/**
 * Full-map location selection with a fixed centre crosshair.
 * Works by panning alone; search and "use my location" are conveniences.
 */
export function LocationPicker({
  initial,
  onConfirm,
  onCancel,
}: {
  initial: MemoryLocation | null;
  onConfirm: (loc: MemoryLocation) => void;
  onCancel: () => void;
}) {
  const { viewport, flyTo, setMode, status } = useMap();
  const { requestLocation, geoStatus } = useAppState();
  const [name, setName] = useState(initial?.name ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [nameEdited, setNameEdited] = useState(!!initial);
  const [looking, setLooking] = useState(false);
  const [residential, setResidential] = useState(false);
  const nameId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setMode("pick");
    headingRef.current?.focus({ preventScroll: true });
    if (initial) flyTo(initial, { zoom: 16, duration: 700 });
    return () => setMode("hidden");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on open
  }, []);

  // Name the place under the crosshair once the map settles.
  const { latitude, longitude } = viewport.center;
  useEffect(() => {
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setLooking(true);
      const place = await reverseGeocode(latitude, longitude, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setLooking(false);
      setResidential(!!place?.isResidential);
      if (place?.city) setCity(place.city);
      if (place && !nameEdited) setName(place.isResidential ? place.context.split(",")[0] || "" : place.name);
    }, 450);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [latitude, longitude, nameEdited]);

  async function useMyLocation() {
    const pos = await requestLocation();
    if (pos) {
      setNameEdited(false);
      flyTo(pos, { zoom: 16.5 });
    }
  }

  const trimmed = name.trim();
  const canConfirm = status === "ready" && trimmed.length > 0;

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Crosshair at the exact centre of the map canvas. */}
      <div
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 desk:left-[calc(50%+var(--rail-w)/2)]"
      >
        <div className="relative h-16 w-16">
          <span className="absolute left-1/2 top-0 h-5 w-px -translate-x-1/2 bg-fg/70" />
          <span className="absolute bottom-0 left-1/2 h-5 w-px -translate-x-1/2 bg-fg/70" />
          <span className="absolute left-0 top-1/2 h-px w-5 -translate-y-1/2 bg-fg/70" />
          <span className="absolute right-0 top-1/2 h-px w-5 -translate-y-1/2 bg-fg/70" />
          <span className="crosshair-pulse absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber shadow-[0_0_18px_6px_rgba(213,174,120,0.45)]" />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto absolute inset-x-3 top-3 desk:left-8 desk:right-auto desk:top-8 desk:w-[420px]"
        style={{ top: "calc(var(--safe-top) + 12px)" }}
      >
        <div className="glass rounded-2xl p-4 shadow-[var(--shadow)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Back to writing"
              className="icon-btn -ml-2 shrink-0"
            >
              <ArrowLeft size={18} strokeWidth={1.9} aria-hidden />
            </button>
            <h2 ref={headingRef} tabIndex={-1} className="text-[17px] font-semibold leading-tight outline-none">
              Where does this memory belong?
            </h2>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Move the map until the light sits on the spot, or search for a public place.
          </p>
          <div className="mt-3">
            <MapSearch
              near={viewport.center}
              placeholder="A square, a bridge, a café…"
              label="Search for a public place"
              onPick={(p) => {
                setName(p.name);
                setNameEdited(true);
                flyTo(p, { zoom: 16.5 });
              }}
            />
          </div>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={geoStatus === "requesting"}
            className="mt-2 inline-flex min-h-11 items-center gap-2 px-1 text-[14px] font-semibold text-accent-text hover:underline"
          >
            {geoStatus === "requesting" ? (
              <LoaderCircle size={15} className="animate-spin" aria-hidden />
            ) : (
              <LocateFixed size={15} strokeWidth={1.9} aria-hidden />
            )}
            Use where I am now
          </button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto absolute inset-x-2 bottom-2 rounded-2xl border border-line bg-surface px-5 pb-5 pt-4 shadow-[var(--shadow)] desk:bottom-8 desk:left-8 desk:right-auto desk:w-[420px] desk:px-6"
      >
        <label htmlFor={nameId} className="label-sm">
          Public place name {looking && <span className="font-normal">— looking…</span>}
        </label>
        <input
          id={nameId}
          value={name}
          maxLength={LIMITS.placeMax}
          onChange={(e) => {
            setName(e.target.value);
            setNameEdited(true);
          }}
          placeholder="e.g. The steps by Slussen"
          className="field mt-1.5 text-[16px] font-semibold"
        />
        <p className="mt-1 text-[12px] text-muted">
          {latitude.toFixed(4)}, {longitude.toFixed(4)}
          {city ? ` · ${city}` : ""}
        </p>

        <p
          className={`mt-3 flex gap-2 text-[13px] leading-relaxed ${residential ? "text-danger" : "text-muted"}`}
          role={residential ? "alert" : undefined}
        >
          <TriangleAlert size={15} strokeWidth={1.9} className="mt-0.5 shrink-0" aria-hidden />
          {residential
            ? "This looks like a private address. Please move to a nearby public place — a street corner, park or square."
            : "Choose a public place. Don't attach memories to private homes or anything that could identify someone."}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() =>
              onConfirm({ name: trimmed, city: city || "Unknown city", latitude, longitude })
            }
            className="btn-primary"
          >
            Place it here
          </button>
        </div>
      </motion.div>
    </div>
  );
}
