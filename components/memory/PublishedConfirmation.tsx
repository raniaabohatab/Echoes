"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useMap } from "@/components/providers/MapProvider";

/**
 * "A piece of you now lives here." — shown over the map while the new light
 * ripples into place.
 */
export function PublishedConfirmation({ id, onWriteAnother }: { id: string; onWriteAnother: () => void }) {
  const { setMode, select } = useMap();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setMode("pick"); // map visible and calm, markers not clickable
    const t = window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 400);
    return () => {
      window.clearTimeout(t);
      setMode("hidden");
    };
  }, [setMode]);

  return (
    <div className="pointer-events-none absolute inset-0">
      <motion.section
        role="status"
        aria-labelledby="published-heading"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto absolute inset-x-2 bottom-2 rounded-2xl border border-line bg-surface px-6 pb-6 pt-6 shadow-[var(--shadow)] desk:bottom-8 desk:left-8 desk:right-auto desk:w-[400px]"
      >
        <h1 ref={headingRef} id="published-heading" tabIndex={-1} className="text-[22px] font-bold leading-tight outline-none">
          A piece of you now lives here.
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">One day, a stranger might find it.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`/echo/${encodeURIComponent(id)}`} className="btn-primary">
            View your echo
          </Link>
          <Link href="/map" onClick={() => select(id)} className="btn-secondary">
            Keep exploring
          </Link>
          <button type="button" onClick={onWriteAnother} className="btn-secondary">
            Write another
          </button>
        </div>
      </motion.section>
    </div>
  );
}
