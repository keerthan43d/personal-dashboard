"use client";
import { HUES } from "@/components/kinetic/hues";
import { Tile, TileHead } from "@/components/kinetic/parts";

interface Props { value: string; onChange: (v: string) => void }

export function TomorrowFocus({ value, onChange }: Props) {
  return (
    <Tile hue={HUES.pink} level={value.trim() ? 1.08 : 0} label="Tomorrow's focus">
      <TileHead title="Tomorrow's focus" />
      <label className="vb-field jn-page">
        <span className="sr-only">Tomorrow&apos;s focus</span>
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="The one thing for tomorrow" />
      </label>
    </Tile>
  );
}
