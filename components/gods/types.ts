import { HUES, type Hue } from "@/components/kinetic/hues";

export type God = { id: string; name: string; title: string; tagline: string | null; avatarUrl: string | null; systemInstructions: string; createdAt: string; sourceCount?: number };
export type GodSource = { id: string; godId: string; kind: "paste" | "file" | "web"; title: string; createdAt: string };

const LOOKS = [HUES.marigold, HUES.violet, HUES.coral, HUES.green, HUES.pink, HUES.sky];
/** Each persona keeps the same colour everywhere. */
export const godHue = (id: string): Hue => LOOKS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % LOOKS.length];

/** A motto in one pair of quote marks, even if it was typed with its own. */
export const motto = (text: string) => `“${text.trim().replace(/^["“”]+|["“”]+$/g, "")}”`;
