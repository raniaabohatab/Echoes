"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, {
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type Map as MLMap,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, FeatureCollection, Point, Polygon } from "geojson";
import { applyMapTheme, buildMapStyle, ECHO_LAYERS, INITIAL_ZOOM, INTERACTIVE_LAYERS, STOCKHOLM, type MapTheme } from "@/lib/map-config";
import { useTheme } from "@/components/providers/ThemeProvider";
import { EMOTION_MAP } from "@/data/categories";
import { useMap } from "@/components/providers/MapProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { circleRing } from "@/lib/distance";
import { reverseGeocode } from "@/lib/geocode";
import { prefersReducedMotion, previewOffset } from "@/lib/motion";
import { addMarkerImages } from "./markerImages";
import { MarkerTooltip, type HoverInfo } from "./MarkerTooltip";

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };
const FADE_MS = 220;

type EchoProps = { id: string; title: string; emotion: string; color: string; locked: boolean };

/** Mix a hex colour toward ivory for the bright core of a marker. */
function brighten(hex: string, amount = 0.55) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number, t: number) => Math.round(c + (t - c) * amount);
  const r = mix((n >> 16) & 255, 255);
  const g = mix((n >> 8) & 255, 248);
  const b = mix(n & 255, 236);
  return `rgb(${r},${g},${b})`;
}

/** Mix two hex colours: t=0 → a, t=1 → b. */
function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (n: number, sh: number) => (n >> sh) & 255;
  const m = (sh: number) => Math.round(ch(pa, sh) + (ch(pb, sh) - ch(pa, sh)) * t);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}

