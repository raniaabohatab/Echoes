"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { MapPin, Link2, Flag, PencilLine, Trash2 } from "lucide-react";
import type { Memory } from "@/types/memory";
import type { MenuItem } from "@/components/ui/Menu";
import { Dialog } from "@/components/ui/Dialog";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useMap } from "@/components/providers/MapProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { ReportDialog } from "./ReportDialog";

export function echoUrl(id: string) {
  return typeof window === "undefined" ? `/echo/${id}` : `${window.location.origin}/echo/${encodeURIComponent(id)}`;
}

/** Share sheet where available, otherwise copy the link. */
export async function shareEcho(memory: Memory, toast: (m: string) => void) {
  const url = echoUrl(memory.id);
  try {
    if (navigator.share) {
      await navigator.share({ title: memory.title, text: `An echo at ${memory.location.name}`, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast("Link copied.");
  } catch {
    /* share sheet dismissed */
  }
}

/**
 * The "⋯" menu for a post, plus the dialogs it opens.
 * Own echoes: edit, delete. Others: report. Everyone: map, copy link.
 */
export function usePostActions(memory: Memory, opts: { afterRemove?: () => void } = {}) {
  const router = useRouter();
  const { remove } = useMemories();
  const { showToast } = useAppState();
  const { select, flyTo } = useMap();
  const { accountsEnabled } = useAuth();
  const [dialog, setDialog] = useState<"delete" | "report" | null>(null);

  const showOnMap = () => {
    select(memory.id);
    router.push("/map");
    setTimeout(() => flyTo(memory.location, { zoom: 15.5 }), 60);
  };

  const items: MenuItem[] = [
    { label: "Show on map", onSelect: showOnMap, icon: <MapPin size={17} strokeWidth={1.75} aria-hidden /> },
    {
      label: "Copy link",
      onSelect: () => {
        navigator.clipboard?.writeText(echoUrl(memory.id)).then(() => showToast("Link copied."));
      },
      icon: <Link2 size={17} strokeWidth={1.75} aria-hidden />,
    },
    ...(memory.isLocallyCreated
      ? [
          {
            label: "Edit",
            onSelect: () => router.push(`/leave?edit=${encodeURIComponent(memory.id)}`),
            icon: <PencilLine size={17} strokeWidth={1.75} aria-hidden />,
          },
          { label: "Delete", danger: true, onSelect: () => setDialog("delete"), icon: <Trash2 size={17} strokeWidth={1.75} aria-hidden /> },
        ]
      : [{ label: "Report", danger: true, onSelect: () => setDialog("report"), icon: <Flag size={17} strokeWidth={1.75} aria-hidden /> }]),
  ];

  const dialogs = (
    <AnimatePresence>
      {dialog === "delete" && (
        <Dialog
          key="delete"
          title="Delete this echo?"
          description={`“${memory.title}” will disappear from the map${accountsEnabled ? " for everyone" : ""}, along with its photos. This can't be undone.`}
          onClose={() => setDialog(null)}
        >
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDialog(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                setDialog(null);
                try {
                  await remove(memory.id);
                  showToast("Echo deleted.");
                  opts.afterRemove?.();
                } catch {
                  showToast("That didn't work. Try again in a moment.");
                }
              }}
              className="btn-primary bg-[var(--danger)] text-white hover:bg-[var(--danger)] hover:opacity-90"
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
      {dialog === "report" && (
        <ReportDialog
          key="report"
          id={memory.id}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            opts.afterRemove?.();
          }}
        />
      )}
    </AnimatePresence>
  );

  return { items, dialogs, showOnMap };
}
