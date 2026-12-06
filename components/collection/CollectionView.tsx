"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Grid3x3, Bookmark, Lock, Images, Heart, MessageCircle } from "lucide-react";
import type { Memory } from "@/types/memory";
import { EMOTIONS } from "@/data/categories";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useEchoStats } from "@/components/providers/SocialProvider";
import { usePhoto } from "@/hooks/usePhoto";
import { Orb } from "@/components/memory/bits";

type Tab = "mine" | "saved";
type Sort = "recent" | "date" | "category";

function yearOf(m: Memory): number {
  const match = m.memoryDate?.match(/(19|20)\d{2}/);
  return match ? Number(match[0]) : new Date(m.createdAt).getFullYear();
}

function Tile({ memory, locked }: { memory: Memory; locked: boolean }) {
  const photo = memory.photos?.[0];
  const { url } = usePhoto(photo?.src);
  const stats = useEchoStats(memory.id);
  return (
    <li>
      <Link
        href={`/echo/${encodeURIComponent(memory.id)}`}
        className="group relative block aspect-square overflow-hidden bg-surface-2"
        aria-label={locked ? `Locked echo at ${memory.location.name}` : `${memory.title}, ${memory.location.name}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URLs from IndexedDB/Firestore
          url && <img src={url} alt="" loading="lazy" className={`h-full w-full object-cover ${locked ? "scale-110 blur-xl" : ""}`} />
        ) : (
          <div
            className="flex h-full w-full flex-col justify-end p-2.5 sm:p-4"
            style={{ background: `radial-gradient(130% 110% at 30% 20%, var(--emo-${memory.emotion}) -60%, var(--surface-2) 70%)` }}
          >
            <span className="orb mb-auto h-5 w-5 sm:h-7 sm:w-7" style={{ ["--orb" as string]: EMOTIONS.find((e) => e.id === memory.emotion)?.glow }} aria-hidden />
            <p className="line-clamp-3 text-[12px] font-semibold leading-snug sm:text-[15px]">{locked ? memory.location.name : memory.title}</p>
          </div>
        )}
        {(memory.photos?.length ?? 0) > 1 && <Images size={18} className="absolute right-2 top-2 text-white drop-shadow" aria-hidden />}
        {locked && <Lock size={16} className="absolute right-2 top-2 text-fg" aria-hidden />}
        <span className="absolute inset-0 hidden items-center justify-center gap-5 bg-black/40 text-[15px] font-bold text-white group-hover:flex" aria-hidden>
          <span className="flex items-center gap-1.5">
            <Heart size={18} fill="white" stroke="none" /> {stats?.likes ?? 0}
          </span>
          <span className="flex items-center gap-1.5">
            <MessageCircle size={18} fill="white" stroke="none" className="-scale-x-100" /> {stats?.comments ?? 0}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function CollectionView() {
  const { saved, byId, mine, access, createdStatus } = useMemories();
  const { accountsEnabled, user, requireAccount } = useAuth();
  const { hydrated } = useAppState();
  const [tab, setTab] = useState<Tab>("mine");
  const [sort, setSort] = useState<Sort>("recent");

  const savedMemories = useMemo(
    () => saved.map((s) => ({ memory: byId(s.id), stamp: s.savedAt })).filter((x): x is { memory: Memory; stamp: string } => !!x.memory),
    [saved, byId],
  );

  const entries = useMemo(() => {
    const list = tab === "saved" ? savedMemories : mine.map((m) => ({ memory: m, stamp: m.createdAt }));
    const order = EMOTIONS.map((e) => e.id);
    return [...list].sort((a, b) => {
      if (sort === "date") return yearOf(b.memory) - yearOf(a.memory) || b.stamp.localeCompare(a.stamp);
      if (sort === "category") return order.indexOf(a.memory.emotion) - order.indexOf(b.memory.emotion) || b.stamp.localeCompare(a.stamp);
      return b.stamp.localeCompare(a.stamp);
    });
  }, [tab, sort, savedMemories, mine]);

  const needsSignIn = accountsEnabled && !user;
  const loading = !hydrated || (createdStatus === "loading" && !needsSignIn);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[935px] desk:px-8 desk:pt-10" style={{ paddingTop: "calc(var(--safe-top) + 16px)" }}>
        {/* Profile header */}
        <header className="flex items-center gap-5 px-4 desk:gap-16 desk:px-12">
          <Orb size={88} />
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold desk:text-[22px]">Things worth remembering</h1>
            <p className="mt-0.5 truncate text-[13.5px] text-muted">{user?.email ?? "Only you can see this page"}</p>
            <dl className="mt-3 flex gap-6 text-[14px]">
              <div>
                <dt className="sr-only">Echoes left</dt>
                <dd>
                  <span className="font-semibold">{mine.length}</span> {mine.length === 1 ? "echo" : "echoes"}
                </dd>
              </div>
              <div>
                <dt className="sr-only">Saved</dt>
                <dd>
                  <span className="font-semibold">{savedMemories.length}</span> saved
                </dd>
              </div>
            </dl>
          </div>
        </header>

        <div className="mt-6 border-t border-line desk:mt-10">
          <div role="tablist" aria-label="Collection" className="flex justify-center gap-14">
            {(
              [
                ["mine", "My echoes", Grid3x3],
                ["saved", "Saved", Bookmark],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="collection-panel"
                onClick={() => setTab(id)}
                className={`-mt-px flex min-h-12 items-center gap-2 border-t text-[12.5px] font-semibold uppercase tracking-[0.08em] ${
                  tab === id ? "border-fg text-fg" : "border-transparent text-muted"
                }`}
              >
                <Icon size={14} strokeWidth={2.2} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-end gap-1.5 px-3 pb-2 text-[12.5px] text-muted">
            <span>Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="min-h-9 rounded-lg border border-line bg-surface px-2 text-[12.5px] text-fg"
            >
              <option value="recent">{tab === "saved" ? "Recently saved" : "Newest"}</option>
              <option value="date">When it happened</option>
              <option value="category">Feeling</option>
            </select>
          </label>
        </div>

        <section id="collection-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="pb-10">
          {needsSignIn ? (
            <Empty
              title="Your collection lives with your account."
              body="Sign in to see the echoes you've left and saved."
              action={
                <button type="button" onClick={() => requireAccount("Sign in to see your collection.", () => {})} className="btn-primary">
                  Sign in
                </button>
              }
            />
          ) : loading ? (
            <p className="py-16 text-center text-[14px] text-muted" role="status">
              Opening the archive…
            </p>
          ) : entries.length === 0 ? (
            tab === "saved" ? (
              <Empty
                title="Nothing tucked away just yet."
                body="Some stories stay with us. When you find one, keep it here."
                action={
                  <Link href="/" className="btn-primary">
                    Explore the city
                  </Link>
                }
              />
            ) : (
              <Empty
                title="Share your first echo"
                body="A bench, a bridge, a bus stop. Somewhere in this city holds a moment of yours."
                action={
                  <Link href="/leave" className="btn-primary">
                    Leave an echo
                  </Link>
                }
              />
            )
          ) : (
            <ul className="grid grid-cols-3 gap-0.5 desk:gap-1">
              {entries.map(({ memory }) => (
                <Tile key={memory.id} memory={memory} locked={!access(memory).unlocked} />
              ))}
            </ul>
          )}
          {!accountsEnabled && tab === "mine" && entries.length > 0 && (
            <p className="mt-4 px-4 text-[12.5px] text-muted">“My echoes” are the ones written in this browser — a prototype convenience, not a secure account.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action: React.ReactNode }) {
  return (
    <div className="px-6 py-16 text-center">
      <p className="text-[22px] font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-[14px] text-muted">{body}</p>
      <div className="mt-6">{action}</div>
    </div>
  );
}
