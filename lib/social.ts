/**
 * Likes and comments.
 *
 *   reactions/{echoId}/likes/{uid}          one doc per like
 *   reactions/{echoId}/comments/{commentId} { text, authorId, createdAt }
 *
 * Kept outside `echoes/` so demo echoes (which live in code) can be liked and
 * commented on too. Counts use Firestore aggregation queries.
 * Local mode stores only this browser's own likes and comments.
 */
import type { EchoComment, EchoStats } from "@/types/memory";
import { getFirebaseApp, isFirebaseConfigured } from "@/lib/firebase";
import { KEYS, readStorage, writeStorage } from "@/lib/storage";

export const COMMENT_MAX = 500;

export interface SocialRepository {
  getStats(echoId: string, uid: string | null): Promise<EchoStats>;
  setLiked(echoId: string, liked: boolean, uid: string | null): Promise<void>;
  subscribeComments(echoId: string, uid: string | null, cb: (c: EchoComment[]) => void): () => void;
  addComment(echoId: string, text: string, uid: string | null): Promise<void>;
  deleteComment(echoId: string, commentId: string, uid: string | null): Promise<void>;
}

/* ---------------- local ---------------- */

interface LocalSocial {
  likes: string[];
  comments: Record<string, { id: string; text: string; createdAt: string }[]>;
}

const isLocalSocial = (v: unknown): v is LocalSocial =>
  !!v && typeof v === "object" && Array.isArray((v as LocalSocial).likes) && typeof (v as LocalSocial).comments === "object";

function createLocalSocial(): SocialRepository {
  const listeners = new Map<string, Set<(c: EchoComment[]) => void>>();
  const read = () => readStorage(KEYS.social, isLocalSocial, { likes: [], comments: {} });
  const toComments = (echoId: string, s: LocalSocial): EchoComment[] =>
    (s.comments[echoId] ?? []).map((c) => ({ ...c, echoId, isMine: true }));
  const emit = (echoId: string, s: LocalSocial) => listeners.get(echoId)?.forEach((l) => l(toComments(echoId, s)));

  return {
    async getStats(echoId) {
      const s = read();
      return { likes: s.likes.includes(echoId) ? 1 : 0, comments: s.comments[echoId]?.length ?? 0, liked: s.likes.includes(echoId) };
    },
    async setLiked(echoId, liked) {
      const s = read();
      const likes = s.likes.filter((id) => id !== echoId);
      if (liked) likes.push(echoId);
      writeStorage(KEYS.social, { ...s, likes });
    },
    subscribeComments(echoId, _uid, cb) {
      if (!listeners.has(echoId)) listeners.set(echoId, new Set());
      listeners.get(echoId)!.add(cb);
      cb(toComments(echoId, read()));
      return () => listeners.get(echoId)?.delete(cb);
    },
    async addComment(echoId, text) {
      const s = read();
      const list = [...(s.comments[echoId] ?? []), { id: `c-${Date.now().toString(36)}`, text, createdAt: new Date().toISOString() }];
      const next = { ...s, comments: { ...s.comments, [echoId]: list } };
      writeStorage(KEYS.social, next);
      emit(echoId, next);
    },
    async deleteComment(echoId, commentId) {
      const s = read();
      const next = { ...s, comments: { ...s.comments, [echoId]: (s.comments[echoId] ?? []).filter((c) => c.id !== commentId) } };
      writeStorage(KEYS.social, next);
      emit(echoId, next);
    },
  };
}

/* ---------------- cloud ---------------- */

async function fsx() {
  const [mod, app] = await Promise.all([import("firebase/firestore"), getFirebaseApp()]);
  return { ...mod, db: mod.getFirestore(app) };
}

const needUid = (uid: string | null) => {
  if (!uid) throw new Error("auth/required");
  return uid;
};

function createCloudSocial(): SocialRepository {
  return {
    async getStats(echoId, uid) {
      const { collection, doc, getCountFromServer, getDoc, db } = await fsx();
      const [likes, comments, mine] = await Promise.all([
        getCountFromServer(collection(db, "reactions", echoId, "likes")),
        getCountFromServer(collection(db, "reactions", echoId, "comments")),
        uid ? getDoc(doc(db, "reactions", echoId, "likes", uid)) : Promise.resolve(null),
      ]);
      return { likes: likes.data().count, comments: comments.data().count, liked: !!mine?.exists() };
    },
    async setLiked(echoId, liked, uid) {
      const id = needUid(uid);
      const { doc, setDoc, deleteDoc, serverTimestamp, db } = await fsx();
      const ref = doc(db, "reactions", echoId, "likes", id);
      if (liked) await setDoc(ref, { createdAt: serverTimestamp() });
      else await deleteDoc(ref);
    },
    subscribeComments(echoId, uid, cb) {
      let unsub: (() => void) | null = null;
      let cancelled = false;
      fsx()
        .then(({ collection, onSnapshot, orderBy, query, limit, db }) => {
          if (cancelled) return;
          unsub = onSnapshot(
            query(collection(db, "reactions", echoId, "comments"), orderBy("createdAt", "asc"), limit(200)),
            (snap) => {
              const list: EchoComment[] = [];
              snap.forEach((d) => {
                const v = d.data({ serverTimestamps: "estimate" });
                if (typeof v.text !== "string") return;
                const created = v.createdAt?.toDate ? (v.createdAt.toDate() as Date).toISOString() : new Date().toISOString();
                list.push({ id: d.id, echoId, text: v.text, createdAt: created, authorId: v.authorId, isMine: !!uid && v.authorId === uid });
              });
              cb(list);
            },
            () => cb([]),
          );
        })
        .catch(() => cb([]));
      return () => {
        cancelled = true;
        unsub?.();
      };
    },
    async addComment(echoId, text, uid) {
      const id = needUid(uid);
      const { addDoc, collection, serverTimestamp, db } = await fsx();
      await addDoc(collection(db, "reactions", echoId, "comments"), { text, authorId: id, createdAt: serverTimestamp() });
    },
    async deleteComment(echoId, commentId, uid) {
      needUid(uid);
      const { doc, deleteDoc, db } = await fsx();
      await deleteDoc(doc(db, "reactions", echoId, "comments", commentId));
    },
  };
}

export const createSocialRepository = (): SocialRepository =>
  isFirebaseConfigured ? createCloudSocial() : createLocalSocial();
