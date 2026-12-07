# echoes.

**Every place holds a story.**

Echoes is an anonymous, location-based storytelling app. People leave short memories — with photos if they like — attached to real public places, and others find them in a feed, on a map, or by physically walking there.

- **Home** — an Instagram-style feed of echoes with photo carousels, likes and comments (all anonymous: everyone is "Someone").
- **Map** — the same echoes as glowing points on a custom map of Stockholm; some only open within 100 m.
- **Create** — up to 4 photos, a story, a feeling and a public place.
- **Collection** — your echoes and saved ones, as a grid.
- **Light & dark mode** — follows your system, or switch in the sidebar / Settings.

The prototype opens on Stockholm with 21 fictional echoes.

---

## Setup

Requirements: **Node.js 20.9+** (22 LTS recommended) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. That's it — with no configuration Echoes runs in **local mode** (see below), and the map needs no API key.

### Commands

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Development server with hot reload            |
| `npm run build`     | Production build                              |
| `npm start`         | Serve the production build                    |
| `npm run lint`      | ESLint                                        |
| `npm run typecheck` | TypeScript, no emit                           |
| `npm run check`     | Typecheck + lint + production build in one go |

---

## Data modes: local or Firebase

Echoes chooses its storage automatically:

| Mode      | When                                      | Where echoes live                                   | Accounts |
| --------- | ----------------------------------------- | --------------------------------------------------- | -------- |
| **Local** | No Firebase keys in `.env.local`          | This browser's `localStorage` only                  | None     |
| **Cloud** | `NEXT_PUBLIC_FIREBASE_*` keys are present | Firestore — shared between everyone using the app   | Firebase Auth (Google, email + password) |

In cloud mode, anyone can explore and read without an account. Signing up is required to **leave**, **save**, **edit** or **delete** an echo. Drafts are always kept locally, so nothing written before signing in is lost.

Set `NEXT_PUBLIC_ECHOES_DATA_MODE=local` to force local mode even when keys exist (handy for an offline classroom demo).

### Setting up Firebase

1. Create a project at <https://console.firebase.google.com>.
2. **Build → Authentication → Get started.** Enable **Email/Password** and **Google**.
3. **Build → Firestore Database → Create database** (production mode, a region near your users, e.g. `europe-north1`).
4. **Project settings → General → Your apps → Add app → Web.** Copy the config values.
5. `cp .env.example .env.local` and paste the values into the `NEXT_PUBLIC_FIREBASE_*` lines.
6. Deploy the security rules (they are what make "only the author can edit" real):
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add          # pick your project
   firebase deploy --only firestore:rules
   ```
   Or paste `firestore.rules` into **Firestore → Rules** in the console and publish.
7. When you deploy the site, add its domain under **Authentication → Settings → Authorized domains** (localhost is allowed by default).
8. Restart `npm run dev`. Settings will show **Cloud**.

Firestore layout:

```
echoes/{echoId}                          public echoes (authorId = Firebase uid, never shown)
photos/{photoId}                         compressed JPEG (base64), one doc per photo
reactions/{echoId}/likes/{uid}           one doc per like
reactions/{echoId}/comments/{commentId}  anonymous comments
users/{uid}/saved/{echoId}               private saved list
reports/{reportId}                       write-only report queue — no moderation UI yet
```

> **Whenever `firestore.rules` changes, publish it again** (paste into Firestore → Rules → Publish). Publishing, photos, likes and comments are rejected by older rules.

### Photos

Photos are resized to at most 1280 px and re-encoded as JPEG in the browser (this also strips EXIF metadata such as GPS location). In cloud mode each photo is stored as its own Firestore document, so the project stays on the free **Spark** plan — Firebase Storage would require the Blaze plan. Drafts and local-mode photos live in the browser's IndexedDB.

---

## Environment variables

All are optional. See `.env.example`.

| Variable                                   | Purpose                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` … `_APP_ID` | Enables cloud mode (Auth + Firestore)                    |
| `NEXT_PUBLIC_ECHOES_DATA_MODE=local`       | Forces local mode                                        |
| `NEXT_PUBLIC_MAP_TILES_URL`                | Any OpenMapTiles-schema TileJSON (default: OpenFreeMap)  |
| `NEXT_PUBLIC_MAP_GLYPHS_URL`               | Font glyph endpoint for map labels                       |
| `NEXT_PUBLIC_GEOCODER_URL`                 | Photon instance for place search (default: komoot)       |

Firebase web config values are public by design; access is controlled by `firestore.rules`.

---

