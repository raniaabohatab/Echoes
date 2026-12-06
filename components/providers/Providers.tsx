"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider } from "./ThemeProvider";
import { AuthProvider } from "./AuthProvider";
import { AppStateProvider } from "./AppStateProvider";
import { MemoriesProvider } from "./MemoriesProvider";
import { SocialProvider } from "./SocialProvider";
import { MapProvider } from "./MapProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <AppStateProvider>
            <MemoriesProvider>
              <SocialProvider>
                <MapProvider>{children}</MapProvider>
              </SocialProvider>
            </MemoriesProvider>
          </AppStateProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
