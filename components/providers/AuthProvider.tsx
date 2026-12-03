"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DATA_MODE, getFirebaseApp, isFirebaseConfigured } from "@/lib/firebase";

export interface EchoUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface PendingPrompt {
  reason: string;
  onSuccess?: () => void;
}

interface AuthContextValue {
  mode: typeof DATA_MODE;
  /** True when accounts exist (cloud mode). In local mode nobody needs to sign in. */
  accountsEnabled: boolean;
  user: EchoUser | null;
  /** Current uid, read synchronously (safe inside callbacks that run right after sign-in). */
  getUid: () => string | null;
  ready: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Run `action` if the visitor may write; otherwise open the sign-in dialog
   * and run it after they sign in. In local mode it always runs immediately.
   */
  requireAccount: (reason: string, action: () => void) => void;
  prompt: PendingPrompt | null;
  closePrompt: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function authModule() {
  const [mod, app] = await Promise.all([import("firebase/auth"), getFirebaseApp()]);
  return { ...mod, auth: mod.getAuth(app) };
}

/** Turn Firebase error codes into calm, human sentences. */
export function describeAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look quite right.";
    case "auth/missing-password":
    case "auth/weak-password":
      return "Choose a password of at least 6 characters.";
    case "auth/email-already-in-use":
      return "There's already an account with that email. Try signing in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That email and password don't match an account.";
    case "auth/too-many-requests":
      return "Too many attempts. Take a breath and try again in a minute.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "The sign-in window was closed before finishing.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't enabled in the Firebase console yet.";
    case "auth/unauthorized-domain":
      return "This domain isn't authorised in Firebase Authentication settings.";
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
    case "auth/invalid-api-key":
      return "Firebase isn't configured correctly — check the API key in .env.local.";
    case "auth/network-request-failed":
      return "Couldn't reach the sign-in service. Check your connection.";
    default:
      return "Something went wrong while signing in. Please try again.";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<EchoUser | null>(null);
  const [ready, setReady] = useState(!isFirebaseConfigured);
  const [prompt, setPrompt] = useState<PendingPrompt | null>(null);
  const uidRef = useRef<string | null>(null);
  const pendingRef = useRef<PendingPrompt | null>(null);
  const getUid = useCallback(() => uidRef.current, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let unsub: (() => void) | undefined;
    let cancelled = false;
    authModule()
      .then(({ auth, onAuthStateChanged }) => {
        if (cancelled) return;
        unsub = onAuthStateChanged(auth, (u) => {
          uidRef.current = u?.uid ?? null;
          setUser(u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null);
          setReady(true);
          // Complete whatever the visitor was doing when we asked them to sign in.
          const pending = pendingRef.current;
          if (u && pending) {
            pendingRef.current = null;
            setPrompt(null);
            pending.onSuccess?.();
          }
        });
      })
      .catch(() => setReady(true));
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { auth, GoogleAuthProvider, signInWithPopup } = await authModule();
    await signInWithPopup(auth, new GoogleAuthProvider());
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const { auth, signInWithEmailAndPassword } = await authModule();
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    const { auth, createUserWithEmailAndPassword } = await authModule();
    await createUserWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { auth, sendPasswordResetEmail } = await authModule();
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    const { auth, signOut: fbSignOut } = await authModule();
    await fbSignOut(auth);
  }, []);

  const requireAccount = useCallback(
    (reason: string, action: () => void) => {
      if (!isFirebaseConfigured || uidRef.current) action();
      else {
        const p = { reason, onSuccess: action };
        pendingRef.current = p;
        setPrompt(p);
      }
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      mode: DATA_MODE,
      accountsEnabled: isFirebaseConfigured,
      user,
      getUid,
      ready,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      signOut,
      requireAccount,
      prompt,
      closePrompt: () => {
        pendingRef.current = null;
        setPrompt(null);
      },
    }),
    [user, getUid, ready, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, signOut, requireAccount, prompt],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
