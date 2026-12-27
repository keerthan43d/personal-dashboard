import { HUES, type Hue } from "@/components/kinetic/hues";
import type { ShipLog } from "@/lib/db/schemas";

export const SHIP_TYPES: Record<ShipLog["type"], { label: string; hue: Hue }> = {
  feature: { label: "Feature", hue: HUES.green },
  page: { label: "Page", hue: HUES.sky },
  pitch: { label: "Pitch", hue: HUES.marigold },
  video: { label: "Video", hue: HUES.coral },
  design: { label: "Design", hue: HUES.violet },
  other: { label: "Other", hue: HUES.stone },
};
