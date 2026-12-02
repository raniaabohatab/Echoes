/**
 * Place search & reverse geocoding via Photon (komoot), an open geocoder over
 * OpenStreetMap data. No key is required. The base URL can be swapped through
 * NEXT_PUBLIC_GEOCODER_URL for a self-hosted Photon instance.
 *
 * Everything here fails soft: callers get `[]` / `null` and manual map
 * selection keeps working.
 */

export interface PlaceResult {
  id: string;
  name: string;
  /** Secondary line, e.g. "Södermalm, Stockholm" */
  context: string;
  city: string;
  latitude: number;
  longitude: number;
  /** OSM key/value, used to warn about residential addresses. */
  kind: string;
  isResidential: boolean;
}

const BASE = (process.env.NEXT_PUBLIC_GEOCODER_URL || "https://photon.komoot.io").replace(/\/$/, "");

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

function toPlace(f: PhotonFeature, i: number): PlaceResult {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  const street = p.street ? `${p.street}${p.housenumber ? ` ${p.housenumber}` : ""}` : "";
  const name = p.name || street || p.district || p.city || "Unnamed place";
  const city = p.city || p.county || p.state || "";
  const context = [p.name ? street : "", p.district || p.locality, city, p.country]
    .filter(Boolean)
    .filter((v, idx, arr) => arr.indexOf(v) === idx && v !== name)
    .join(", ");
  // A bare street address or a dwelling — not a public place.
  const DWELLINGS = ["house", "residential", "apartments", "detached", "semidetached_house", "terrace", "bungalow", "dormitory"];
  const isResidential =
    (!p.name && (p.type === "house" || !!p.housenumber)) ||
    (p.osm_key === "building" && DWELLINGS.includes(p.osm_value ?? ""));
  return {
    id: `${p.osm_id ?? i}-${lat.toFixed(5)}`,
    name,
    context,
    city,
    latitude: lat,
    longitude: lng,
    kind: `${p.osm_key ?? ""}:${p.osm_value ?? ""}`,
    isResidential,
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<{ features?: PhotonFeature[] } | null> {
  try {
    const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    return (await res.json()) as { features?: PhotonFeature[] };
  } catch {
    return null;
  }
}

export async function searchPlaces(
  query: string,
  near?: { latitude: number; longitude: number },
  signal?: AbortSignal,
): Promise<PlaceResult[] | null> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({ q, limit: "6", lang: "en" });
  if (near) {
    params.set("lat", near.latitude.toFixed(4));
    params.set("lon", near.longitude.toFixed(4));
  }
  const json = await getJson(`${BASE}/api/?${params}`, signal);
  if (!json) return null; // null = service unavailable
  return (json.features ?? []).map(toPlace);
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<PlaceResult | null> {
  const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), lang: "en", limit: "1" });
  const json = await getJson(`${BASE}/reverse?${params}`, signal);
  const f = json?.features?.[0];
  return f ? toPlace(f, 0) : null;
}
