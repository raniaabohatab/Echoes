/**
 * Firebase configuration.
 *
 * Echoes runs in one of two data modes:
 *  - "cloud": Firebase Auth + Firestore, when the NEXT_PUBLIC_FIREBASE_* env
 *    vars are present. Echoes are shared between everyone using the app.
 *  - "local": browser-only localStorage, when Firebase isn't configured (or
 *    NEXT_PUBLIC_ECHOES_DATA_MODE=local). Useful for offline classroom demos.
 *
 * Firebase SDK modules are imported lazily so local mode never downloads them.
 */
import type { FirebaseApp } from "firebase/app";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured =
  process.env.NEXT_PUBLIC_ECHOES_DATA_MODE !== "local" &&
  !!firebaseConfig.apiKey &&
  !!firebaseConfig.authDomain &&
  !!firebaseConfig.projectId &&
  !!firebaseConfig.appId;

export type DataMode = "cloud" | "local";
export const DATA_MODE: DataMode = isFirebaseConfigured ? "cloud" : "local";

let appPromise: Promise<FirebaseApp> | null = null;

export function getFirebaseApp(): Promise<FirebaseApp> {
  if (!isFirebaseConfigured) return Promise.reject(new Error("Firebase is not configured"));
  if (!appPromise) {
    appPromise = import("firebase/app").then(({ initializeApp, getApps, getApp }) =>
      getApps().length ? getApp() : initializeApp(firebaseConfig),
    );
  }
  return appPromise;
}
