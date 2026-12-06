"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";
import { useId } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface DialogProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

/** Modal dialog: focus-trapped, Escape to close, click outside to close. Sheet on mobile. */
export function Dialog({ title, description, onClose, children, className = "" }: DialogProps) {
  const titleId = useId();
  const descId = useId();
  const ref = useFocusTrap<HTMLDivElement>({ onEscape: onClose });

  return (
    <motion.div
      className="fixed inset-0 z-[65] flex items-end justify-center sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="absolute inset-0 bg-[var(--scrim)]" onClick={onClose} aria-hidden />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-surface px-5 pb-6 pt-5 text-fg shadow-[var(--shadow)] outline-none sm:max-w-[420px] sm:rounded-2xl sm:px-6 ${className}`}
        style={{ paddingBottom: "calc(24px + var(--safe-bottom))" }}
      >
        <button type="button" onClick={onClose} className="icon-btn absolute right-2 top-2 text-muted" aria-label="Close">
          <X size={20} strokeWidth={1.75} aria-hidden />
        </button>
        <h2 id={titleId} className="pr-10 text-[18px] font-semibold leading-snug">
          {title}
        </h2>
        {description && (
          <p id={descId} className="mt-1.5 text-[14px] leading-relaxed text-muted">
            {description}
          </p>
        )}
        <div className="mt-5">{children}</div>
      </motion.div>
    </motion.div>
  );
}
