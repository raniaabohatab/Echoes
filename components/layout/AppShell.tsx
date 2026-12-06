"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { Navigation } from "./Navigation";
import { MapStage } from "@/components/map/MapStage";
import { Intro } from "./Intro";
import { Toast } from "@/components/ui/Toast";
import { SignInDialog } from "@/components/auth/SignInDialog";
import { useMap } from "@/components/providers/MapProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useAuth } from "@/components/providers/AuthProvider";

/**
 * The persistent frame. The map is created once and kept alive (hidden) so
 * switching to the Map tab is instant; every route renders in <main>.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setMode, mode } = useMap();
  const { introSeen, hydrated } = useAppState();
  const { prompt } = useAuth();
  const onMap = pathname === "/map";

  useEffect(() => {
    setMode(onMap ? "explore" : "hidden");
  }, [onMap, setMode]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-bg">
      <a
        href="#main"
        className="sr-only z-[80] rounded-lg bg-surface px-4 py-2 text-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <MapStage />
      <Navigation />

      <main
        id="main"
        className={`absolute inset-0 desk:left-[var(--rail-w)] ${onMap || mode === "pick" ? "pointer-events-none" : ""}`}
        style={{ bottom: "calc(var(--nav-h) + var(--safe-bottom))" }}
      >
        {children}
      </main>

      <AnimatePresence>{hydrated && !introSeen && pathname === "/" && <Intro key="intro" />}</AnimatePresence>
      <AnimatePresence>{prompt && <SignInDialog key="signin" reason={prompt.reason} />}</AnimatePresence>
      <Toast />
    </div>
  );
}
