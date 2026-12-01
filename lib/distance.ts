import type { LatLng } from "@/types/memory";

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres using the Haversine formula. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Human-friendly distance: "40 m", "850 m", "1.2 km", "14 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(1, Math.round(meters / 10) * 10)} m`;
  if (meters < 10_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 1000)} km`;
}

/** A circle polygon (GeoJSON ring) of `radius` metres around a point. */
export function circleRing(center: LatLng, radius: number, steps = 48): [number, number][] {
  const ring: [number, number][] = [];
  const latR = radius / 111_320;
  const lngR = radius / (111_320 * Math.cos(toRad(center.latitude)));
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    ring.push([center.longitude + lngR * Math.cos(t), center.latitude + latR * Math.sin(t)]);
  }
  return ring;
}
