"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import type { PhotoRef } from "@/types/memory";
import { usePhoto } from "@/hooks/usePhoto";

/** Clamp to Instagram's range: 4:5 portrait … 1.91:1 landscape. */
function aspectOf(p?: PhotoRef) {
  if (!p || !p.w || !p.h) return 1;
  return Math.min(1.91, Math.max(0.8, p.w / p.h));
}

function Slide({ photo, alt, blurred }: { photo: PhotoRef; alt: string; blurred?: boolean }) {
  const { url, loading } = usePhoto(photo.src);
  return (
    <div className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-surface-2">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- data URLs and IndexedDB blobs can't go through next/image
        <img
          src={url}
          alt={alt}
          loading="lazy"
          draggable={false}
          className={`h-full w-full select-none object-cover ${blurred ? "scale-110 blur-2xl brightness-75" : ""}`}
        />
      ) : (
        <div className={`h-full w-full ${loading ? "animate-pulse" : ""}`} aria-hidden />
      )}
    </div>
  );
}

export function PhotoCarousel({
  photos,
  alt,
  blurred,
  onDoubleTap,
  rounded = false,
  fill = false,
  children,
}: {
  photos: PhotoRef[];
  alt: string;
  blurred?: boolean;
  onDoubleTap?: () => void;
  rounded?: boolean;
  /** Fill the parent's height instead of keeping the photo's aspect ratio. */
  fill?: boolean;
  children?: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const many = photos.length > 1;

  function go(i: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  function onTap() {
    if (!onDoubleTap || blurred) return;
    const now = Date.now();
    if (now - lastTap.current < 320) {
      onDoubleTap();
      setBurst((b) => b + 1);
      lastTap.current = 0;
    } else lastTap.current = now;
  }

  return (
    <div
      className={`group relative w-full overflow-hidden bg-surface-2 ${rounded ? "rounded-lg" : ""} ${fill ? "h-full" : ""}`}
      style={fill ? undefined : { aspectRatio: aspectOf(photos[0]) }}
      aria-roledescription={many ? "carousel" : undefined}
    >
      <div
        ref={track}
        onClick={onTap}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((p, i) => (
          <Slide key={p.src + i} photo={p} alt={many ? `${alt} — photo ${i + 1} of ${photos.length}` : alt} blurred={blurred} />
        ))}
      </div>

      {children}

      <AnimatePresence>
        {burst > 0 && (
          <motion.div
            key={burst}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.4, 1.15, 1], opacity: [0, 1, 1] }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 0.5 }}
            onAnimationComplete={() => setTimeout(() => setBurst(0), 250)}
            className="pointer-events-none absolute inset-0 grid place-items-center"
            aria-hidden
          >
            <Heart size={92} fill="#ffffff" stroke="none" style={{ filter: "drop-shadow(0 0 24px rgba(213,174,120,0.9))" }} />
          </motion.div>
        )}
      </AnimatePresence>

      {many && !blurred && (
        <>
          {index > 0 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(index - 1)}
              className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#141917] shadow group-hover:grid"
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
          )}
          {index < photos.length - 1 && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(index + 1)}
              className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#141917] shadow group-hover:grid"
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          )}
          <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[12px] font-medium text-white">
            {index + 1}/{photos.length}
          </span>
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1" aria-hidden>
            {photos.map((_, i) => (
              <span key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === index ? "bg-white" : "bg-white/45"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
