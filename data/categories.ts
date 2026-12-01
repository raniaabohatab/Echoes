import type { Emotion } from "@/types/memory";

export interface EmotionMeta {
  id: Emotion;
  label: string;
  /** Luminous colour used for map markers on the dark map. */
  glow: string;
  /** Darker ink used for text on ivory surfaces (meets 4.5:1 on aged ivory). */
  ink: string;
  /** Used by screen readers alongside the label. */
  description: string;
}

export const EMOTIONS: EmotionMeta[] = [
  { id: "love", label: "Love", glow: "#D9A096", ink: "#83504A", description: "Memories of love and closeness" },
  { id: "nostalgia", label: "Nostalgia", glow: "#D5AE78", ink: "#7A5726", description: "Memories that ache a little to look back on" },
  { id: "joy", label: "Joy", glow: "#EBD27F", ink: "#6E5B12", description: "Memories of plain, bright happiness" },
  { id: "grief", label: "Grief", glow: "#ADA5BE", ink: "#5A526D", description: "Memories of loss and missing someone" },
  { id: "hope", label: "Hope", glow: "#A3BC9C", ink: "#465F43", description: "Memories of beginnings and things to come" },
  { id: "solitude", label: "Solitude", glow: "#93A9BA", ink: "#3F5866", description: "Memories of being alone, gently or not" },
  { id: "wonder", label: "Wonder", glow: "#F1E8D4", ink: "#5E5546", description: "Memories of awe and first times" },
];

export const EMOTION_MAP: Record<Emotion, EmotionMeta> = Object.fromEntries(
  EMOTIONS.map((e) => [e.id, e]),
) as Record<Emotion, EmotionMeta>;

export const EMOTION_IDS = EMOTIONS.map((e) => e.id);

export function isEmotion(value: unknown): value is Emotion {
  return typeof value === "string" && (EMOTION_IDS as string[]).includes(value);
}
