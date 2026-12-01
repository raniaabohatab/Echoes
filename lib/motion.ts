/** Shared motion timings (ms) — mirrored as CSS tokens in globals.css. */
export const DURATION = {
  press: 0.15,
  card: 0.3,
  reading: 0.45,
  map: 0.9,
} as const;

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isDesktopViewport(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(min-width: 900px)").matches;
}

/** Offset for fly-to so the target sits clear of the preview sheet/panel. */
export function previewOffset(): [number, number] {
  // Desktop: the story panel sits on the left, so nudge the point right.
  // Mobile: the bottom sheet covers the lower half, so nudge it up.
  return isDesktopViewport() ? [200, 0] : [0, -140];
}
