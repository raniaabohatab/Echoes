"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageFrame } from "@/components/layout/PageFrame";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { Orb } from "@/components/memory/bits";
import { Wordmark } from "@/components/ui/Wordmark";
import { AuthForm } from "./AuthForm";

export function AccountView() {
  const { accountsEnabled, user, ready, signOut } = useAuth();
  const { showToast } = useAppState();
  const router = useRouter();

  return (
    <PageFrame title="Account" width="max-w-[400px]">
      {!accountsEnabled ? (
        <div className="card p-6 text-center">
          <p className="text-[17px] font-semibold">Accounts aren&rsquo;t switched on in this copy.</p>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Echoes is running in local mode, so everything is stored in this browser and nobody needs to sign in. Add Firebase keys
            to <code>.env.local</code> to enable sign-up (see the README).
          </p>
          <Link href="/" className="btn-primary mt-5">
            Back to the feed
          </Link>
        </div>
      ) : !ready ? (
        <p className="py-16 text-center text-[14px] text-muted" role="status">
          One moment…
        </p>
      ) : user ? (
        <div className="card p-6 text-center">
          <Orb size={72} />
          <p className="mt-4 text-[13px] text-muted">Signed in as</p>
          <p className="text-[17px] font-semibold">{user.email ?? user.displayName ?? "you"}</p>
          <p className="mt-2 text-[13.5px] text-muted">Only you can see this. Everything you post appears as “Someone”.</p>
          <div className="mt-6 grid gap-2">
            <Link href="/collection" className="btn-primary">
              Your collection
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                showToast("Signed out.");
                router.push("/");
              }}
              className="btn-secondary"
            >
              Sign out
            </button>
          </div>
        </div>
      ) : (
        <div className="card px-6 pb-6 pt-8 desk:px-10">
          <div className="text-center">
            <Wordmark className="text-[38px]" />
            <p className="mt-2 text-[15px] font-semibold text-muted">Sign up to share the moments places hold.</p>
          </div>
          <div className="mt-6">
            <AuthForm onDone={() => showToast("Welcome. The city is yours to wander.")} />
          </div>
        </div>
      )}
    </PageFrame>
  );
}
