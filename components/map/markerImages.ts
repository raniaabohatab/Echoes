import type { Map as MLMap } from "maplibre-gl";

/**
 * Tiny canvas-drawn sprites for the map: a lock glyph for locked echoes and
 * "constellations" for clusters. Drawn at 2× for crisp rendering.
 */

const PR = 2;

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = size * PR;
  c.height = size * PR;
  const ctx = c.getContext("2d")!;
  ctx.scale(PR, PR);
  return { c, ctx };
}

function toImage(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  return ctx.getImageData(0, 0, c.width, c.height);
}

function drawLock(): ImageData {
  const size = 9;
  const { c, ctx } = canvas(size);
  ctx.strokeStyle = "rgba(240,233,219,0.75)";
  ctx.fillStyle = "rgba(240,233,219,0.75)";
  ctx.lineWidth = 1;
  // shackle
  ctx.beginPath();
  ctx.arc(4.5, 3.6, 1.8, Math.PI, 0);
  ctx.stroke();
  // body
  ctx.fillRect(2, 3.8, 5, 3.8);
  return toImage(c);
}

/** Star positions for constellations of 2–5 points, in a 34px box. */
const PATTERNS: [number, number, number][][] = [
  [
    [12, 19, 2.1],
    [22, 14, 1.6],
  ],
  [
    [10, 20, 2.0],
    [18, 12, 1.5],
    [25, 19, 1.7],
  ],
  [
    [9, 17, 1.6],
    [16, 10, 1.4],
    [24, 15, 2.1],
    [17, 24, 1.5],
  ],
  [
    [8, 15, 1.4],
    [14, 8, 1.6],
    [23, 11, 1.4],
    [26, 21, 2.0],
    [15, 25, 1.6],
  ],
];

function drawConstellation(points: [number, number, number][]): ImageData {
  const size = 34;
  const { c, ctx } = canvas(size);
  // faint threads between stars
  ctx.strokeStyle = "rgba(213,174,120,0.28)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  for (const [x, y, r] of points) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    g.addColorStop(0, "rgba(250,236,206,0.95)");
    g.addColorStop(0.35, "rgba(213,174,120,0.55)");
    g.addColorStop(1, "rgba(213,174,120,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,246,228,1)";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  return toImage(c);
}

export function addMarkerImages(map: MLMap) {
  if (!map.hasImage("echo-lock")) map.addImage("echo-lock", drawLock(), { pixelRatio: PR });
  PATTERNS.forEach((p, i) => {
    const id = `echo-constellation-${i + 2}`;
    if (!map.hasImage(id)) map.addImage(id, drawConstellation(p), { pixelRatio: PR });
  });
}
