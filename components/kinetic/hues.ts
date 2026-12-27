/** Tile colours: `color` is the liquid, `pale` the empty vessel. Dark ink text sits on both. */
export type Hue = { color: string; pale: string };
export const HUES = {
  marigold: { color: "#FFB21A", pale: "#FFE9BD" },
  green: { color: "#1FC59A", pale: "#C4F0E3" },
  coral: { color: "#FF6B4F", pale: "#FFD3CA" },
  violet: { color: "#9A7BFF", pale: "#DED4FF" },
  sky: { color: "#7FE0F5", pale: "#DDF7FC" },
  pink: { color: "#FF7DBE", pale: "#FFD7EA" },
  stone: { color: "#C9C4D6", pale: "#E9E6F0" },
} satisfies Record<string, Hue>;
export const INK = "#16121F";
export const PARTY = [HUES.marigold.color, HUES.green.color, HUES.coral.color, HUES.violet.color, HUES.sky.color, HUES.pink.color, "#ffffff"];
