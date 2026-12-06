"use client";

import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

/** Scrollable settings-style page with a mobile top bar. */
export function PageFrame({
  title,
  children,
  width = "max-w-[640px]",
}: {
  title: string;
  children: React.ReactNode;
  width?: string;
}) {
  const router = useRouter();
  return (
    <div className="h-full overflow-y-auto">
      <div
        className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg/90 px-2 backdrop-blur-md desk:hidden"
        style={{ paddingTop: "var(--safe-top)", height: "calc(var(--safe-top) + 52px)" }}
      >
        <button type="button" onClick={() => router.back()} className="icon-btn" aria-label="Back">
          <ArrowLeft size={22} strokeWidth={1.9} aria-hidden />
        </button>
        <p className="text-[16px] font-semibold">{title}</p>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={`mx-auto ${width} px-4 pb-16 pt-5 desk:px-8 desk:pt-12`}
      >
        {children}
      </motion.div>
    </div>
  );
}