## Map data

- **Renderer:** [MapLibre GL JS](https://maplibre.org) with a fully custom dark style (`lib/map-config.ts`).
- **Tiles:** [OpenFreeMap](https://openfreemap.org) vector tiles (OpenMapTiles schema, OpenStreetMap data). Free, no key, no registration.
- **Search & place names:** [Photon](https://photon.komoot.io) by komoot, over OpenStreetMap. Free, no key. If it's unreachable, search shows a quiet message and manual map selection keeps working.
- **Attribution:** "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" stays visible in the corner of the map, as the licences require.

To use another provider (e.g. MapTiler), point `NEXT_PUBLIC_MAP_TILES_URL` at an OpenMapTiles-compatible TileJSON; the custom style works unchanged.

---

## Demo mode

Some echoes are **Discover in person**: the story only opens within 100 m of where it was left.

To demonstrate this from anywhere:

1. Tap a dim, hollow ring with a small lock on the map (or open one from the list view).
2. In its panel, under **Demo mode**, choose **Simulate arriving here**.
3. A labelled "simulated you" appears on the map and the echo opens. Once discovered, it stays open.

Demo mode can be switched on/off and the simulated position cleared in **Settings**.

To test with your real location, tap the locate button on the map and allow location access. Your position is used only in the browser and never stored.

---

## Resetting local data

**Settings → Reset local data** clears everything Echoes stored in this browser (in local mode: your echoes, saved list, drafts, filters, demo settings and hidden echoes). The fictional echoes are built in and always return.

In cloud mode the reset clears only browser-side data; published echoes and accounts are untouched.

You can also clear every `echoes:v1:*` key from `localStorage` in your browser's dev tools.

---

## Prototype limitations

- **Photos in Firestore are a free-plan workaround.** Each is ≤ ~850 KB of base64. For real use, move them to Firebase Storage or another object store and keep only URLs in `photos`.
- **Like and comment counts** use Firestore count queries per post (3 reads per post shown). Fine for a demo; a larger app should keep counters updated by a Cloud Function.
- **Proximity locking is experiential, not secure.** The distance check runs in the browser, and in cloud mode locked stories are downloaded with the rest. A production version should keep locked stories server-side and release them only after a server-verified location check.
- **Local mode ownership is per-browser.** "My echoes" means "written in this browser". Clearing site data loses them.
- **No moderation.** Reporting hides an echo on your device and, in cloud mode, writes to a `reports` collection that nothing reads yet. The app never claims a person reviewed it.
- **Cloud mode loads up to 1,000 recent echoes at once.** Fine for a demo; a larger deployment should query by map bounds using geohashes (e.g. `geofire-common`) or move to Postgres + PostGIS.
- **Public geocoder.** The komoot Photon instance is shared and rate-limited. Self-host Photon for anything beyond a demo.
- **Map labels use Noto Sans** because the free glyph server only offers Noto; all interface typography is Cormorant Garamond and Inter.

---

## Adding a backend later

Everything that persists goes through one small interface, `EchoRepository` (`lib/repository/types.ts`), with two implementations: `local.ts` and `firestore.ts`. To move to another backend (Supabase, your own API):

1. Write a third implementation of `EchoRepository` — `subscribeCreated`, `create`, `update`, `remove`, `subscribeSaved`, `setSaved`, `report`.
2. Swap it in where `MemoriesProvider` picks the repository.
3. Replace the Firebase calls in `AuthProvider` with your auth provider's equivalents; the rest of the UI only uses `useAuth()`.

The UI, map and demo content don't change.

---

## Project structure

```
app/                 routes: / (feed), /map, /echo/[id], /leave, /collection, /about, /settings, /account
components/
  feed/              FeedView, PostCard, PhotoCarousel, PostActions, PostDetail, Comments, EmotionStories
  map/               EchoMap (MapLibre + layers), MapStage, MapControls, MapSearch, LocationPicker
  memory/            MemoryPreview, MemoryReader, LockedMemory, MemoryComposer, CategoryFilter, …
  explore/ collection/ about/ settings/ auth/
  layout/            AppShell, Navigation, Intro, PageFrame, MenuButton
  providers/         Auth, AppState, Memories, Map contexts
  ui/                Dialog, Toast, Wordmark
data/                demo memories, emotion categories
hooks/               geolocation, focus trap, memories in view
lib/                 distance, versioned storage, geocoding, map styles, repositories, photos, social
types/               Memory model
firestore.rules      security rules for cloud mode
DESIGN.md            architecture and creative decisions
```
