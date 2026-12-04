/**
 * Photos for echoes.
 *
 * - Compression happens in the browser: images are redrawn on a canvas at most
 *   1280px on the long edge and re-encoded as JPEG. Redrawing also strips EXIF
 *   metadata, including any GPS coordinates embedded by phone cameras.
 * - Local mode / drafts keep photos in IndexedDB (localStorage is too small).
 * - Cloud mode stores each photo as its own Firestore document `photos/{id}`
 *   (base64 JPEG, < 900 KB), so the project stays on the free Spark plan.
 */
import type { PhotoRef } from "@/types/memory";
import { getFirebaseApp } from "@/lib/firebase";

const MAX_EDGE = 1280;
const MAX_DATA_URL = 850_000; // characters; keeps each Firestore doc well under 1 MiB

/* ---------------- compression ---------------- */

export class PhotoError extends Error {}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // Fallback for browsers without createImageBitmap support for this type.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new PhotoError("This photo format isn't supported here. Try a JPEG or PNG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function compressPhoto(file: File): Promise<{ dataUrl: string; w: number; h: number }> {
  if (!file.type.startsWith("image/")) throw new PhotoError("That file isn't an image.");
  const img = await decode(file);
  const iw = "naturalWidth" in img ? img.naturalWidth : img.width;
  const ih = "naturalHeight" in img ? img.naturalHeight : img.height;
  let edge = MAX_EDGE;
  let quality = 0.8;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, edge / Math.max(iw, ih));
    const w = Math.round(iw * scale);
    const h = Math.round(ih * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PhotoError("Couldn't process this photo.");
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= MAX_DATA_URL) {
      if ("close" in img) img.close();
      return { dataUrl, w, h };
    }
    quality = Math.max(0.55, quality - 0.08);
    edge = Math.round(edge * 0.85);
  }
  throw new PhotoError("That photo is too large to process.");
}

/* ---------------- IndexedDB ---------------- */

const DB_NAME = "echoes-photos";
const STORE = "photos";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export async function putLocalPhoto(dataUrl: string): Promise<string> {
  const id = newId();
  await idb("readwrite", (s) => s.put(dataUrl, id));
  return `idb:${id}`;
}

export async function deleteLocalPhotos(refs: PhotoRef[] = []) {
  await Promise.all(
    refs.filter((r) => r.src.startsWith("idb:")).map((r) => idb("readwrite", (s) => s.delete(r.src.slice(4))).catch(() => {})),
  );
}

export async function clearLocalPhotos() {
  try {
    await idb("readwrite", (s) => s.clear());
  } catch {
    /* ignore */
  }
}

/* ---------------- Firestore ---------------- */

async function firestore() {
  const [mod, app] = await Promise.all([import("firebase/firestore"), getFirebaseApp()]);
  return { ...mod, db: mod.getFirestore(app) };
}

/** Upload draft photos (idb:) to Firestore; already-uploaded refs pass through. */
export async function uploadPhotos(refs: PhotoRef[], uid: string): Promise<PhotoRef[]> {
  const out: PhotoRef[] = [];
  for (const ref of refs) {
    if (!ref.src.startsWith("idb:")) {
      out.push(ref);
      continue;
    }
    const data = await resolvePhoto(ref.src);
    if (!data) continue;
    const { addDoc, collection, serverTimestamp, db } = await firestore();
    const doc = await addDoc(collection(db, "photos"), {
      data,
      w: ref.w,
      h: ref.h,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    out.push({ src: `fs:${doc.id}`, w: ref.w, h: ref.h });
  }
  return out;
}

export async function deleteCloudPhotos(refs: PhotoRef[] = []) {
  const ids = refs.filter((r) => r.src.startsWith("fs:")).map((r) => r.src.slice(3));
  if (!ids.length) return;
  const { doc, deleteDoc, db } = await firestore();
  await Promise.all(ids.map((id) => deleteDoc(doc(db, "photos", id)).catch(() => {})));
}

/* ---------------- resolution ---------------- */

const cache = new Map<string, Promise<string | null>>();

/** Turn a PhotoRef src into something an <img> can show. Cached per session. */
export function resolvePhoto(src: string): Promise<string | null> {
  if (!src.startsWith("idb:") && !src.startsWith("fs:")) return Promise.resolve(src);
  let p = cache.get(src);
  if (!p) {
    p = (async () => {
      try {
        if (src.startsWith("idb:")) {
          return (await idb<string | undefined>("readonly", (s) => s.get(src.slice(4)))) ?? null;
        }
        const { doc, getDoc, db } = await firestore();
        const snap = await getDoc(doc(db, "photos", src.slice(3)));
        const data = snap.data()?.data;
        return typeof data === "string" ? data : null;
      } catch {
        return null;
      }
    })();
    cache.set(src, p);
    p.then((v) => {
      if (v === null) cache.delete(src);
    });
  }
  return p;
}
