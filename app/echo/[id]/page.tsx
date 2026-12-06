import type { Metadata } from "next";
import { PostDetail } from "@/components/feed/PostDetail";

export const metadata: Metadata = { title: "Echo" };

export default function EchoPage() {
  return <PostDetail />;
}
