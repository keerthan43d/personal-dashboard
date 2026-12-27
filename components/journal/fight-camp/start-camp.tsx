"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { CampMode, startCamp } from "@/lib/db/fight-camp-repository";
import { NumField, Pills, Tile } from "@/components/kinetic/parts";
import { FieldGroup, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { HeavyBag } from "./heavy-bag";

type CampInput = Parameters<typeof startCamp>[0];

export function StartCamp({ today, onStart }: { today: string; onStart: (input: CampInput) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  return (
    <Tile hue={HUES.coral} level={0.42} wide label="Start a fight camp">
      <div className="fc-start">
        <div>
          <h3>Start a fight camp</h3>
          <p>Choose how long it runs and whether you&apos;re cutting weight. Every session, meal and weigh-in then counts, and each week you get a new bag to knock out.</p>
          <button type="button" className="vb-btn" onClick={() => setOpen(true)}><Plus size={20} aria-hidden /> Start a camp</button>
        </div>
        <HeavyBag />
      </div>
      {open && <StartSheet today={today} onStart={onStart} onClose={() => setOpen(false)} />}
    </Tile>
  );
}

function StartSheet({ today, onStart, onClose }: { today: string; onStart: (input: CampInput) => Promise<boolean>; onClose: () => void }) {
  const [name, setName] = useState("Cut Campaign");
  const [length, setLength] = useState(30);
  const [mode, setMode] = useState<CampMode>("cut");
  const [startDate, setStartDate] = useState(today);
  const [fightDate, setFightDate] = useState("");
  const [now, setNow] = useState(0);
  const [target, setTarget] = useState(0);
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const ok = await onStart({
      name: name.trim(), startDate, lengthDays: Math.round(length), mode,
      fightDate: fightDate || null, weightStart: now || null, weightTarget: target || null,
    });
    // Once it has started, this whole screen is replaced.
    if (!ok) setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="New fight camp" hue={HUES.coral}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Start camp" saving={saving} disabled={!name.trim() || Math.round(length) < 1 || !startDate}>
        <TextField full label="Name" value={name} onChange={setName} />
        <FieldGroup full label="Goal">
          <Pills ink label="Goal" value={mode} onChange={setMode} options={[{ value: "cut", label: "Cut weight" }, { value: "maintain", label: "Hold weight" }]} />
        </FieldGroup>
        <NumField label="Length" suffix="days" max={365} value={length} onChange={setLength} />
        <TextField label="First day" type="date" value={startDate} onChange={setStartDate} />
        <NumField label="Weight now, if you know it" max={500} value={now} onChange={setNow} />
        <NumField label="Target weight, optional" max={500} value={target} onChange={setTarget} />
        <TextField full label="Fight date, optional" type="date" value={fightDate} onChange={setFightDate} />
      </SheetForm>
    </Sheet>
  );
}
