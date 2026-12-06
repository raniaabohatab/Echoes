"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useFocusTrap } from "@/hooks/useFocusTrap";

const LINES = [
  "Somewhere in this city, someone fell in love.",
  "Someone said goodbye.",
  "Someone became a different person.",
];

/** First-visit introduction. Always dark, whatever the theme. Skippable instantly. */
export function Intro() {
  const { setIntroSeen } = useAppState();
  const beginRef = useRef<HTMLButtonElement>(null);
  const close = () => setIntroSeen(true);
  const ref = useFocusTrap<HTMLDivElement>({ onEscape: close, initialFocus: beginRef });

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-midnight px-7 py-10 text-ivory"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(213,174,120,0.14), transparent 70%)" }}
      />
      <div className="relative w-full max-w-md">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
          <span className="orb mb-6 block h-14 w-14" style={{ ["--orb" as string]: "#D5AE78" }} aria-hidden />
          <h1 id="intro-title" className="text-[44px] font-semibold lowercase leading-none tracking-[-0.04em]">
            echoes<span className="text-amber">.</span>
          </h1>
          <p className="mt-3 text-[18px] font-medium text-amber">Every place holds a story.</p>
        </motion.div>

        <div className="mt-10 space-y-2">
          {LINES.map((line, i) => (
            <motion.p
              key={line}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.7, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="text-[20px] leading-snug text-[#c9c2b2]"
            >
              {line}
            </motion.p>
          ))}
        </div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8, duration: 0.9 }} className="mt-8 text-[15px] text-[#9aa294]">
          Discover what they left behind.
        </motion.p>

        <div className="mt-10 flex flex-col gap-2">
          <button ref={beginRef} type="button" onClick={close} className="btn-primary min-h-12 text-[15px]">
            Begin exploring
          </button>
          <button type="button" onClick={close} className="min-h-11 text-[14px] font-semibold text-[#9aa294] hover:text-ivory">
            Skip introduction
          </button>
        </div>
      </div>
    </motion.div>
  );
}