function addEchoLayers(map: MLMap) {
  map.addSource("echoes", {
    type: "geojson",
    data: EMPTY,
    cluster: true,
    clusterRadius: 44,
    clusterMaxZoom: 14,
  });
  map.addSource("echo-selected", { type: "geojson", data: EMPTY });
  map.addSource("me", { type: "geojson", data: EMPTY });
  map.addSource("arrival", { type: "geojson", data: EMPTY });

  const isCluster = ["has", "point_count"] as maplibregl.FilterSpecification;
  const point = (locked: boolean) =>
    ["all", ["!", ["has", "point_count"]], ["==", ["get", "locked"], locked]] as maplibregl.FilterSpecification;
  const fade = { duration: FADE_MS, delay: 0 };

  // Private position: accuracy + dot (+ simulated marker in demo mode).
  map.addLayer({
    id: "me-accuracy",
    type: "fill",
    source: "me",
    filter: ["==", ["get", "kind"], "accuracy"],
    paint: { "fill-color": "#8EA3B3", "fill-opacity": 0.08 },
  });
  map.addLayer({
    id: "me-accuracy-edge",
    type: "line",
    source: "me",
    filter: ["==", ["get", "kind"], "accuracy"],
    paint: { "line-color": "#8EA3B3", "line-opacity": 0.3, "line-width": 0.8 },
  });

  // Clusters — constellations rather than numbered bubbles.
  map.addLayer({
    id: ECHO_LAYERS.clusterHalo,
    type: "circle",
    source: "echoes",
    filter: isCluster,
    paint: {
      "circle-color": "#D5AE78",
      "circle-radius": ["step", ["get", "point_count"], 26, 4, 32, 8, 40],
      "circle-blur": 1,
      "circle-opacity": 0.12,
      "circle-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.clusterGlow,
    type: "circle",
    source: "echoes",
    filter: isCluster,
    paint: {
      "circle-color": "#D5AE78",
      "circle-radius": 12,
      "circle-blur": 1,
      "circle-opacity": 0.22,
      "circle-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.clusterStars,
    type: "symbol",
    source: "echoes",
    filter: isCluster,
    layout: {
      "icon-image": [
        "step",
        ["get", "point_count"],
        "echo-constellation-2",
        3,
        "echo-constellation-3",
        4,
        "echo-constellation-4",
        5,
        "echo-constellation-5",
      ],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
      "text-field": ["to-string", ["get", "point_count"]],
      "text-font": ["Noto Sans Regular"],
      "text-size": 10,
      "text-offset": [1.9, -1.1],
      "text-anchor": "left",
      "text-allow-overlap": true,
      "text-letter-spacing": 0.1,
    },
    paint: {
      "text-color": "#D5AE78",
      "text-opacity": 0.75,
      "icon-opacity": 1,
      "icon-opacity-transition": fade,
      "text-halo-color": "#141917",
      "text-halo-width": 1,
    },
  });

  // Locked echoes — dim, hollow rings with a small lock.
  map.addLayer({
    id: ECHO_LAYERS.lockedGlow,
    type: "circle",
    source: "echoes",
    filter: point(true),
    paint: {
      "circle-color": ["get", "color"],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 9, 16, 15],
      "circle-blur": 1,
      "circle-opacity": 0.1,
      "circle-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.lockedRing,
    type: "circle",
    source: "echoes",
    filter: point(true),
    paint: {
      "circle-color": "#141917",
      "circle-opacity": 0.35,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 5.5, 16, 8],
      "circle-stroke-color": ["get", "color"],
      "circle-stroke-width": 1.1,
      "circle-stroke-opacity": 0.6,
      "circle-stroke-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.lockedIcon,
    type: "symbol",
    source: "echoes",
    filter: point(true),
    minzoom: 12,
    layout: { "icon-image": "echo-lock", "icon-allow-overlap": true, "icon-ignore-placement": true },
    paint: { "icon-opacity": 0.85, "icon-opacity-transition": fade },
  });

  // Open echoes — a halo, a glow and a bright core.
  map.addLayer({
    id: ECHO_LAYERS.halo,
    type: "circle",
    source: "echoes",
    filter: point(false),
    paint: {
      "circle-color": ["get", "halo"],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 15, 16, 28],
      "circle-blur": 1,
      "circle-opacity": 0.24,
      "circle-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.glow,
    type: "circle",
    source: "echoes",
    filter: point(false),
    paint: {
      "circle-color": ["get", "halo"],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 7.5, 16, 12],
      "circle-blur": 0.85,
      "circle-opacity": 0.7,
      "circle-opacity-transition": fade,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.core,
    type: "circle",
    source: "echoes",
    filter: point(false),
    paint: {
      "circle-color": ["get", "core"],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 2.6, 16, 3.8],
      "circle-opacity": 1,
      "circle-opacity-transition": fade,
    },
  });

  // Selection — brighter glow and one thin ring.
  map.addLayer({
    id: ECHO_LAYERS.selectedGlow,
    type: "circle",
    source: "echo-selected",
    paint: {
      "circle-color": ["get", "color"],
      "circle-radius": 26,
      "circle-blur": 1,
      "circle-opacity": 0.38,
    },
  });
  map.addLayer({
    id: ECHO_LAYERS.selectedRing,
    type: "circle",
    source: "echo-selected",
    paint: {
      "circle-opacity": 0,
      "circle-radius": 15,
      "circle-stroke-color": "#F0E9DB",
      "circle-stroke-width": 1,
      "circle-stroke-opacity": 0.85,
    },
  });
  map.addLayer({
    id: "echo-selected-core",
    type: "circle",
    source: "echo-selected",
    paint: { "circle-color": "#FFF8EC", "circle-radius": 3.6 },
  });

  // Publication arrival ripple.
  map.addLayer({
    id: "arrival-ring",
    type: "circle",
    source: "arrival",
    paint: {
      "circle-opacity": 0,
      "circle-radius": 0,
      "circle-stroke-color": "#D5AE78",
      "circle-stroke-width": 1.2,
      "circle-stroke-opacity": 0,
    },
  });

  // Live position dot (private; drawn above everything else).
  map.addLayer({
    id: "me-dot",
    type: "circle",
    source: "me",
    filter: ["==", ["get", "kind"], "real"],
    paint: {
      "circle-color": "#8EA3B3",
      "circle-radius": 5,
      "circle-stroke-color": "#141917",
      "circle-stroke-width": 2,
    },
  });
  map.addLayer({
    id: "me-simulated",
    type: "circle",
    source: "me",
    filter: ["==", ["get", "kind"], "simulated"],
    paint: {
      "circle-color": "#8EA3B3",
      "circle-opacity": 0.5,
      "circle-radius": 6,
      "circle-stroke-color": "#F0E9DB",
      "circle-stroke-width": 1,
      "circle-stroke-opacity": 0.8,
    },
  });
  map.addLayer({
    id: "me-simulated-label",
    type: "symbol",
    source: "me",
    filter: ["==", ["get", "kind"], "simulated"],
    layout: {
      "text-field": "SIMULATED YOU",
      "text-font": ["Noto Sans Regular"],
      "text-size": 9,
      "text-letter-spacing": 0.25,
      "text-offset": [0, 1.6],
      "text-allow-overlap": true,
    },
    paint: { "text-color": "#8EA3B3", "text-halo-color": "#141917", "text-halo-width": 1.2 },
  });
}

function fadedProps(theme: MapTheme): [string, string, number][] {
  const light = theme === "light";
  return [
    [ECHO_LAYERS.clusterHalo, "circle-opacity", light ? 0.3 : 0.12],
    [ECHO_LAYERS.clusterGlow, "circle-opacity", light ? 0.45 : 0.22],
    [ECHO_LAYERS.clusterStars, "icon-opacity", 1],
    [ECHO_LAYERS.lockedGlow, "circle-opacity", light ? 0.25 : 0.1],
    [ECHO_LAYERS.lockedRing, "circle-stroke-opacity", light ? 0.9 : 0.6],
    [ECHO_LAYERS.lockedIcon, "icon-opacity", 0.85],
    [ECHO_LAYERS.halo, "circle-opacity", light ? 0.5 : 0.24],
    [ECHO_LAYERS.glow, "circle-opacity", light ? 0.9 : 0.7],
    [ECHO_LAYERS.core, "circle-opacity", 1],
  ];
}

function setEchoOpacity(map: MLMap, visible: boolean, theme: MapTheme) {
  for (const [layer, prop, value] of fadedProps(theme)) {
    if (map.getLayer(layer)) map.setPaintProperty(layer, prop, visible ? value : 0);
  }
}

/** Marker colours that differ between the light and dark map. */
function applyMarkerTheme(map: MLMap, theme: MapTheme) {
  const light = theme === "light";
  setEchoOpacity(map, true, theme);
  const set = (layer: string, prop: string, value: unknown) => map.getLayer(layer) && map.setPaintProperty(layer, prop, value);
  set(ECHO_LAYERS.lockedRing, "circle-color", light ? "#F6F2EA" : "#141917");
  set(ECHO_LAYERS.selectedRing, "circle-stroke-color", light ? "#141917" : "#F0E9DB");
  set("echo-selected-core", "circle-color", light ? "#7A5726" : "#FFF8EC");
  set("me-dot", "circle-stroke-color", light ? "#FFFFFF" : "#141917");
  set("me-dot", "circle-color", light ? "#4F7590" : "#8EA3B3");
  set("me-simulated-label", "text-color", light ? "#3F5866" : "#8EA3B3");
  set("me-simulated-label", "text-halo-color", light ? "#F6F2EA" : "#141917");
  set(ECHO_LAYERS.clusterStars, "text-color", light ? "#7A5726" : "#D5AE78");
  set(ECHO_LAYERS.clusterStars, "text-halo-color", light ? "#F6F2EA" : "#141917");
}

const domTheme = (): MapTheme =>
  typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark";

export default function EchoMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { mapRef, setStatus, retryKey, mode, selectedId, select, setViewport, setCityName, flyTo, arrivingId, setArrivingId } =
    useMap();
  const { filtered, access, byId } = useMemories();
  const { filters, realPosition, demoMode, simulatedLocation } = useAppState();
  const { theme } = useTheme();
  const themeRef = useRef<MapTheme>(theme);
  const [loaded, setLoaded] = useState(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);

  // Keep latest values for event handlers bound once.
  const modeRef = useRef(mode);
  const selectRef = useRef(select);
  const byIdRef = useRef(byId);
  useEffect(() => {
    modeRef.current = mode;
    selectRef.current = select;
    byIdRef.current = byId;
  });

  /* ---------- create the map ---------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let map: MLMap;
    try {
      map = new maplibregl.Map({
        container: el,
        style: buildMapStyle(domTheme()),
        center: [STOCKHOLM.longitude, STOCKHOLM.latitude],
        zoom: INITIAL_ZOOM,
        minZoom: 2,
        maxZoom: 19,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        fadeDuration: 200,
      });
    } catch {
      setStatus("error");
      return;
    }
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-right");
    mapRef.current = map;
    map.getCanvas().setAttribute("aria-label", "Map of echoes. Use the list view for an accessible alternative.");

    // The style is inline, so "load" can fire even when the tile service is
    // unreachable. Treat the basemap as available only once its TileJSON arrives.
    let didLoad = false;
    let basemapReady = false;
    const timeout = window.setTimeout(() => {
      if (!basemapReady) setStatus("error");
    }, 20_000);

    map.on("sourcedata", (e) => {
      if (e.sourceId === "omt" && e.sourceDataType === "metadata" && !basemapReady) {
        basemapReady = true;
        if (didLoad) setStatus("ready");
      }
    });

    map.on("error", (e) => {
      // Individual tile hiccups later on are tolerated.
      const sourceId = (e as { sourceId?: string }).sourceId;
      if (!basemapReady && (sourceId === "omt" || !didLoad)) setStatus("error");
    });

    map.on("load", () => {
      didLoad = true;
      window.clearTimeout(timeout);
      addMarkerImages(map);
      addEchoLayers(map);
      applyMarkerTheme(map, domTheme());
      themeRef.current = domTheme();
      setLoaded(true);
      if (basemapReady) setStatus("ready");
      emitViewport();
    });

    // Viewport + city name.
    const cityCache = new Map<string, string>();
    let cityTimer: number | undefined;
    let cityAbort: AbortController | undefined;
    function emitViewport() {
      const c = map.getCenter();
      const b = map.getBounds();
      setViewport({
        center: { latitude: c.lat, longitude: c.lng },
        zoom: map.getZoom(),
        bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
      });
      window.clearTimeout(cityTimer);
      if (map.getZoom() < 8) return;
      const key = `${c.lat.toFixed(2)},${c.lng.toFixed(2)}`;
      const cached = cityCache.get(key);
      if (cached) return setCityName(cached);
      cityTimer = window.setTimeout(async () => {
        cityAbort?.abort();
        cityAbort = new AbortController();
        const place = await reverseGeocode(c.lat, c.lng, cityAbort.signal);
        const city = place?.city;
        if (city) {
          cityCache.set(key, city);
          setCityName(city);
        }
      }, 900);
    }
    map.on("moveend", emitViewport);

    // Marker interaction.
    const onPointClick = (e: MapLayerMouseEvent) => {
      if (modeRef.current !== "explore") return;
      const f = e.features?.[0];
      const id = f?.properties?.id as string | undefined;
      if (!id) return;
      e.preventDefault();
      selectRef.current(id);
      const m = byIdRef.current(id);
      if (m) flyTo(m.location, { offset: previewOffset(), zoom: Math.max(map.getZoom(), 14.5) });
    };
    for (const layer of INTERACTIVE_LAYERS) {
      map.on("click", layer, onPointClick);
    }
    map.on("click", ECHO_LAYERS.clusterStars, async (e) => {
      if (modeRef.current !== "explore") return;
      const f = e.features?.[0];
      if (!f) return;
      e.preventDefault();
      const src = map.getSource("echoes") as GeoJSONSource;
      try {
        const zoom = await src.getClusterExpansionZoom(f.properties?.cluster_id as number);
        const [lng, lat] = (f.geometry as Point).coordinates;
        map.easeTo({ center: [lng, lat], zoom: zoom + 0.4, duration: prefersReducedMotion() ? 0 : 700 });
      } catch {
        /* ignore */
      }
    });
    map.on("click", (e) => {
      if (modeRef.current !== "explore" || e.defaultPrevented) return;
      selectRef.current(null);
    });

    // Hover preview (desktop pointers only).
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const hoverLayers = [...INTERACTIVE_LAYERS, ECHO_LAYERS.clusterStars];
    const onMove = (e: MapLayerMouseEvent) => {
      if (modeRef.current !== "explore") return;
      map.getCanvas().style.cursor = "pointer";
      const f = e.features?.[0];
      if (!canHover || !f || f.properties?.cluster) return setHover(null);
      const p = f.properties as unknown as EchoProps;
      setHover({ id: p.id, title: p.title, emotion: p.emotion, locked: !!p.locked, x: e.point.x, y: e.point.y });
    };
    const onLeave = () => {
      map.getCanvas().style.cursor = "";
      setHover(null);
    };
    for (const layer of hoverLayers) {
      map.on("mousemove", layer, onMove);
      map.on("mouseleave", layer, onLeave);
    }
    map.on("movestart", () => setHover(null));

    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(cityTimer);
      cityAbort?.abort();
      mapRef.current = null;
      setLoaded(false);
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map is created once per retry
  }, [retryKey]);

  /* ---------- echo data (with a soft fade when filters change) ---------- */
  const filterKey = filters.join(",");
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const fc: FeatureCollection<Point, EchoProps & { core: string; halo: string }> = {
      type: "FeatureCollection",
      features: filtered.map((m) => {
        const meta = EMOTION_MAP[m.emotion];
        const color = meta.glow;
        return {
          type: "Feature",
          geometry: { type: "Point", coordinates: [m.location.longitude, m.location.latitude] },
          properties: {
            id: m.id,
            title: m.title,
            emotion: m.emotion,
            color,
            core: theme === "light" ? meta.ink : brighten(color),
            // On the pale map, deepen the glow so it still reads as light.
            halo: theme === "light" ? mixHex(color, meta.ink, 0.3) : color,
            locked: !access(m).unlocked,
          },
        };
      }),
    };
    const src = map.getSource("echoes") as GeoJSONSource | undefined;
    if (!src) return;
    if (lastFilterKey.current !== filterKey && !prefersReducedMotion()) {
      lastFilterKey.current = filterKey;
      setEchoOpacity(map, false, theme);
      const t = window.setTimeout(() => {
        src.setData(fc);
        setEchoOpacity(map, true, theme);
      }, FADE_MS);
      return () => window.clearTimeout(t);
    }
    lastFilterKey.current = filterKey;
    src.setData(fc);
  }, [filtered, access, loaded, filterKey, mapRef, theme]);

  /* ---------- light / dark cartography ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || themeRef.current === theme) return;
    themeRef.current = theme;
    applyMapTheme(map, theme);
    applyMarkerTheme(map, theme);
  }, [theme, loaded, mapRef]);

  /* ---------- the map is hidden on non-map screens; resize when it returns ---------- */
  useEffect(() => {
    if (mode !== "hidden") mapRef.current?.resize();
  }, [mode, mapRef]);

  /* ---------- selected marker ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const m = selectedId ? byId(selectedId) : undefined;
    const src = map.getSource("echo-selected") as GeoJSONSource | undefined;
    src?.setData(
      m
        ? {
            type: "Feature",
            geometry: { type: "Point", coordinates: [m.location.longitude, m.location.latitude] },
            properties: { color: EMOTION_MAP[m.emotion].glow },
          }
        : EMPTY,
    );
  }, [selectedId, byId, loaded, mapRef]);

  /* ---------- private position ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const features: Feature<Point | Polygon>[] = [];
    if (realPosition) {
      features.push({
        type: "Feature",
        geometry: { type: "Polygon", coordinates: [circleRing(realPosition, Math.max(realPosition.accuracy, 8))] },
        properties: { kind: "accuracy" },
      });
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [realPosition.longitude, realPosition.latitude] },
        properties: { kind: "real" },
      });
    }
    if (demoMode && simulatedLocation) {
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [simulatedLocation.longitude, simulatedLocation.latitude] },
        properties: { kind: "simulated" },
      });
    }
    (map.getSource("me") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features });
  }, [realPosition, demoMode, simulatedLocation, loaded, mapRef]);

  /* ---------- breathing glow ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || mode === "hidden" || prefersReducedMotion()) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      if (document.hidden || !map.getLayer(ECHO_LAYERS.halo)) return;
      const t = (performance.now() - start) / 1000;
      const k = 1 + 0.16 * Math.sin((t / 5.5) * Math.PI * 2);
      const kc = 1 + 0.1 * Math.sin((t / 6.5) * Math.PI * 2 + 1.3);
      map.setPaintProperty(ECHO_LAYERS.halo, "circle-radius", [
        "interpolate", ["linear"], ["zoom"], 11, 15 * k, 16, 28 * k,
      ]);
      map.setPaintProperty(ECHO_LAYERS.clusterHalo, "circle-radius", [
        "step", ["get", "point_count"], 26 * kc, 4, 32 * kc, 8, 40 * kc,
      ]);
    }, 80);
    return () => window.clearInterval(id);
  }, [loaded, mode, mapRef]);

  /* ---------- arrival ripple for a just-published echo ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !arrivingId) return;
    const m = byId(arrivingId);
    if (!m) return;
    const src = map.getSource("arrival") as GeoJSONSource;
    src.setData({
      type: "Feature",
      geometry: { type: "Point", coordinates: [m.location.longitude, m.location.latitude] },
      properties: {},
    });
    if (prefersReducedMotion()) {
      const t = window.setTimeout(() => setArrivingId(null), 1200);
      return () => window.clearTimeout(t);
    }
    let raf = 0;
    const startAt = performance.now() + 700; // after the fly-to settles
    const DURATION = 1800;
    const tick = (now: number) => {
      const p = Math.max(0, (now - startAt) % DURATION) / DURATION;
      const cycles = (now - startAt) / DURATION;
      if (cycles > 2) {
        map.setPaintProperty("arrival-ring", "circle-stroke-opacity", 0);
        src.setData(EMPTY);
        setArrivingId(null);
        return;
      }
      if (now >= startAt) {
        map.setPaintProperty("arrival-ring", "circle-radius", 4 + p * 46);
        map.setPaintProperty("arrival-ring", "circle-stroke-opacity", (1 - p) * 0.9);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [arrivingId, byId, loaded, mapRef, setArrivingId]);

  // Clear hover when leaving explore mode (derived during render, no effect needed).
  const visibleHover = mode === "explore" ? hover : null;

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="echo-map h-full w-full" />
      {visibleHover && <MarkerTooltip info={visibleHover} />}
    </div>
  );
}
