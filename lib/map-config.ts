import type { StyleSpecification } from "maplibre-gl";

/**
 * Echoes cartography — a custom dark style over OpenMapTiles-schema vector
 * tiles served by OpenFreeMap (free, no key, OSM data).
 *
 * The tile source can be swapped via NEXT_PUBLIC_MAP_TILES_URL for any
 * OpenMapTiles-compatible TileJSON (e.g. MapTiler, a self-hosted Planetiler).
 * Attribution is taken from the TileJSON and kept visible.
 */

export const STOCKHOLM = { longitude: 18.0686, latitude: 59.3293 };
export const INITIAL_ZOOM = 12.6;

const TILES_URL = process.env.NEXT_PUBLIC_MAP_TILES_URL || "https://tiles.openfreemap.org/planet";
const GLYPHS_URL =
  process.env.NEXT_PUBLIC_MAP_GLYPHS_URL || "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

export type MapTheme = "light" | "dark";

/** Cartographic palettes, derived from the Echoes tokens. */
export const MAP_PALETTES = {
  dark: {
    land: "#161C19",
    residential: "#181F1B",
    water: "#1B292D",
    waterEdge: "#2B4044",
    waterLabel: "#56727A",
    park: "#1F2B23",
    wood: "#1D2820",
    building: "#202823",
    buildingEdge: "#29332D",
    roadMajor: "#5D5A50",
    roadMid: "#45443D",
    roadMinor: "#31352F",
    path: "#3E443A",
    rail: "#2E3430",
    boundary: "#3A433C",
    label: "#8C9B89",
    labelBright: "#C9C0AC",
    roadLabel: "#6F6E63",
    landmark: "#7E8778",
    island: "#9F9A88",
    country: "#7C8579",
    halo: "#141917",
  },
  light: {
    land: "#F1EBDF",
    residential: "#EDE6D8",
    water: "#C5D3D0",
    waterEdge: "#A9BDBA",
    waterLabel: "#5B7A7E",
    park: "#D9E1CF",
    wood: "#D2DBC6",
    building: "#E4DBCB",
    buildingEdge: "#D6CBB7",
    roadMajor: "#FFFFFF",
    roadMid: "#FBF8F2",
    roadMinor: "#F8F4EC",
    path: "#C9BFAE",
    rail: "#CFC6B6",
    boundary: "#B8AF9E",
    label: "#5F6B5D",
    labelBright: "#2F3530",
    roadLabel: "#857D6E",
    landmark: "#6E7769",
    island: "#7A735F",
    country: "#6E776B",
    halo: "#F6F2EA",
  },
} as const;

const SANS = ["Noto Sans Regular"];
const ITALIC = ["Noto Sans Italic"];

const zoomWidth = (stops: [number, number][]) =>
  ["interpolate", ["exponential", 1.5], ["zoom"], ...stops.flat()] as unknown as number;

