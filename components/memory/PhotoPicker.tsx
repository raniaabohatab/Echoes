"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, X, LoaderCircle, ChevronLeft, ChevronRight } from "lucide-react";
import type { PhotoRef } from "@/types/memory";
import { MAX_PHOTOS } from "@/lib/validate";
import { PhotoError, compressPhoto, putLocalPhoto } from "@/lib/photos";
import { usePhoto } from "@/hooks/usePhoto";

function Thumb({
  photo,
  index,
  count,
  onRemove,
  onMove,
}: {
  photo: PhotoRef;
  index: number;
  count: number;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const { url } = usePhoto(photo.src);
  return (
    <li className="group relative aspect-square overflow-hidden rounded-lg bg-surface-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
      {url && <img src={url} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />}
      {index === 0 && (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-[1px] text-[10.5px] font-semibold text-white">Cover</span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove photo ${index + 1}`}
        className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white"
      >
        <X size={15} strokeWidth={2.2} aria-hidden />
      </button>
      {count > 1 && (
        <div className="absolute inset-x-1 bottom-1 flex justify-between">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            aria-label={`Move photo ${index + 1} earlier`}
            className="grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white disabled:opacity-0"
          >
            <ChevronLeft size={15} aria-hidden />
          </button>
          <button
            type="button"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
            aria-label={`Move photo ${index + 1} later`}
            className="grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white disabled:opacity-0"
          >
            <ChevronRight size={15} aria-hidden />
          </button>
        </div>
      )}
    </li>
  );
}

/**
 * Up to 4 photos. Each is resized and re-encoded in the browser (which also
 * strips EXIF/GPS metadata) and kept in IndexedDB until publish.
 */
export function PhotoPicker({
  photos,
  onChange,
  onRemove,
}: {
  photos: PhotoRef[];
  onChange: (next: PhotoRef[]) => void;
  /** Called with a photo the author removed, so drafts can clean up storage. */
  onRemove: (p: PhotoRef) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const id = useId();
  const room = MAX_PHOTOS - photos.length;

  async function add(files: FileList | File[]) {
    setError(null);
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (!list.length) return;
    if (list.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`);
    setBusy(true);
    const added: PhotoRef[] = [];
    for (const file of list.slice(0, room)) {
      try {
        const { dataUrl, w, h } = await compressPhoto(file);
        added.push({ src: await putLocalPhoto(dataUrl), w, h });
      } catch (err) {
        setError(err instanceof PhotoError ? err.message : "One photo couldn't be added. Try a JPEG or PNG.");
      }
    }
    setBusy(false);
    if (added.length) onChange([...photos, ...added]);
  }

  function move(i: number, dir: -1 | 1) {
    const next = [...photos];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  }

  return (
    <div>
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = "";
        }}
      />
      {photos.length === 0 ? (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            add(e.dataTransfer.files);
          }}
          className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed text-center transition-colors desk:aspect-square ${
            dragging ? "border-[var(--accent-text)] bg-surface-2" : "border-line-strong hover:bg-surface-2"
          }`}
        >
          {busy ? (
            <LoaderCircle size={36} strokeWidth={1.5} className="animate-spin text-muted" aria-hidden />
          ) : (
            <ImagePlus size={40} strokeWidth={1.25} className="text-muted" aria-hidden />
          )}
          <span className="text-[16px] font-semibold">{busy ? "Preparing photos…" : "Add photos"}</span>
          <span className="max-w-[260px] text-[13px] text-muted">
            Optional · up to {MAX_PHOTOS}. Drag them here or click to choose. Location data inside photos is removed.
          </span>
        </label>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {photos.map((p, i) => (
            <Thumb
              key={p.src}
              photo={p}
              index={i}
              count={photos.length}
              onRemove={() => {
                onChange(photos.filter((x) => x.src !== p.src));
                onRemove(p);
              }}
              onMove={(dir) => move(i, dir)}
            />
          ))}
          {room > 0 && (
            <li>
              <label
                htmlFor={id}
                className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-line-strong text-muted hover:bg-surface-2"
              >
                {busy ? <LoaderCircle size={24} className="animate-spin" aria-hidden /> : <ImagePlus size={24} strokeWidth={1.5} aria-hidden />}
                <span className="text-[12.5px] font-semibold">{busy ? "Adding…" : "Add more"}</span>
              </label>
            </li>
          )}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
