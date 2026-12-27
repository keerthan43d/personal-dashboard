"use client";
import { useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import { Flag, History, Target } from "lucide-react";
import { listCamps, type Camp, type Settings } from "@/lib/db/fight-camp-repository";
import { NumField, Pills } from "@/components/kinetic/parts";
import { FieldGroup, Sheet, SheetForm } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import type { Run } from "./bits";

const day = (d: Date) => format(d, "d MMM yyyy");

export function CampFooter({ camp, settings, run, onSaveSettings, onEnd }: {
  camp: Camp; settings: Settings; run: Run; onSaveSettings: (s: Settings) => Promise<boolean>; onEnd: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState<"targets" | "end" | null>(null);
  const [past, setPast] = useState<Camp[] | null>(null);
  const [ending, setEnding] = useState(false);
  const start = parseISO(camp.startDate);
  return (
    <footer className="fc-foot">
      <p>{day(start)} to {day(addDays(start, camp.lengthDays - 1))}{camp.fightDate && `, fight on ${day(parseISO(camp.fightDate))}`}</p>
      <div>
        <button type="button" onClick={() => setOpen("targets")}><Target size={18} aria-hidden /> Food targets</button>
        <button type="button" onClick={() => run(async () => setPast((await listCamps()).filter((c) => c.status === "done")))}><History size={18} aria-hidden /> Past camps</button>
        <button type="button" onClick={() => setOpen("end")}><Flag size={18} aria-hidden /> End camp</button>
      </div>
      {open === "targets" && <TargetsSheet settings={settings} onSave={onSaveSettings} onClose={() => setOpen(null)} />}
      {open === "end" && (
        <Sheet open onClose={() => setOpen(null)} title="End this camp?" hue={HUES.coral}>
          <SheetForm submit="End camp" saving={ending} onCancel={() => setOpen(null)} onSubmit={async () => { setEnding(true); if (!(await onEnd())) setEnding(false); }}>
            <p data-full="true">{camp.name} moves to your past camps. Everything you logged is kept.</p>
          </SheetForm>
        </Sheet>
      )}
      {past && (
        <Sheet open onClose={() => setPast(null)} title="Past camps" hue={HUES.stone}>
          <div className="vb-sheet-form"><div className="vb-sheet-body">
            {past.length ? <ul className="fc-past" data-full="true">{past.map((c) => <li key={c.id}><b>{c.name}</b><span>{day(parseISO(c.startDate))}, {c.lengthDays} days, {c.mode === "cut" ? "cut weight" : "held weight"}</span></li>)}</ul> : <p data-full="true">No finished camps yet.</p>}
          </div><footer><button type="button" className="vb-btn" onClick={() => setPast(null)}>Done</button></footer></div>
        </Sheet>
      )}
    </footer>
  );
}

function TargetsSheet({ settings, onSave, onClose }: { settings: Settings; onSave: (s: Settings) => Promise<boolean>; onClose: () => void }) {
  const [s, setS] = useState(settings);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof Settings) => (v: number) => setS((x) => ({ ...x, [k]: v }));
  return (
    <Sheet open onClose={onClose} title="Food targets for a day" hue={HUES.green}>
      <SheetForm submit="Save targets" saving={saving} onCancel={onClose} onSubmit={async () => { setSaving(true); if (await onSave(s)) onClose(); else setSaving(false); }}>
        <NumField label="Calories" max={20000} value={s.kcalTarget} onChange={set("kcalTarget")} />
        <NumField label="Protein" suffix="g" max={2000} value={s.proteinTarget} onChange={set("proteinTarget")} />
        <NumField label="Carbs" suffix="g" max={2000} value={s.carbsTarget} onChange={set("carbsTarget")} />
        <NumField label="Fat" suffix="g" max={2000} value={s.fatTarget} onChange={set("fatTarget")} />
        <FieldGroup full label="Show weight in"><Pills ink label="Weight unit" value={s.weightUnit} options={[{ value: "kg", label: "Kilograms" }, { value: "lb", label: "Pounds" }]} onChange={(weightUnit) => setS((x) => ({ ...x, weightUnit }))} /></FieldGroup>
      </SheetForm>
    </Sheet>
  );
}
