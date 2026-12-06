"use client";

import { AnimatePresence, motion } from "motion/react";
import { useAppState } from "@/components/providers/AppStateProvider";

/** One short confirmation, announced politely to screen readers. */
export function Toast() {
  const { toast } = useAppState();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4"
      style={{ bottom: "calc(var(--nav-h) + var(--safe-bottom) + 16px)" }}
    >
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-sm rounded-xl bg-fg px-4 py-2.5 text-center text-[14px] font-medium text-bg shadow-[var(--shadow)]"
          >
            {toast.message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
