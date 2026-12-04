"use client";

import { useState } from "react";
import type { ReportReason } from "@/types/memory";
import { Dialog } from "@/components/ui/Dialog";
import { useMemories } from "@/components/providers/MemoriesProvider";

const REASONS: { id: ReportReason; label: string }[] = [
  { id: "personal-information", label: "It shares someone's personal information" },
  { id: "harassment", label: "Harassment or targeting someone" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "spam", label: "Spam or advertising" },
  { id: "other", label: "Something else" },
];

/**
 * Honest reporting for a prototype: the echo is hidden on this device, and
 * (in cloud mode) a record is written to a reports collection. Nobody is told
 * that a moderator has seen it, because none has.
 */
export function ReportDialog({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: () => void }) {
  const { report, hideLocally } = useMemories();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [result, setResult] = useState<{ sentToServer: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setBusy(true);
    setResult(await report(id, reason));
    setBusy(false);
  }

  if (result) {
    const finish = () => {
      hideLocally(id);
      onDone();
    };
    return (
      <Dialog title="It's hidden for you." onClose={finish}>
        <p className="text-[14px] leading-relaxed text-muted">
          This echo won&rsquo;t appear on this device again.{" "}
          {result.sentToServer
            ? "Your report was recorded, but this prototype has no moderation team yet, so nobody has reviewed it."
            : "This prototype isn't connected to a moderation service, so no one else has been notified."}{" "}
          You can bring hidden echoes back in Settings.
        </p>
        <button type="button" onClick={finish} className="btn-primary mt-5 w-full">
          Done
        </button>
      </Dialog>
    );
  }

  return (
    <Dialog title="Report this echo" description="It will be hidden from you right away." onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset>
          <legend className="sr-only">Reason</legend>
          <div className="-mx-2 space-y-0.5">
            {REASONS.map((r) => (
              <label key={r.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-surface-2">
                <input
                  type="radio"
                  name="reason"
                  value={r.id}
                  checked={reason === r.id}
                  onChange={() => setReason(r.id)}
                  className="h-4 w-4 accent-[#b8864a]"
                />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={!reason || busy} className="btn-primary mt-5 w-full">
          {busy ? "Hiding…" : "Report and hide"}
        </button>
      </form>
    </Dialog>
  );
}
