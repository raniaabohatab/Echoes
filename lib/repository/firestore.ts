import type { Memory, SavedEntry } from "@/types/memory";
import { getFirebaseApp } from "@/lib/firebase";
import { deriveTeaser, isMemoryLocation, isPhotoRefs } from "@/lib/validate";
import { deleteCloudPhotos, uploadPhotos } from "@/lib/photos";
import { isEmotion } from "@/data/categories";
import type { EchoRepository, PublishInput } from "./types";

/**
 * Firestore-backed repository.
 *
 *   echoes/{echoId}                 public echoes, written by signed-in authors
 *   users/{uid}/saved/{echoId}      private saved list
 *   reports/{reportId}              write-only report queue (no moderator UI yet)
 *
 * See firestore.rules for the access rules that make ownership real.
 */

const fs = () => import("firebase/firestore");

async function db() {
  const [{ getFirestore }, app] = await Promise.all([fs(), getFirebaseApp()]);
  return getFirestore(app);
}

function toIso(value: unknown): string {
  if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    return (value.toDate() as Date).toISOString();
  }
  return typeof value === "string" ? value : new Date().toISOString();
}

function docToMemory(id: string, d: Record<string, unknown>, uid: string | null): Memory | null {
  if (
    typeof d.title !== "string" ||
    typeof d.story !== "string" ||
    !isEmotion(d.emotion) ||
    !isMemoryLocation(d.location)
  ) {
    return null;
  }
  const locked = d.isProximityLocked === true;
  return {
    id,
    title: d.title,
    story: d.story,
    teaser: typeof d.teaser === "string" ? d.teaser : deriveTeaser(d.story, d.emotion, locked),
    emotion: d.emotion,
    location: d.location,
    memoryDate: typeof d.memoryDate === "string" && d.memoryDate ? d.memoryDate : undefined,
    createdAt: toIso(d.createdAt),
    photos: isPhotoRefs(d.photos) ? d.photos : undefined,
    isProximityLocked: locked,
    unlockRadiusMeters: typeof d.unlockRadiusMeters === "number" ? d.unlockRadiusMeters : 100,
    isDemo: false,
    isLocallyCreated: !!uid && d.authorId === uid,
    authorId: typeof d.authorId === "string" ? d.authorId : undefined,
  };
}

function payload(input: PublishInput) {
  return {
    photos: input.photos.map((p) => ({ src: p.src, w: p.w, h: p.h })),
    title: input.title.trim(),
    story: input.story.trim(),
    teaser: deriveTeaser(input.story, input.emotion, input.isProximityLocked),
    emotion: input.emotion,
    location: {
      name: input.location.name,
      city: input.location.city,
      latitude: input.location.latitude,
      longitude: input.location.longitude,
    },
    memoryDate: input.memoryDate.trim() || null,
    isProximityLocked: input.isProximityLocked,
    unlockRadiusMeters: 100,
  };
}

function requireUid(uid: string | null): string {
  if (!uid) throw new Error("auth/required");
  return uid;
}

export function createFirestoreRepository(): EchoRepository {
  return {
    mode: "cloud",

    subscribeCreated(uid, onData, onError) {
      let unsub: (() => void) | null = null;
      let cancelled = false;
      Promise.all([fs(), db()])
        .then(([{ collection, onSnapshot, orderBy, query, limit }, database]) => {
          if (cancelled) return;
          const q = query(collection(database, "echoes"), orderBy("createdAt", "desc"), limit(1000));
          unsub = onSnapshot(
            q,
            (snap) => {
              const list: Memory[] = [];
              snap.forEach((doc) => {
                const m = docToMemory(doc.id, doc.data({ serverTimestamps: "estimate" }), uid);
                if (m) list.push(m);
              });
              onData(list);
            },
            (err) => onError(err),
          );
        })
        .catch((err: Error) => onError(err));
      return () => {
        cancelled = true;
        unsub?.();
      };
    },

    async create(input, uid) {
      const author = requireUid(uid);
      const [{ addDoc, collection, serverTimestamp }, database] = await Promise.all([fs(), db()]);
      const photos = await uploadPhotos(input.photos, author);
      const data = payload({ ...input, photos });
      const ref = await addDoc(collection(database, "echoes"), {
        ...data,
        authorId: author,
        createdAt: serverTimestamp(),
      });
      return {
        ...data,
        id: ref.id,
        memoryDate: data.memoryDate ?? undefined,
        createdAt: new Date().toISOString(),
        isDemo: false,
        isLocallyCreated: true,
        authorId: author,
      };
    },

    async update(id, input, uid) {
      const author = requireUid(uid);
      const [{ doc, getDoc, updateDoc }, database] = await Promise.all([fs(), db()]);
      const ref = doc(database, "echoes", id);
      const before = (await getDoc(ref)).data()?.photos;
      const photos = await uploadPhotos(input.photos, author);
      await updateDoc(ref, payload({ ...input, photos }));
      const keep = new Set(photos.map((p) => p.src));
      if (isPhotoRefs(before)) await deleteCloudPhotos(before.filter((p) => !keep.has(p.src)));
    },

    async remove(id, uid) {
      const owner = requireUid(uid);
      const [{ doc, deleteDoc, getDoc }, database] = await Promise.all([fs(), db()]);
      const before = (await getDoc(doc(database, "echoes", id))).data()?.photos;
      await deleteDoc(doc(database, "echoes", id));
      if (isPhotoRefs(before)) await deleteCloudPhotos(before);
      await deleteDoc(doc(database, "users", owner, "saved", id)).catch(() => {});
    },

    subscribeSaved(uid, onData) {
      if (!uid) {
        onData([]);
        return () => {};
      }
      let unsub: (() => void) | null = null;
      let cancelled = false;
      Promise.all([fs(), db()])
        .then(([{ collection, onSnapshot }, database]) => {
          if (cancelled) return;
          unsub = onSnapshot(
            collection(database, "users", uid, "saved"),
            (snap) => {
              const list: SavedEntry[] = [];
              snap.forEach((d) =>
                list.push({ id: d.id, savedAt: toIso(d.data({ serverTimestamps: "estimate" }).savedAt) }),
              );
              list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
              onData(list);
            },
            () => onData([]),
          );
        })
        .catch(() => onData([]));
      return () => {
        cancelled = true;
        unsub?.();
      };
    },

    async setSaved(id, saved, uid) {
      const owner = requireUid(uid);
      const [{ doc, setDoc, deleteDoc, serverTimestamp }, database] = await Promise.all([fs(), db()]);
      const ref = doc(database, "users", owner, "saved", id);
      if (saved) await setDoc(ref, { savedAt: serverTimestamp() });
      else await deleteDoc(ref);
    },

    async report(id, reason, uid) {
      if (!uid) return false;
      try {
        const [{ addDoc, collection, serverTimestamp }, database] = await Promise.all([fs(), db()]);
        await addDoc(collection(database, "reports"), {
          echoId: id,
          reason,
          reporterId: uid,
          createdAt: serverTimestamp(),
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}
