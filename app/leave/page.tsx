import { Suspense } from "react";
import type { Metadata } from "next";
import { MemoryComposer } from "@/components/memory/MemoryComposer";

export const metadata: Metadata = { title: "Leave an echo" };

export default function LeavePage() {
  return (
    <Suspense>
      <MemoryComposer />
    </Suspense>
  );
}
