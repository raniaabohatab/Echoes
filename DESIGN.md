# Echoes — design & architecture notes

A record of the decisions behind the first version, for anyone (human or tool) continuing the work.

## v2 redesign (December 2026)

At the owner's request the interface moved to a familiar social-app layout while keeping the Echoes palette and glow:

- **Typography:** Inter only (Cormorant was dropped as "too fancy"). The wordmark is lowercase Inter semibold with a glowing amber full stop.
- **Layout:** Instagram-style. Home is a feed; Map is a tab. Desktop uses a left sidebar (icons below 1280 px, labels above) and a right column; mobile uses a top bar and a 5-tab bottom bar.
- **Themes:** semantic tokens (`--bg`, `--surface`, `--fg`, `--muted`, `--emo-*`, …) switched by `data-theme` on `<html>`, set by an inline head script before first paint. The map has a light and a dark cartographic palette and recolours in place.
- **Social:** likes and comments, kept anonymous ("Someone", "You", an "Author" badge). Avatars are glowing orbs in the echo's emotion colour — the same light as the map markers.
- **Photos:** up to 4 per echo, compressed client-side, stored as Firestore docs (free plan).
- **Stories row:** the emotion filters became Instagram-style story rings that glow in each emotion's colour.

The sections below describe the original v1 decisions; where they conflict with the above, v2 wins.

## Product stance

Echoes should feel like an art installation, not a feed. Every decision was checked against: *does this make someone want to put the phone down and walk somewhere?*

- No counts that rank people or stories. The only number shown is how many echoes are waiting in view.
- Anonymous always. Accounts exist for ownership and saving only; every story is signed "— Someone who was here."
- Slowness is deliberate: one story at a time, a reading view with generous margins, no infinite scroll.

## Architecture

**The map never remounts.** It lives in `AppShell` (the root layout), and every route renders on top of it. Explore uses it directly; Leave uses it for location picking; every other screen dims and blurs it (`data-mode="backdrop"`) so it stays present as atmosphere. This avoids re-downloading tiles and gives the "reading over the city" feeling the brief asks for.

**Map mode** (`explore | pick | backdrop`) is owned by `MapProvider`. `AppShell` sets it from the route; the location picker and publish confirmation temporarily set `pick` (visible, markers not clickable).

**Markers are MapLibre layers, not DOM nodes.** One clustered GeoJSON source and three circle layers (halo, glow, core) per echo; locked echoes are a hollow ring plus a canvas-drawn lock sprite; clusters use canvas-drawn "constellation" sprites rather than numbered bubbles. Breathing is a cheap `setPaintProperty` on the halo radius every 80 ms, paused when the tab is hidden, the map is a backdrop, or the user prefers reduced motion. Filter changes fade the layers out and in (220 ms) around `setData`.

**State** is React Context, split by concern:

| Provider            | Owns                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| `AuthProvider`      | Firebase user, sign-in methods, the "sign in to continue" prompt     |
| `AppStateProvider`  | filters, intro seen, demo mode, simulated + real position, toasts    |
| `MemoriesProvider`  | demo + created echoes, saved list, hidden, discovered, unlock logic  |
| `MapProvider`       | map instance, selection, viewport, city name, fly-to                 |

**Persistence** goes through `EchoRepository` (`lib/repository`). `local.ts` uses versioned localStorage; `firestore.ts` uses Firestore with lazily imported SDK modules so local mode never downloads Firebase. Demo echoes are bundled in code and never written to a database.

**Local storage** keys are `echoes:v1:<name>` holding `{ v: 1, data }`. Every read is validated; corrupted or old-version entries are discarded quietly. Real GPS coordinates are never written.

**Unlocking**: `access(memory)` returns `{ unlocked, distance, reason }`. Open → unlocked; own → unlocked; within `unlockRadiusMeters` (Haversine) of the effective position → unlocked and remembered as "discovered"; otherwise locked. The effective position is the simulated one in demo mode, else the real one.

## Creative direction

**Palette** — tokens in `app/globals.css` (`@theme`). Charcoal/forest for the shell and map, amber for anything interactive or luminous, aged ivory for reading surfaces. Pure black/white never appear. Two extra text tokens (`mist`, `fog`) give readable text on dark without reaching for white.

**Emotion colours** (`data/categories.ts`) have two values each: a luminous `glow` for the dark map and a darker `ink` for text on ivory, chosen to clear 4.5:1 contrast. Colour is never the only signal: every category appears with its name.

**Typography** — Cormorant Garamond (titles, stories, statements, wordmark) and Inter (controls, metadata, labels), self-hosted via `next/font`. Metadata uses a tracked small-caps style (`meta` utility) to echo museum labels. The first letter of each story is a quiet amber drop cap.

**Texture** — two inline SVG `feTurbulence` noises: a paper grain multiplied into ivory surfaces, and a 4.5%-opacity film grain over the whole shell. No image assets.

**Cartography** (`lib/map-config.ts`) — written from scratch over the OpenMapTiles schema:
- land `#161C19`, water `#1B292D` with a faint luminous shoreline so Stockholm's islands read clearly;
- parks and woods in two mosses; buildings fade in from z13;
- three road weights in warm greys, dashed footpaths from z14;
- neighbourhoods in spaced uppercase, islands and water in italic;
- commercial POIs removed entirely; only landmarks (museums, churches, monuments, libraries) at z15+;
- no road shields, no icons.

**Motion** — Motion for React with one easing (`[0.22, 1, 0.36, 1]`). Cards 300 ms, reading view ~480 ms, fly-to 900 ms, breathing 5.5–6.5 s. `MotionConfig reducedMotion="user"` plus a CSS override make everything instant for reduced-motion users; fly-to becomes a jump.

**Layout**
- Mobile: full-height map, bottom nav (safe-area aware), preview as a bottom sheet, controls hide while it's open.
- Desktop: a slim 88 px rail on the left, the city name set large in serif, previews as a panel beside the rail. Fly-to offsets the target so it never hides under a panel.

## Accessibility

- Every overlay is a labelled dialog: modals trap focus, the preview is non-modal; all close on Escape and return focus.
- Skip link, visible amber focus rings (darker amber on ivory), 44 px touch targets.
- The list view (`/list`) gives full access to every echo without touching the map and shares its filters.
- The map canvas has an aria-label pointing to the list view.
- Toasts are announced through a polite live region.

## Privacy & safety

- Location is requested only after a tap; it's never stored, sent anywhere or shown to others.
- The composer reminds people to "share the memory, not someone else's private information", and the location picker warns when the centre looks like a residential address.
- Reporting hides locally and, in cloud mode, writes to a write-only collection. The copy never claims anyone reviewed it.

## Decisions made without explicit direction

- **Map provider:** OpenFreeMap (no key) + Photon for search, so the demo works instantly.
- **Backend:** Firebase Auth + Firestore (per request), with a local-only fallback when keys are absent.
- **Sign-in methods:** Google and email/password.
- **Desktop navigation:** a slim left rail.
- **Demo labelling:** a small "Fictional" tag in each story's metadata, a closing line under the signature, and a note on About.
- **Discovered echoes stay open** after a visit (stored locally), so walking away doesn't re-lock a story you've read.

## Next steps worth considering

- Server-side proximity verification (Cloud Function that returns locked stories only for verified nearby requests).
- Geohash bounding-box queries instead of loading recent echoes globally.
- A moderation console over the `reports` collection.
- Self-hosted Cormorant glyphs for map labels.
