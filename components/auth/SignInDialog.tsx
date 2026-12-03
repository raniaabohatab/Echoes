"use client";

import { Dialog } from "@/components/ui/Dialog";
import { useAuth } from "@/components/providers/AuthProvider";
import { AuthForm } from "./AuthForm";

/** Opened when an action (saving, publishing) needs an account. */
export function SignInDialog({ reason }: { reason: string }) {
  const { closePrompt } = useAuth();
  return (
    <Dialog title="Join Echoes" description={reason} onClose={closePrompt}>
      <AuthForm />
    </Dialog>
  );
}
