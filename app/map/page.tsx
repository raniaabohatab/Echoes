import type { Metadata } from "next";
import { ExploreView } from "@/components/explore/ExploreView";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return <ExploreView />;
}
