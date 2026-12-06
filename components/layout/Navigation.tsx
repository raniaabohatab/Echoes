"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, PlusSquare, Bookmark, Settings, Info, Moon, Sun, LogIn, CircleUserRound } from "lucide-react";
import { Wordmark } from "@/components/ui/Wordmark";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTheme } from "@/components/providers/ThemeProvider";

const PRIMARY = [
  { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" || p.startsWith("/echo/") },
  { href: "/map", label: "Map", icon: Map, match: (p: string) => p.startsWith("/map") },
  { href: "/leave", label: "Create", icon: PlusSquare, match: (p: string) => p.startsWith("/leave") },
  { href: "/collection", label: "Collection", icon: Bookmark, match: (p: string) => p.startsWith("/collection") },
];

export function Navigation() {
  const pathname = usePathname();
  const { accountsEnabled, user } = useAuth();
  const { theme, toggle } = useTheme();
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  const secondary = [
    ...(accountsEnabled
      ? [{ href: "/account", label: user ? "Account" : "Sign in", icon: user ? CircleUserRound : LogIn }]
      : []),
    { href: "/about", label: "About", icon: Info },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const item = (active: boolean) =>
    `group flex min-h-12 items-center gap-4 rounded-xl px-3 transition-colors duration-150 hover:bg-surface-2 ${
      active ? "font-bold text-fg" : "text-fg"
    }`;

  return (
    <>
      {/* Desktop: sidebar (icons only below 1280px, labels above). */}
      <nav
        aria-label="Primary"
        className="absolute inset-y-0 left-0 z-30 hidden w-[var(--rail-w)] flex-col border-r border-line bg-bg px-3 pb-5 pt-7 desk:flex"
      >
        <Link href="/" aria-label="echoes. — home" className="mb-8 flex h-10 items-center px-3">
          <Wordmark className="hidden text-[26px] xl:inline" />
          <span className="orb inline-block h-7 w-7 xl:hidden" style={{ ["--orb" as string]: "#D5AE78" }} aria-hidden />
        </Link>
        <ul className="flex flex-col gap-1">
          {PRIMARY.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={item(active)} title={label}>
                  <Icon size={24} strokeWidth={active ? 2.4 : 1.75} className="shrink-0 transition-transform group-hover:scale-105" aria-hidden />
                  <span className="hidden text-[15px] xl:inline">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ul className="mt-auto flex flex-col gap-1">
          {secondary.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={item(active)} title={label}>
                  <Icon size={22} strokeWidth={active ? 2.3 : 1.75} className="shrink-0" aria-hidden />
                  <span className="hidden text-[15px] xl:inline">{label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={toggle} className={`${item(false)} w-full`} title="Switch appearance">
              <ThemeIcon size={22} strokeWidth={1.75} className="shrink-0" aria-hidden />
              <span className="hidden text-[15px] xl:inline">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
              <span className="sr-only xl:hidden">{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile: bottom tab bar. */}
      <nav
        aria-label="Primary"
        className="absolute inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur-md desk:hidden"
        style={{ paddingBottom: "var(--safe-bottom)" }}
      >
        <ul className="mx-auto flex h-[var(--nav-h)] max-w-lg items-stretch justify-around">
          {[...PRIMARY, { href: "/settings", label: "Settings", icon: Settings, match: (p: string) => ["/settings", "/about", "/account"].includes(p) }].map(
            ({ href, label, icon: Icon, match }) => {
              const active = match(pathname);
              return (
                <li key={href} className="flex-1">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    aria-label={label}
                    className="flex h-full items-center justify-center text-fg"
                  >
                    <Icon size={25} strokeWidth={active ? 2.4 : 1.75} aria-hidden />
                  </Link>
                </li>
              );
            },
          )}
        </ul>
      </nav>
    </>
  );
}
