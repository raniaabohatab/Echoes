"use client";

import Link from "next/link";
import { PageFrame } from "@/components/layout/PageFrame";
import { Wordmark } from "@/components/ui/Wordmark";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAppState } from "@/components/providers/AppStateProvider";

export function AboutView() {
  const { accountsEnabled } = useAuth();
  const { setIntroSeen } = useAppState();

  const faq: [string, string][] = [
    ["Anonymous by design", "Echoes never show a name or profile. Every post, like and comment is from “Someone”."],
    [
      "Where your words and photos live",
      accountsEnabled
        ? "Published echoes, photos, likes and comments are stored in a Firebase database so everyone can find them. Your account only records which echoes you wrote, liked and saved; your email is never shown. Drafts stay in this browser."
        : "This copy runs in local mode: everything you write, save, like or hide is stored only in this browser.",
    ],
    [
      "Photos",
      "Photos are resized in your browser before upload. That also strips hidden metadata such as the GPS location your phone camera embeds. Please don't share photos of people who haven't agreed to it.",
    ],
    [
      "Your location",
      "Echoes only asks for your location when you tap a location button. It's used on your device to show you on the map and measure distances. It's never stored, sent anywhere or shown to anyone.",
    ],
    [
      "Discover in person",
      "Some echoes open only within 100 metres of where they were left. In this prototype that's an experience, not a lock — the check happens in your browser. Demo mode lets you simulate arriving anywhere.",
    ],
    [
      "The stories you'll find",
      "Echoes marked “Fictional” were written for this prototype. They're set in real public places in Stockholm but don't belong to real people.",
    ],
    ["Reporting", "Reporting hides an echo on your device. There's no moderation team behind this prototype yet."],
    ["The map", "Cartography styled for Echoes from OpenStreetMap data via OpenFreeMap and OpenMapTiles. Place search by Photon."],
  ];

  return (
    <PageFrame title="About">
      <Wordmark className="text-[34px]" />
      <h1 className="mt-8 text-[30px] font-bold leading-[1.1] tracking-[-0.02em] desk:text-[40px]">Cities remember things we forget.</h1>
      <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-muted">
        <p>Every street has witnessed a thousand small beginnings and endings. Every bench, bridge, station, and café has been part of someone&rsquo;s story.</p>
        <p>Echoes is a collection of those invisible histories.</p>
        <p className="font-medium text-fg">
          It is a reminder that we are never the first person to stand somewhere, feel something, or wonder what comes next.
        </p>
      </div>

      <h2 className="mt-12 text-[13px] font-semibold text-muted">How this prototype works</h2>
      <dl className="card mt-2 divide-y divide-line">
        {faq.map(([q, a]) => (
          <div key={q} className="px-4 py-3.5">
            <dt className="text-[15px] font-semibold">{q}</dt>
            <dd className="mt-1 text-[14px] leading-relaxed text-muted">{a}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="btn-primary">
          Start exploring
        </Link>
        <Link href="/" onClick={() => setIntroSeen(false)} className="btn-secondary">
          Replay the introduction
        </Link>
      </div>
    </PageFrame>
  );
}
