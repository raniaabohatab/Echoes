"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useMap } from "@/components/providers/MapProvider";

const EchoMap = dynamic(() => import("./EchoMap"), { ssr: false });

/** Hosts the one map instance plus its loading and failure states. */
export function MapStage() {
  const { status, retry, retryKey, mode } = useMap();

  return (
    <div
      className="map-stage absolute inset-0 desk:left-[var(--rail-w)]"
      data-mode={mode}
      aria-hidden={mode === "hidden" ? true : undefined}
    >
      <EchoMap key={retryKey} />

      <AnimatePresence>
        {status === "loading" && mode !== "hidden" && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            className="absolute inset-0 grid place-items-center bg-bg"
            role="status"
          >
            <p className="text-[15px] text-muted">Finding the stories between the streets…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-bg px-8" role="alert">
          <div className="max-w-sm text-center">
            <p className="text-[20px] font-semibold text-fg">The map couldn&rsquo;t be loaded.</p>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              The stories are still here. Try again, or read them in your feed.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={retry} className="btn-primary">
                <RotateCcw size={16} strokeWidth={2} aria-hidden /> Try again
              </button>
              <Link href="/" className="btn-secondary">
                Go to feed
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
