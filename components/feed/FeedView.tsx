"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Moon, Sun, Map as MapIcon, PlusSquare, Navigation2 } from "lucide-react";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Wordmark } from "@/components/ui/Wordmark";
import { Orb } from "@/components/memory/bits";
import { EmotionStories } from "./EmotionStories";
import { PostCard } from "./PostCard";

type Sort = "latest" | "nearest";

export function FeedView() {
  const { filtered, access, createdStatus } = useMemories();
  const { effectivePosition, requestLocation, hydrated, demoMode } = useAppState();
  const { theme, toggle } = useTheme();
  const { accountsEnabled, user } = useAuth();
  const [sort, setSort] = useState<Sort>("latest");

  const posts = useMemo(() => {
    const list = [...filtered];
    if (sort === "nearest" && effectivePosition) {
      return list.sort((a, b) => (access(a).distance ?? 0) - (access(b).distance ?? 0));
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [filtered, sort, effectivePosition, access]);

  async function chooseNearest() {
    setSort("nearest");
    if (!effectivePosition) {
      const pos = await requestLocation();
      if (!pos) setSort("latest");
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      {/* Mobile top bar */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur-md desk:hidden"
        style={{ paddingTop: "var(--safe-top)", height: "calc(var(--safe-top) + 56px)" }}
      >
        <Wordmark className="text-[26px]" />
        <div className="-mr-2 flex items-center">
          <button type="button" onClick={toggle} className="icon-btn" aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
            {theme === "dark" ? <Sun size={23} strokeWidth={1.75} aria-hidden /> : <Moon size={23} strokeWidth={1.75} aria-hidden />}
          </button>
          <Link href="/leave" className="icon-btn" aria-label="Leave an echo">
            <PlusSquare size={24} strokeWidth={1.75} aria-hidden />
          </Link>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1010px] justify-center gap-16 desk:px-8 desk:pt-6">
        <div className="w-full max-w-[470px]">
          <EmotionStories />

          <div className="flex items-center gap-1 border-b border-line px-4 pb-2 desk:px-0" role="tablist" aria-label="Order">
            {(
              [
                ["latest", "Latest"],
                ["nearest", "Nearest"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={sort === id}
                onClick={() => (id === "nearest" ? chooseNearest() : setSort("latest"))}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors ${
                  sort === id ? "bg-fg text-bg" : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                {id === "nearest" && <Navigation2 size={13} strokeWidth={2.2} aria-hidden />}
                {label}
              </button>
            ))}
          </div>

          {!hydrated || createdStatus === "loading" ? (
            <div className="space-y-6 p-4 desk:px-0" aria-hidden>
              {[0, 1].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-full bg-surface-2" />
                    <div className="h-3 w-32 animate-pulse rounded bg-surface-2" />
                  </div>
                  <div className="aspect-square animate-pulse rounded-lg bg-surface-2" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <p className="text-[20px] font-semibold">It&rsquo;s quiet here, for now.</p>
              <p className="mt-2 text-[15px] text-muted">Every place has a story. Perhaps you&rsquo;ll leave the first one.</p>
              <Link href="/leave" className="btn-primary mt-6">
                Leave an echo
              </Link>
            </div>
          ) : (
            <div className="desk:pt-4">
              {posts.map((m) => (
                <PostCard key={m.id} memory={m} />
              ))}
              <p className="px-6 py-12 text-center text-[14px] text-muted">
                That&rsquo;s every echo{filtered.length !== posts.length ? "" : " for now"}. Go outside — some are waiting in person.
              </p>
            </div>
          )}
        </div>

        {/* Desktop right column */}
        <aside className="sticky top-6 hidden h-fit w-[300px] shrink-0 pt-4 lg:block" aria-label="About this map">
          <div className="flex items-center gap-3">
            <Orb size={44} />
            <div className="leading-tight">
              <p className="text-[14px] font-semibold">{user?.email ?? (accountsEnabled ? "Not signed in" : "Anonymous visitor")}</p>
              <p className="text-[13px] text-muted">Every echo stays anonymous</p>
            </div>
            {accountsEnabled && !user && (
              <Link href="/account" className="ml-auto text-[12.5px] font-semibold text-accent-text">
                Sign in
              </Link>
            )}
          </div>

          <div className="card mt-6 overflow-hidden">
            <div className="p-4">
              <p className="text-[14px] font-semibold">Exploring Stockholm</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                See where every memory was left — and find the ones that only open in person.
              </p>
              <Link href="/map" className="btn-secondary mt-3 w-full">
                <MapIcon size={16} strokeWidth={2} aria-hidden /> Open the map
              </Link>
            </div>
          </div>

          <div className="card mt-3 p-4">
            <p className="text-[14px] font-semibold">Leave a piece of yourself</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">A moment that mattered to you might mean something to someone else.</p>
            <Link href="/leave" className="btn-primary mt-3 w-full">
              Leave an echo
            </Link>
          </div>

          {demoMode && (
            <p className="mt-3 rounded-xl border border-dashed border-line-strong px-4 py-3 text-[12.5px] text-muted">
              Demo mode is on: you can simulate arriving at locked echoes.
            </p>
          )}

          <p className="mt-6 text-[12px] leading-relaxed text-muted">
            <Link href="/about" className="hover:underline">About</Link> · <Link href="/settings" className="hover:underline">Settings</Link> ·{" "}
            Map data © OpenStreetMap contributors
          </p>
        </aside>
      </div>
    </div>
  );
}
