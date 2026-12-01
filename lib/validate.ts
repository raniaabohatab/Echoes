import { isEmotion } from "@/data/categories";
import type { Memory, MemoryDraft, PhotoRef, SavedEntry } from "@/types/memory";
import { isLatLng } from "./storage";

export const LIMITS = {
  titleMax: 80,
  storyMin: 20,
  storyMax: 1500,
  placeMax: 80,
  dateMax: 40,
} as const;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";

export function isMemoryLocation(v: unknown): v is Memory["location"] {
  return isObj(v) && typeof v.name === "string" && typeof v.city === "string" && isLatLng(v);
}

export const MAX_PHOTOS = 4;

export function isPhotoRef(v: unknown): v is PhotoRef {
  return isObj(v) && typeof v.src === "string" && typeof v.w === "number" && typeof v.h === "number";
}

export const isPhotoRefs = (v: unknown): v is PhotoRef[] =>
  Array.isArray(v) && v.length <= MAX_PHOTOS && v.every(isPhotoRef);

export function isMemory(v: unknown): v is Memory {
  return (
    isObj(v) &&
    typeof v.id === "string" &&
    typeof v.title === "string" &&
    typeof v.story === "string" &&
    typeof v.teaser === "string" &&
    isEmotion(v.emotion) &&
    isMemoryLocation(v.location) &&
    typeof v.createdAt === "string" &&
    typeof v.isProximityLocked === "boolean" &&
    typeof v.unlockRadiusMeters === "number" &&
    (v.photos === undefined || isPhotoRefs(v.photos))
  );
}

export const isMemoryArray = (v: unknown): v is Memory[] => Array.isArray(v) && v.every(isMemory);

export function isSavedEntries(v: unknown): v is SavedEntry[] {
  return (
    Array.isArray(v) &&
    v.every((e) => isObj(e) && typeof e.id === "string" && typeof e.savedAt === "string")
  );
}

export function isDraft(v: unknown): v is MemoryDraft {
  return (
    isObj(v) &&
    typeof v.title === "string" &&
    typeof v.story === "string" &&
    (v.emotion === null || isEmotion(v.emotion)) &&
    (v.location === null || isMemoryLocation(v.location)) &&
    typeof v.memoryDate === "string" &&
    typeof v.isProximityLocked === "boolean" &&
    (v.photos === undefined || isPhotoRefs(v.photos))
  );
}

export interface DraftErrors {
  title?: string;
  story?: string;
  emotion?: string;
  location?: string;
}

export function validateDraft(d: MemoryDraft): DraftErrors {
  const e: DraftErrors = {};
  const title = d.title.trim();
  const story = d.story.trim();
  if (!title) e.title = "Give this memory a title.";
  else if (title.length > LIMITS.titleMax) e.title = `Keep the title under ${LIMITS.titleMax} characters.`;
  if (story.length < LIMITS.storyMin) e.story = `Write at least ${LIMITS.storyMin} characters.`;
  else if (story.length > LIMITS.storyMax) e.story = `Keep the story under ${LIMITS.storyMax} characters.`;
  if (!d.emotion) e.emotion = "Choose the feeling that holds this memory.";
  if (!d.location) e.location = "Choose where this memory belongs.";
  return e;
}

const LOCKED_TEASERS: Record<string, string> = {
  love: "Someone loved someone here. Come closer to read it.",
  nostalgia: "Someone keeps coming back to this place, at least in their mind.",
  joy: "Something made someone very happy, right about here.",
  grief: "Someone left something tender here. It waits for you in person.",
  hope: "Something began here for someone.",
  solitude: "Someone spent a quiet moment here, alone.",
  wonder: "Someone saw something here they never forgot.",
};

/**
 * Derive a teaser for a newly written memory. Locked memories get an
 * atmospheric line that reveals nothing of the story itself.
 */
export function deriveTeaser(story: string, emotion?: string | null, locked = false): string {
  if (locked) return LOCKED_TEASERS[emotion ?? ""] ?? "Someone left a memory here. Come closer to read it.";
  return firstSentence(story);
}

function firstSentence(story: string): string {
  const clean = story.trim().replace(/\s+/g, " ");
  const first = clean.split(/(?<=[.!?])\s/)[0] ?? clean;
  return first.length > 140 ? `${first.slice(0, 137).trimEnd()}…` : first;
}

export const EMPTY_DRAFT: MemoryDraft = {
  title: "",
  story: "",
  emotion: null,
  location: null,
  memoryDate: "",
  isProximityLocked: false,
  photos: [],
};
