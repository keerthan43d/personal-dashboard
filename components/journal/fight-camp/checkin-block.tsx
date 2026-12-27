"use client";
import { useState } from "react";
import type { Checkin } from "@/lib/db/fight-camp-repository";
import { NumField, Tile, TileHead } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, PARTY } from "@/components/kinetic/hues";
import { Scale } from "./bits";

/** Mount once per day, after that day's check-in has loaded. */
export function CheckinTile({ date, checkin, prevWeight, unit, busy, onSave }: {
  date: string; checkin: Checkin | null; prevWeight: number | null; unit: string; busy: boolean; onSave: (c: Checkin) => Promise<boolean>;
}) {
  const [weight, setWeight] = useState(Number(checkin?.weight ?? 0));
  const [sleep, setSleep] = useState(Number(checkin?.sleepHours ?? 0));
  const [soreness, setSoreness] = useState(checkin?.soreness ?? null);
  const [energy, setEnergy] = useState(checkin?.energy ?? null);
  const dirty = weight !== Number(checkin?.weight ?? 0) || sleep !== Number(checkin?.sleepHours ?? 0) || soreness !== (checkin?.soreness ?? null) || energy !== (checkin?.energy ?? null);
  const change = weight && prevWeight != null ? Math.round((weight - prevWeight) * 10) / 10 : null;
  const filled = [weight, sleep, soreness, energy].filter(Boolean).length;

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !dirty) return;
    const el = e.currentTarget;
    if (await onSave({ date, weight: weight || null, sleepHours: sleep || null, soreness, energy })) burstFrom(el, PARTY, 22, 1.1);
  }
  return (
    <Tile hue={HUES.sky} level={filled / 4} label="Check-in">
      <TileHead title="Check-in">{change !== null && <p>{change === 0 ? "Same weight as last time" : `${Math.abs(change)} ${unit} ${change < 0 ? "down" : "up"} since last time`}</p>}</TileHead>
      <form className="fc-check" onSubmit={save}>
        <div className="vb-pair">
          <NumField label="Weight" suffix={unit} max={700} value={weight} onChange={setWeight} />
          <NumField label="Sleep" suffix="hours" max={24} value={sleep} onChange={setSleep} />
        </div>
        <div className="vb-pair">
          <Scale label="Soreness" max={5} value={soreness} onChange={setSoreness} />
          <Scale label="Energy" max={5} value={energy} onChange={setEnergy} />
        </div>
        <button type="submit" className="vb-btn" disabled={busy || !dirty}>{checkin && !dirty ? "Saved" : "Save check-in"}</button>
      </form>
    </Tile>
  );
}
