"use client";

import { useId, useState } from "react";
import { describeAuthError, useAuth } from "@/components/providers/AuthProvider";

type View = "signin" | "signup" | "reset";

/**
 * Sign in / create account / reset password.
 * Only the email is stored with Firebase Auth; it is never shown publicly
 * and never attached to an echo.
 */
export function AuthForm({ onDone }: { onDone?: () => void }) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
  const [view, setView] = useState<View>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const emailId = useId();
  const pwId = useId();
  const errId = useId();

  async function run(fn: () => Promise<void>, success?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice(success);
      else onDone?.();
    } catch (err) {
      setError(describeAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (view === "reset") {
      run(() => resetPassword(email), "If an account exists for that address, a reset link is on its way.");
    } else if (view === "signup") {
      run(() => signUpWithEmail(email, password));
    } else {
      run(() => signInWithEmail(email, password));
    }
  }

  const heading = { signin: "Sign in", signup: "Create an account", reset: "Reset your password" }[view];

  return (
    <div>
      {view !== "reset" && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(signInWithGoogle)}
            className="btn-secondary min-h-11 w-full border border-line"
          >
            <GoogleGlyph />
            Continue with Google
          </button>
          <div className="my-5 flex items-center gap-4 text-muted" aria-hidden>
            <span className="h-px flex-1 bg-line-strong" />
            <span className="text-[13px] font-semibold">OR</span>
            <span className="h-px flex-1 bg-line-strong" />
          </div>
        </>
      )}

      <form onSubmit={submit} noValidate aria-describedby={error ? errId : undefined}>
        <p className="sr-only">{heading}</p>
        <label htmlFor={emailId} className="label-sm block">
          Email
        </label>
        <input
          id={emailId}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field mt-1"
        />
        {view !== "reset" && (
          <>
            <label htmlFor={pwId} className="label-sm mt-3 block">
              Password
            </label>
            <input
              id={pwId}
              type="password"
              autoComplete={view === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field mt-1"
            />
          </>
        )}

        {error && (
          <p id={errId} role="alert" className="mt-4 text-[14px] text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-4 text-[14px] text-[var(--emo-hope)]">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-primary mt-5 w-full"
        >
          {busy ? "One moment…" : { signin: "Sign in", signup: "Create account", reset: "Send reset link" }[view]}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap justify-between gap-2 text-[13.5px]">
        {view === "signin" ? (
          <>
            <button type="button" className="min-h-11 font-semibold text-accent-text hover:underline" onClick={() => setView("signup")}>
              New here? Create an account
            </button>
            <button type="button" className="min-h-11 font-semibold text-accent-text hover:underline" onClick={() => setView("reset")}>
              Forgot password
            </button>
          </>
        ) : (
          <button type="button" className="min-h-11 font-semibold text-accent-text hover:underline" onClick={() => setView("signin")}>
            I already have an account
          </button>
        )}
      </div>

      <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
        Your account only records which echoes you wrote and kept. Your email is never shown, and every echo stays
        anonymous.
      </p>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
