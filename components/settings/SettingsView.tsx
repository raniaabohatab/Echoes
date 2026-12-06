"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChevronRight, Monitor, Moon, Sun } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { Dialog } from "@/components/ui/Dialog";
import { useAppState } from "@/components/providers/AppStateProvider";
import { useMemories } from "@/components/providers/MemoriesProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTheme, type ThemePref } from "@/components/providers/ThemeProvider";

export function SettingsView() {
  const { demoMode, setDemoMode, simulatedLocation, setSimulatedLocation, setIntroSeen, showToast } = useAppState();
  const { hidden, unhideAll, resetLocalData } = useMemories();
  const { mode, accountsEnabled, user, signOut } = useAuth();
  const { pref, setPref } = useTheme();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <PageFrame title="Settings">
      <h1 className="hidden text-[24px] font-bold desk:block">Settings</h1>

      <Group title="Appearance">
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2 p-3">
          {(
            [
              ["light", "Light", Sun],
              ["dark", "Dark", Moon],
              ["system", "Automatic", Monitor],
            ] as [ThemePref, string, typeof Sun][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={pref === id}
              onClick={() => setPref(id)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold transition-colors ${
                pref === id ? "border-fg bg-surface-2" : "border-line hover:bg-surface-2"
              }`}
            >
              <Icon size={20} strokeWidth={1.9} aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </Group>

      {accountsEnabled && (
        <Group title="Account">
          <Row title={user ? (user.email ?? "Signed in") : "Not signed in"} body={user ? "Only you can see this." : "Sign in to share, like, comment and save."}>
            {user ? (
              <button type="button" onClick={() => signOut().then(() => showToast("Signed out."))} className="btn-secondary">
                Sign out
              </button>
            ) : (
              <Link href="/account" className="btn-primary">
                Sign in
              </Link>
            )}
          </Row>
        </Group>
      )}

      <Group title="Demo">
        <Row title="Demo mode" body="Simulate standing next to a locked echo so it can be opened from anywhere. Shown on the map as a simulated you.">
          <Switch
            checked={demoMode}
            onChange={(v) => {
              setDemoMode(v);
              showToast(v ? "Demo mode on." : "Demo mode off.");
            }}
            label="Demo mode"
          />
        </Row>
        {demoMode && (
          <Row
            title="Simulated location"
            body={simulatedLocation ? `At ${simulatedLocation.label ?? `${simulatedLocation.latitude.toFixed(4)}, ${simulatedLocation.longitude.toFixed(4)}`}.` : "Not set. Open a locked echo and choose “Simulate arriving”."}
          >
            {simulatedLocation && (
              <button type="button" onClick={() => setSimulatedLocation(null)} className="btn-secondary">
                Clear
              </button>
            )}
          </Row>
        )}
        <Link href="/" onClick={() => setIntroSeen(false)} className="flex min-h-14 items-center justify-between px-4 text-[15px] hover:bg-surface-2">
          Replay the introduction <ChevronRight size={18} className="text-muted" aria-hidden />
        </Link>
      </Group>

      <Group title="Privacy & data">
        <Row
          title="Hidden echoes"
          body={hidden.length ? `${hidden.length} hidden on this device after a report.` : "Echoes you report are hidden on this device."}
        >
          {hidden.length > 0 && (
            <button type="button" onClick={() => { unhideAll(); showToast("They're back."); }} className="btn-secondary">
              Show again
            </button>
          )}
        </Row>
        <Row
          title="Where data lives"
          body={
            mode === "cloud"
              ? "Echoes, photos, likes and comments are stored in Firebase. Drafts and settings stay in this browser."
              : "Local mode: everything is stored only in this browser."
          }
        >
          <span className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-muted">{mode === "cloud" ? "Cloud" : "Local"}</span>
        </Row>
        <Row
          title="Reset local data"
          body={mode === "cloud" ? "Clears drafts, settings and hidden echoes from this browser. Your account and posts stay." : "Erases everything this browser stored. The fictional echoes return."}
        >
          <button type="button" onClick={() => setConfirmReset(true)} className="btn-secondary text-danger">
            Reset
          </button>
        </Row>
        <Link href="/about" className="flex min-h-14 items-center justify-between px-4 text-[15px] hover:bg-surface-2">
          About Echoes <ChevronRight size={18} className="text-muted" aria-hidden />
        </Link>
      </Group>

      <AnimatePresence>
        {confirmReset && (
          <Dialog
            title="Reset local data?"
            description={mode === "cloud" ? "This clears this browser's local data. It can't be undone." : "Everything you wrote, saved and liked in this browser will be erased. It can't be undone."}
            onClose={() => setConfirmReset(false)}
          >
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="button" onClick={resetLocalData} className="btn-primary bg-[var(--danger)] text-white hover:bg-[var(--danger)] hover:opacity-90">
                Reset
              </button>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </PageFrame>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 first-of-type:mt-0 desk:first-of-type:mt-6" aria-label={title}>
      <h2 className="mb-2 px-1 text-[13px] font-semibold text-muted">{title}</h2>
      <div className="card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

function Row({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[15px] font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{body}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-[52px] items-center rounded-full transition-colors duration-200 ${checked ? "bg-amber" : "bg-surface-3"}`}
    >
      <span
        aria-hidden
        className={`absolute h-6 w-6 rounded-full bg-white shadow transition-all duration-200 ${checked ? "left-[24px]" : "left-[4px]"}`}
      />
    </button>
  );
}
