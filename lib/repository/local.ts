import type { Memory, SavedEntry } from "@/types/memory";
import { KEYS, readStorage, writeStorage } from "@/lib/storage";
import { deriveTeaser, isMemoryArray, isSavedEntries } from "@/lib/validate";
import type { EchoRepository, PublishInput } from "./types";
import { deleteLocalPhotos } from "@/lib/photos";

type Listener<T> = (v: T) => void;

function newId() {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `local-${Date.now().toString(36)}-${rand}`;
}

/** Browser-only repository. Ownership = "created in this browser". */
export function createLocalRepository(): EchoRepository {
  const createdListeners = new Set<Listener<Memory[]>>();
  const savedListeners = new Set<Listener<SavedEntry[]>>();

  const readCreated = () => readStorage(KEYS.created, isMemoryArray, []);
  const readSaved = () => readStorage(KEYS.saved, isSavedEntries, []);

  const writeCreated = (list: Memory[]) => {
    if (!writeStorage(KEYS.created, list)) throw new Error("Storage is unavailable");
    createdListeners.forEach((l) => l(list));
  };
  const writeSaved = (list: SavedEntry[]) => {
    writeStorage(KEYS.saved, list);
    savedListeners.forEach((l) => l(list));
  };

  return {
    mode: "local",

    subscribeCreated(_uid, onData) {
      createdListeners.add(onData);
      onData(readCreated());
      return () => createdListeners.delete(onData);
    },

    async create(input) {
      const memory: Memory = {
        id: newId(),
        title: input.title.trim(),
        story: input.story.trim(),
        teaser: deriveTeaser(input.story, input.emotion, input.isProximityLocked),
        emotion: input.emotion,
        location: input.location,
        memoryDate: input.memoryDate.trim() || undefined,
        createdAt: new Date().toISOString(),
        photos: input.photos,
        isProximityLocked: input.isProximityLocked,
        unlockRadiusMeters: 100,
        isDemo: false,
        isLocallyCreated: true,
      };
      writeCreated([memory, ...readCreated()]);
      return memory;
    },

    async update(id, input) {
      const before = readCreated().find((m) => m.id === id);
      const keep = new Set(input.photos.map((p) => p.src));
      await deleteLocalPhotos((before?.photos ?? []).filter((p) => !keep.has(p.src)));
      writeCreated(
        readCreated().map((m) =>
          m.id === id
            ? {
                ...m,
                title: input.title.trim(),
                story: input.story.trim(),
                teaser: deriveTeaser(input.story, input.emotion, input.isProximityLocked),
                emotion: input.emotion,
                location: input.location,
                memoryDate: input.memoryDate.trim() || undefined,
                isProximityLocked: input.isProximityLocked,
                photos: input.photos,
              }
            : m,
        ),
      );
    },

    async remove(id) {
      await deleteLocalPhotos(readCreated().find((m) => m.id === id)?.photos);
      writeCreated(readCreated().filter((m) => m.id !== id));
      writeSaved(readSaved().filter((s) => s.id !== id));
    },

    subscribeSaved(_uid, onData) {
      savedListeners.add(onData);
      onData(readSaved());
      return () => savedListeners.delete(onData);
    },

    async setSaved(id, saved) {
      const current = readSaved().filter((s) => s.id !== id);
      writeSaved(saved ? [{ id, savedAt: new Date().toISOString() }, ...current] : current);
    },

    async report() {
      // No moderation service exists in local mode.
      return false;
    },
  };
}

export type { PublishInput };
