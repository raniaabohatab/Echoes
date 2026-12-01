export type Emotion =
  | "love"
  | "nostalgia"
  | "joy"
  | "grief"
  | "hope"
  | "solitude"
  | "wonder";

/**
 * A photo attached to an echo. `src` is a scheme-prefixed reference:
 *   "/demo/…"   static file in /public
 *   "idb:<id>"  stored in this browser's IndexedDB (local mode, drafts)
 *   "fs:<id>"   stored in Firestore `photos/{id}` (cloud mode)
 */
export interface PhotoRef {
  src: string;
  w: number;
  h: number;
}

export interface MemoryLocation {
  /** Public place name, e.g. "Monteliusvägen" */
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export interface Memory {
  id: string;
  title: string;
  story: string;
  /** Short atmospheric line shown instead of the story while locked. */
  teaser: string;
  emotion: Emotion;

  location: MemoryLocation;

  /** Free-text approximate time period, e.g. "Winter 2019" or "2019-11". */
  memoryDate?: string;
  createdAt: string;

  photos?: PhotoRef[];

  isProximityLocked: boolean;
  unlockRadiusMeters: number;

  isDemo: boolean;
  /** True when created from this browser (local mode) or by the signed-in user (cloud mode). */
  isLocallyCreated: boolean;

  /** Opaque Firebase uid of the author. Only present for cloud-stored echoes. */
  authorId?: string;
}

/** The fields an author writes. Everything else is derived on publish. */
export interface MemoryDraft {
  title: string;
  story: string;
  emotion: Emotion | null;
  location: MemoryLocation | null;
  memoryDate: string;
  isProximityLocked: boolean;
  photos: PhotoRef[];
  /** When editing an existing echo. */
  editingId?: string;
  updatedAt?: string;
}

export interface SavedEntry {
  id: string;
  savedAt: string;
}

export type ReportReason =
  | "personal-information"
  | "harassment"
  | "inappropriate"
  | "spam"
  | "other";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface EchoComment {
  id: string;
  echoId: string;
  text: string;
  createdAt: string;
  authorId?: string;
  /** Written by the current visitor. */
  isMine: boolean;
}

export interface EchoStats {
  likes: number;
  comments: number;
  liked: boolean;
}
