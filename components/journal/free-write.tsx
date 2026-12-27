"use client";
import { HUES } from "@/components/kinetic/hues";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";

interface Props { value: string; onChange: (v: string) => void }

/** The tile fills as the page does; 250 words is roughly one handwritten side. */
export function FreeWrite({ value, onChange }: Props) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <Tile hue={HUES.marigold} level={words / 250} label="Free write" className="jn-write">
      <TileHead title="Free write"><p><Rolling text={String(words)} /> {words === 1 ? "word" : "words"}</p></TileHead>
      <label className="vb-field jn-page">
        <span className="sr-only">Free write</span>
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="Write anything. This is yours." />
      </label>
    </Tile>
  );
}
