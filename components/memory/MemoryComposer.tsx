"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, MapPin, ShieldAlert, Lock, Eye, Check, ChevronRight } from "lucide-react";
import type { Emotion, MemoryDraft, MemoryLocation, PhotoRef } from "@/types/memory";
import { EMOTIONS } from "@/data/categories";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useMap } from "@/components/providers/MapProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { LocationPicker } from "@/components/map/LocationPicker";
import { KEYS, readStorage, removeStorage, writeStorage } from "@/lib/storage";
import { EMPTY_DRAFT, LIMITS, isDraft, validateDraft, type DraftErrors } from "@/lib/validate";
import { deleteLocalPhotos } from "@/lib/photos";
import { isFirebaseConfigured } from "@/lib/firebase";
import { previewOffset } from "@/lib/motion";
import { EmotionDot, Orb } from "./bits";
import { PhotoPicker } from "./PhotoPicker";
import { PublishedConfirmation } from "./PublishedConfirmation";

const STORY_PROMPTS = [
  "What do you remember about this place?",
  "What would you want a stranger to know?",
  "What did the air feel like? Who was there?",
];

type Step = "write" | "place" | "published";

export function MemoryComposer() {
  const params = useSearchParams();
  const editId = params.get("edit");
  const router = useRouter();
  const { byId, publish, update, createdStatus } = useMemories();
  const { accountsEnabled, user, requireAccount } = useAuth();
  const { select, flyTo, setArrivingId } = useMap();
  const { hydrated, showToast } = useAppState();

  const editing = editId ? byId(editId) : undefined;
  const canEdit = !!editing?.isLocallyCreated;

  const [draft, setDraft] = useState<MemoryDraft>(EMPTY_DRAFT);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("write");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [promptIdx, setPromptIdx] = useState(0);
  const originalPhotos = useRef<Set<string>>(new Set());

  // Load either the echo being edited or the unfinished draft.
  const loadKey = editId ? `edit:${editId}:${canEdit}` : "new";
  if (hydrated && loadedFor !== loadKey && (!editId || editing || createdStatus !== "loading")) {
    setLoadedFor(loadKey);
    if (editId && editing && canEdit) {
      setDraft({
        title: editing.title,
        story: editing.story,
        emotion: editing.emotion,
        location: editing.location,
        memoryDate: editing.memoryDate ?? "",
        isProximityLocked: editing.isProximityLocked,
        photos: editing.photos ?? [],
        editingId: editing.id,
      });
    } else if (!editId) {
      const stored = readStorage(KEYS.draft, isDraft, EMPTY_DRAFT);
      setDraft({ ...stored, photos: stored.photos ?? [] });
      setSavedAt(stored.updatedAt ?? null);
    }
  }

  useEffect(() => {
    if (editing?.photos) originalPhotos.current = new Set(editing.photos.map((p) => p.src));
  }, [editing]);

  // Autosave new drafts (never overwrite it with an edit of a published echo).
  useEffect(() => {
    if (!hydrated || editId || loadedFor !== "new" || step === "published") return;
    const empty = !draft.title && !draft.story && !draft.emotion && !draft.location && !draft.memoryDate && !draft.photos.length;
    const t = window.setTimeout(() => {
      if (empty) {
        removeStorage(KEYS.draft);
        return;
      }
      const stamp = new Date().toISOString();
      if (writeStorage(KEYS.draft, { ...draft, updatedAt: stamp })) setSavedAt(stamp);
    }, 400);
    return () => window.clearTimeout(t);
  }, [draft, hydrated, editId, loadedFor, step]);

  useEffect(() => {
    if (draft.story) return;
    const t = window.setInterval(() => setPromptIdx((i) => (i + 1) % STORY_PROMPTS.length), 6000);
    return () => window.clearInterval(t);
  }, [draft.story]);

  const set = <K extends keyof MemoryDraft>(key: K, value: MemoryDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key as keyof DraftErrors]) setErrors((e) => ({ ...e, [key]: undefined }));
    setPublishError(false);
  };

  function removedPhoto(p: PhotoRef) {
    // New, unpublished uploads can be cleaned up straight away.
    if (!originalPhotos.current.has(p.src)) deleteLocalPhotos([p]);
  }

  function attemptPublish(e?: React.FormEvent) {
    e?.preventDefault();
    const found = validateDraft(draft);
    setErrors(found);
    const firstKey = (["title", "story", "emotion", "location"] as const).find((k) => found[k]);
    if (firstKey) {
      document.getElementById(`field-${firstKey}`)?.focus();
      return;
    }
    requireAccount(editId ? "Sign in to edit your echo." : "Sign in to share. Your words and photos stay on this device until you do.", () => void doPublish());
  }

  async function doPublish() {
    if (!draft.emotion || !draft.location) return;
    setPublishing(true);
    setPublishError(false);
    const input = { ...draft, emotion: draft.emotion, location: draft.location };
    try {
      if (editId && canEdit) {
        await update(editId, input);
        if (isFirebaseConfigured) await deleteLocalPhotos(draft.photos.filter((p) => !originalPhotos.current.has(p.src)));
        showToast("Your echo has been updated.");
        router.push(`/echo/${encodeURIComponent(editId)}`);
        return;
      }
      const memory = await publish(input);
      // In cloud mode the photos now live in Firestore; drop the local copies.
      if (isFirebaseConfigured) await deleteLocalPhotos(draft.photos);
      removeStorage(KEYS.draft);
      setPublishedId(memory.id);
      setStep("published");
      select(null);
      flyTo(memory.location, { zoom: 15.6, duration: 1000, offset: previewOffset() });
      setArrivingId(memory.id);
    } catch {
      setPublishError(true);
    } finally {
      setPublishing(false);
    }
  }

  function startOver() {
    setDraft(EMPTY_DRAFT);
    removeStorage(KEYS.draft);
    setPublishedId(null);
    setSavedAt(null);
    setStep("write");
  }

  const savedLabel = useMemo(() => {
    if (!savedAt || editId) return null;
    return `Draft saved ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }, [savedAt, editId]);

  if (step === "place") {
    return (
      <LocationPicker
        initial={draft.location}
        onCancel={() => setStep("write")}
        onConfirm={(loc: MemoryLocation) => {
          set("location", loc);
          setStep("write");
          showToast("Location added.");
        }}
      />
    );
  }

  if (step === "published" && publishedId) {
    return <PublishedConfirmation id={publishedId} onWriteAnother={startOver} />;
  }

  if (editId && hydrated && createdStatus !== "loading" && !canEdit) {
    return (
      <div className="grid h-full place-items-center px-6">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-[20px] font-semibold">Only its author can edit this echo.</h1>
          <p className="mt-2 text-[14px] text-muted">
            {accountsEnabled && !user ? "If you wrote it, sign in with the account you used." : "Echoes can be edited from the account or browser that created them."}
          </p>
          <Link href="/leave" className="btn-primary mt-6">
            Write a new echo instead
          </Link>
        </div>
      </div>
    );
  }

  const storyLen = draft.story.trim().length;

  return (
    <div className="h-full overflow-y-auto">
      <form onSubmit={attemptPublish} noValidate aria-labelledby="compose-heading" className="mx-auto max-w-[920px] desk:px-8 desk:py-8">
        {/* Top bar, like a "New post" sheet */}
        <div
          className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg/90 px-2 backdrop-blur-md desk:static desk:mb-4 desk:rounded-t-2xl desk:border desk:bg-surface desk:px-3"
          style={{ paddingTop: "var(--safe-top)", minHeight: "calc(var(--safe-top) + 52px)" }}
        >
          <button
            type="button"
            onClick={() => (editId ? router.push(`/echo/${encodeURIComponent(editId)}`) : router.push("/"))}
            className="icon-btn"
            aria-label={editId ? "Cancel editing" : "Close"}
          >
            <ArrowLeft size={22} strokeWidth={1.9} aria-hidden />
          </button>
          <h1 id="compose-heading" className="flex-1 text-[16px] font-semibold">
            {editId ? "Edit echo" : "New echo"}
          </h1>
          <span className="hidden text-[12.5px] text-muted sm:inline" aria-live="polite">
            {savedLabel && (
              <span className="inline-flex items-center gap-1">
                <Check size={13} strokeWidth={2.2} aria-hidden /> {savedLabel}
              </span>
            )}
          </span>
          <button type="submit" disabled={publishing} className="px-3 text-[15px] font-semibold text-accent-text disabled:opacity-50">
            {publishing ? "Sharing…" : editId ? "Save" : "Share"}
          </button>
        </div>

        <div className="desk:card desk:grid desk:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] desk:gap-0 desk:overflow-hidden desk:rounded-t-none desk:border-t-0">
          {/* Photos */}
          <section aria-label="Photos" className="p-4 desk:border-r desk:border-line desk:p-6">
            <PhotoPicker photos={draft.photos} onChange={(p) => set("photos", p)} onRemove={removedPhoto} />
          </section>

          {/* Words */}
          <section className="space-y-6 px-4 pb-10 desk:p-6">
            <div className="flex items-center gap-3">
              <Orb emotion={draft.emotion ?? undefined} size={34} />
              <div className="leading-tight">
                <p className="text-[14px] font-semibold">Someone</p>
                <p className="text-[12.5px] text-muted">Always anonymous · no name, no profile</p>
              </div>
            </div>

            <div>
              <label htmlFor="field-title" className="label-sm">
                Title
              </label>
              <input
                id="field-title"
                value={draft.title}
                maxLength={LIMITS.titleMax}
                onChange={(e) => set("title", e.target.value)}
                placeholder="What happened here?"
                aria-invalid={!!errors.title}
                aria-describedby="title-hint"
                className="field mt-1.5 text-[17px] font-semibold"
              />
              <Hint id="title-hint" error={errors.title}>
                {draft.title.length}/{LIMITS.titleMax}
              </Hint>
            </div>

            <div>
              <label htmlFor="field-story" className="label-sm">
                The memory
              </label>
              <textarea
                id="field-story"
                value={draft.story}
                maxLength={LIMITS.storyMax}
                onChange={(e) => set("story", e.target.value)}
                placeholder={STORY_PROMPTS[promptIdx]}
                rows={7}
                aria-invalid={!!errors.story}
                aria-describedby="story-hint"
                className="field mt-1.5 resize-y leading-relaxed"
              />
              <Hint id="story-hint" error={errors.story}>
                {storyLen < LIMITS.storyMin ? `${storyLen}/${LIMITS.storyMax} · at least ${LIMITS.storyMin}` : `${storyLen}/${LIMITS.storyMax}`}
              </Hint>
              <p className="mt-2 flex gap-2 text-[12.5px] leading-relaxed text-muted">
                <ShieldAlert size={15} strokeWidth={1.9} className="mt-px shrink-0" aria-hidden />
                Share the memory, not someone else&rsquo;s private information. Leave out names, addresses and faces of people who
                didn&rsquo;t agree to be shared.
              </p>
            </div>

            <fieldset>
              <legend className="label-sm">Feeling</legend>
              <div role="radiogroup" className="mt-2 flex flex-wrap gap-2">
                {EMOTIONS.map((e, i) => {
                  const checked = draft.emotion === e.id;
                  return (
                    <button
                      key={e.id}
                      id={i === 0 ? "field-emotion" : undefined}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => set("emotion", e.id as Emotion)}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[14px] font-medium transition-colors ${
                        checked ? "border-fg bg-fg text-bg" : "border-line-strong hover:bg-surface-2"
                      }`}
                    >
                      <EmotionDot emotion={e.id} size={7} />
                      {e.label}
                    </button>
                  );
                })}
              </div>
              {errors.emotion && (
                <p role="alert" className="mt-1.5 text-[13px] text-danger">
                  {errors.emotion}
                </p>
              )}
            </fieldset>

            <div className="divide-y divide-line rounded-xl border border-line">
              <button
                id="field-location"
                type="button"
                onClick={() => setStep("place")}
                aria-describedby={errors.location ? "location-error" : undefined}
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left hover:bg-surface-2"
              >
                <MapPin size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  {draft.location ? (
                    <>
                      <span className="block truncate text-[15px] font-medium">{draft.location.name}</span>
                      <span className="block text-[12px] text-muted">{draft.location.city} · tap to change</span>
                    </>
                  ) : (
                    <span className="text-[15px]">Add location</span>
                  )}
                </span>
                <ChevronRight size={18} className="text-muted" aria-hidden />
              </button>
              <div className="px-4 py-3">
                <label htmlFor="field-date" className="label-sm">
                  When, roughly <span className="font-normal">(optional)</span>
                </label>
                <input
                  id="field-date"
                  value={draft.memoryDate}
                  maxLength={LIMITS.dateMax}
                  onChange={(e) => set("memoryDate", e.target.value)}
                  placeholder="Summer 2019, a Tuesday in March…"
                  className="mt-1 w-full bg-transparent py-1.5 text-[15px] outline-none placeholder:text-muted"
                />
              </div>
            </div>
            {errors.location && (
              <p id="location-error" role="alert" className="-mt-4 text-[13px] text-danger">
                {errors.location}
              </p>
            )}

            <fieldset>
              <legend className="label-sm">Who can read it</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <ProximityOption
                  checked={!draft.isProximityLocked}
                  onSelect={() => set("isProximityLocked", false)}
                  icon={<Eye size={17} strokeWidth={1.9} aria-hidden />}
                  title="Open to everyone"
                  body="Anyone can read it in the feed and on the map."
                />
                <ProximityOption
                  checked={draft.isProximityLocked}
                  onSelect={() => set("isProximityLocked", true)}
                  icon={<Lock size={17} strokeWidth={1.9} aria-hidden />}
                  title="Discover in person"
                  body="Opens only for someone within 100 m of this place."
                />
              </div>
            </fieldset>

            <AnimatePresence>
              {publishError && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alert" className="rounded-xl bg-surface-2 px-4 py-3 text-[14px] text-danger">
                  Your memory is still here. Try again when you&rsquo;re ready.
                </motion.p>
              )}
            </AnimatePresence>

            <button type="submit" disabled={publishing} className="btn-primary min-h-12 w-full text-[15px]">
              {publishing ? "Sharing…" : editId ? "Save changes" : "Share this echo"}
            </button>
          </section>
        </div>
      </form>
    </div>
  );
}

function Hint({ id, error, children }: { id: string; error?: string; children: React.ReactNode }) {
  return (
    <div id={id} className="mt-1 flex items-start justify-between gap-4 text-[12px]">
      <span role={error ? "alert" : undefined} className="text-danger">
        {error}
      </span>
      <span className="shrink-0 tabular-nums text-muted">{children}</span>
    </div>
  );
}

function ProximityOption({
  checked,
  onSelect,
  icon,
  title,
  body,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
        checked ? "border-fg bg-surface-2" : "border-line-strong hover:bg-surface-2"
      }`}
    >
      <input type="radio" name="proximity" checked={checked} onChange={onSelect} className="mt-1 h-4 w-4 accent-[#b8864a]" />
      <span>
        <span className="flex items-center gap-2 text-[14px] font-semibold">
          {icon}
          {title}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{body}</span>
      </span>
    </label>
  );
}
