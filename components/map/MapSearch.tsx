"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, X, MapPin } from "lucide-react";
import { searchPlaces, type PlaceResult } from "@/lib/geocode";
import type { LatLng } from "@/types/memory";

interface Props {
  near?: LatLng;
  onPick: (place: PlaceResult) => void;
  placeholder?: string;
  tone?: "dark" | "paper";
  autoFocus?: boolean;
  onClose?: () => void;
  label?: string;
}

/** Accessible combobox over the Photon geocoder. Fails soft. */
export function MapSearch({
  near,
  onPick,
  placeholder = "Search a place or city",
  tone = "dark",
  autoFocus,
  onClose,
  label = "Search for a place",
}: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [active, setActive] = useState(-1);
  const listId = useId();
  const inputId = useId();
  const nearRef = useRef(near);
  useEffect(() => {
    nearRef.current = near;
  });

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setState("loading");
      const res = await searchPlaces(term, nearRef.current, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (res === null) {
        setState("error");
        setResults([]);
      } else {
        setResults(res);
        setState("done");
        setActive(res.length ? 0 : -1);
      }
    }, 320);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q]);

  const shown = q.trim().length >= 2 ? results : [];
  const open = q.trim().length >= 2 && (shown.length > 0 || state === "done" || state === "error");

  function choose(p: PlaceResult) {
    onPick(p);
    setQ("");
    setResults([]);
    setState("idle");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && shown[active]) {
      e.preventDefault();
      choose(shown[active]);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      if (q) setQ("");
      else onClose?.();
    }
  }

  void tone;

  return (
    <div className="relative">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="glass flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-fg">
        <Search size={17} strokeWidth={1.9} className="text-muted" aria-hidden />
        <input
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && shown[active] ? `${listId}-${active}` : undefined}
          autoFocus={autoFocus}
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:text-muted"
        />
        {(q || onClose) && (
          <button
            type="button"
            onClick={() => (q ? setQ("") : onClose?.())}
            aria-label={q ? "Clear search" : "Close search"}
            className="-mr-2 grid h-9 w-9 place-items-center rounded-full opacity-70 hover:opacity-100"
          >
            <X size={15} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Places"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow)]"
        >
          {state === "error" && (
            <li className="px-4 py-3 text-[14px] text-muted">
              Search isn&rsquo;t reachable right now. You can still move the map by hand.
            </li>
          )}
          {state === "done" && shown.length === 0 && (
            <li className="px-4 py-3 text-[14px] text-muted">No places by that name.</li>
          )}
          {shown.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-start gap-3 px-4 py-2.5 ${i === active ? "bg-surface-2" : ""}`}
            >
              <MapPin size={15} strokeWidth={1.9} className="mt-1 shrink-0 text-accent-text" aria-hidden />
              <span>
                <span className="block text-[15px] font-medium">{p.name}</span>
                {p.context && (
                  <span className="block text-[12.5px] text-muted">{p.context}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