export function buildMapStyle(theme: MapTheme = "dark"): StyleSpecification {
  const C = MAP_PALETTES[theme];
  return {
    version: 8,
    name: "Echoes Night",
    glyphs: GLYPHS_URL,
    sources: {
      omt: { type: "vector", url: TILES_URL },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": C.land } },

      /* ---------- land use & nature ---------- */
      {
        id: "landuse-residential",
        type: "fill",
        source: "omt",
        "source-layer": "landuse",
        filter: ["in", ["get", "class"], ["literal", ["residential", "suburb", "neighbourhood"]]],
        paint: { "fill-color": C.residential, "fill-opacity": 0.8 },
      },
      {
        id: "landcover-wood",
        type: "fill",
        source: "omt",
        "source-layer": "landcover",
        filter: ["in", ["get", "class"], ["literal", ["wood", "forest"]]],
        paint: { "fill-color": C.wood, "fill-opacity": 0.9 },
      },
      {
        id: "landcover-grass",
        type: "fill",
        source: "omt",
        "source-layer": "landcover",
        filter: ["in", ["get", "class"], ["literal", ["grass", "farmland", "wetland"]]],
        paint: { "fill-color": C.park, "fill-opacity": 0.6 },
      },
      {
        id: "landuse-green",
        type: "fill",
        source: "omt",
        "source-layer": "landuse",
        filter: ["in", ["get", "class"], ["literal", ["cemetery", "pitch", "playground", "garden", "recreation_ground"]]],
        paint: { "fill-color": C.park, "fill-opacity": 0.55 },
      },
      {
        id: "park",
        type: "fill",
        source: "omt",
        "source-layer": "park",
        paint: { "fill-color": C.park, "fill-opacity": 0.85 },
      },

      /* ---------- water ---------- */
      {
        id: "waterway",
        type: "line",
        source: "omt",
        "source-layer": "waterway",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "line-color": C.water, "line-width": zoomWidth([[10, 0.6], [16, 3]]) },
      },
      {
        id: "water",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": C.water, "fill-antialias": true },
      },
      {
        // A faint luminous shoreline makes Stockholm's islands read clearly.
        id: "water-edge",
        type: "line",
        source: "omt",
        "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: {
          "line-color": C.waterEdge,
          "line-width": zoomWidth([[9, 0.4], [14, 0.9], [17, 1.4]]),
          "line-opacity": 0.75,
        },
      },

      /* ---------- buildings ---------- */
      {
        id: "building",
        type: "fill",
        source: "omt",
        "source-layer": "building",
        minzoom: 13,
        paint: {
          "fill-color": C.building,
          "fill-outline-color": C.buildingEdge,
          "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 14.5, 0.9],
        },
      },

      /* ---------- paths & roads ---------- */
      {
        id: "path",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 14,
        filter: ["all", ["==", ["get", "class"], "path"], ["!=", ["get", "brunnel"], "tunnel"]],
        paint: {
          "line-color": C.path,
          "line-width": zoomWidth([[14, 0.4], [18, 1.2]]),
          "line-dasharray": [2, 2],
          "line-opacity": 0.8,
        },
      },
      {
        id: "rail",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 11,
        filter: [
          "all",
          ["in", ["get", "class"], ["literal", ["rail", "transit"]]],
          ["!=", ["get", "brunnel"], "tunnel"],
        ],
        paint: { "line-color": C.rail, "line-width": zoomWidth([[11, 0.5], [16, 1.4]]), "line-dasharray": [3, 3] },
      },
      {
        id: "road-minor",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 12.5,
        filter: [
          "all",
          ["in", ["get", "class"], ["literal", ["minor", "service", "track"]]],
          ["!=", ["get", "brunnel"], "tunnel"],
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": C.roadMinor,
          "line-width": zoomWidth([[12.5, 0.3], [15, 1.2], [18, 6]]),
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 12.5, 0, 13.5, 1],
        },
      },
      {
        id: "road-mid",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 10,
        filter: [
          "all",
          ["in", ["get", "class"], ["literal", ["secondary", "tertiary"]]],
          ["!=", ["get", "brunnel"], "tunnel"],
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": C.roadMid, "line-width": zoomWidth([[10, 0.4], [14, 1.4], [18, 9]]) },
      },
      {
        id: "road-major",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        filter: [
          "all",
          ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary"]]],
          ["!=", ["get", "brunnel"], "tunnel"],
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": C.roadMajor,
          "line-width": zoomWidth([[8, 0.4], [12, 1.1], [14, 2], [18, 12]]),
          "line-opacity": theme === "dark" ? 0.7 : 1,
        },
      },

      /* ---------- boundaries (only national, faint) ---------- */
      {
        id: "boundary-country",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": C.boundary, "line-width": 0.8, "line-dasharray": [4, 3] },
      },

      /* ---------- labels ---------- */
      {
        id: "water-name-point",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        minzoom: 11,
        filter: ["==", ["geometry-type"], "Point"],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": ITALIC,
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 16, 13],
          "text-letter-spacing": 0.25,
          "text-max-width": 8,
        },
        paint: { "text-color": C.waterLabel, "text-halo-color": C.water, "text-halo-width": 1.2 },
      },
      {
        id: "water-name-line",
        type: "symbol",
        source: "omt",
        "source-layer": "water_name",
        minzoom: 11,
        filter: ["==", ["geometry-type"], "LineString"],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": ITALIC,
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 16, 13],
          "text-letter-spacing": 0.25,
          "symbol-placement": "line",
        },
        paint: { "text-color": C.waterLabel, "text-halo-color": C.water, "text-halo-width": 1.2 },
      },
      {
        id: "road-name",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 15,
        filter: ["!", ["in", ["get", "class"], ["literal", ["motorway", "trunk"]]]],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": SANS,
          "text-size": ["interpolate", ["linear"], ["zoom"], 15, 9.5, 18, 12],
          "text-letter-spacing": 0.08,
          "symbol-placement": "line",
          "text-max-angle": 30,
        },
        paint: { "text-color": C.roadLabel, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        // Landmarks only — commercial POIs are deliberately omitted.
        id: "landmark",
        type: "symbol",
        source: "omt",
        "source-layer": "poi",
        minzoom: 15,
        filter: [
          "all",
          ["in", ["get", "class"], ["literal", ["museum", "attraction", "castle", "monument", "place_of_worship", "library", "theatre", "town_hall", "art_gallery"]]],
          ["<=", ["get", "rank"], 20],
        ],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": SANS,
          "text-size": 10,
          "text-letter-spacing": 0.06,
          "text-max-width": 9,
          "text-padding": 6,
        },
        paint: { "text-color": C.landmark, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        id: "place-island",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 12,
        filter: ["==", ["get", "class"], "island"],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": ITALIC,
          "text-size": ["interpolate", ["linear"], ["zoom"], 12, 10, 16, 13],
          "text-letter-spacing": 0.15,
        },
        paint: { "text-color": C.island, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        id: "place-neighbourhood",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 11,
        maxzoom: 17,
        filter: ["in", ["get", "class"], ["literal", ["suburb", "quarter", "neighbourhood"]]],
        layout: {
          "text-field": ["upcase", ["coalesce", ["get", "name:latin"], ["get", "name"]]],
          "text-font": SANS,
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 9, 15, 11.5],
          "text-letter-spacing": 0.42,
          "text-max-width": 10,
          "text-padding": 8,
        },
        paint: {
          "text-color": C.label,
          "text-halo-color": C.halo,
          "text-halo-width": 1.4,
          "text-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.6, 13, 0.9],
        },
      },
      {
        id: "place-town",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 7,
        maxzoom: 12,
        filter: ["in", ["get", "class"], ["literal", ["town", "village"]]],
        layout: {
          "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
          "text-font": SANS,
          "text-size": 11,
          "text-letter-spacing": 0.15,
        },
        paint: { "text-color": C.label, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        id: "place-city",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 3,
        maxzoom: 12,
        filter: ["==", ["get", "class"], "city"],
        layout: {
          "text-field": ["upcase", ["coalesce", ["get", "name:latin"], ["get", "name"]]],
          "text-font": SANS,
          "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10, 10, 15],
          "text-letter-spacing": 0.5,
        },
        paint: { "text-color": C.labelBright, "text-halo-color": C.halo, "text-halo-width": 1.5 },
      },
      {
        id: "place-country",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        maxzoom: 6,
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": ["upcase", ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]]],
          "text-font": SANS,
          "text-size": 11,
          "text-letter-spacing": 0.6,
        },
        paint: { "text-color": C.country, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
    ],
  };
}

/** Echo-marker layer ids, in draw order. */
export const ECHO_LAYERS = {
  clusterHalo: "echo-cluster-halo",
  clusterGlow: "echo-cluster-glow",
  clusterStars: "echo-cluster-stars",
  lockedGlow: "echo-locked-glow",
  lockedRing: "echo-locked-ring",
  lockedIcon: "echo-locked-icon",
  halo: "echo-halo",
  glow: "echo-glow",
  core: "echo-core",
  selectedGlow: "echo-selected-glow",
  selectedRing: "echo-selected-ring",
} as const;

export const INTERACTIVE_LAYERS = [ECHO_LAYERS.core, ECHO_LAYERS.glow, ECHO_LAYERS.lockedRing, ECHO_LAYERS.lockedGlow];

/** Recolour an already-loaded map in place (same layers, new paint values). */
export function applyMapTheme(map: import("maplibre-gl").Map, theme: MapTheme) {
  for (const layer of buildMapStyle(theme).layers) {
    if (!map.getLayer(layer.id) || !("paint" in layer) || !layer.paint) continue;
    for (const [prop, value] of Object.entries(layer.paint)) {
      map.setPaintProperty(layer.id, prop, value);
    }
  }
}
