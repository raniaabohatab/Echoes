import type { Memory, MemoryDraft, ReportReason, SavedEntry } from "@/types/memory";

export interface PublishInput extends Omit<MemoryDraft, "emotion" | "location"> {
  emotion: NonNullable<MemoryDraft["emotion"]>;
  location: NonNullable<MemoryDraft["location"]>;
}

/**
 * Storage boundary for everything that isn't static demo content.
 * `local` keeps data in this browser; `cloud` uses Firestore.
 */
export interface EchoRepository {
  readonly mode: "local" | "cloud";

  /** User-created echoes (local: this browser's; cloud: everyone's). */
  subscribeCreated(
    uid: string | null,
    onData: (memories: Memory[]) => void,
    onError: (err: Error) => void,
  ): () => void;

  create(input: PublishInput, uid: string | null): Promise<Memory>;
  update(id: string, input: PublishInput, uid: string | null): Promise<void>;
  remove(id: string, uid: string | null): Promise<void>;

  subscribeSaved(uid: string | null, onData: (entries: SavedEntry[]) => void): () => void;
  setSaved(id: string, saved: boolean, uid: string | null): Promise<void>;

  /** Optional server-side report record. Hiding is always local. */
  report(id: string, reason: ReportReason, uid: string | null): Promise<boolean>;
}
