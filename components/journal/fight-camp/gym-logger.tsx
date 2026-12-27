"use client";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Pencil, Plus, X } from "lucide-react";
import { exerciseBest, lastExerciseEntry, type Exercise, type GymEntry, type GymSet, type Session, type SessionInput } from "@/lib/db/fight-camp-repository";
import { ConfirmDelete, Tile, TileHead } from "@/components/kinetic/parts";
import { Sheet, SheetForm } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";

type Props = {
  date: string; campId: string; session: Session | null; allSessions: Session[]; exercises: Exercise[];
  onSave: (s: SessionInput) => Promise<boolean>;
  onCreateExercise: (name: string) => Promise<Exercise | null>;
};
const setText = (s: GymSet) => (s.weight ? `${s.weight} × ${s.reps ?? "?"}` : `${s.reps ?? "?"} reps`);
const toNum = (v: string) => (v === "" ? null : Math.max(0, Number(v)));

export function GymTile({ onDelete, ...props }: Props & { onDelete: () => void }) {
  const { session } = props;
  const [editing, setEditing] = useState(false);
  const sets = session?.gymEntries.reduce((n, e) => n + e.sets.length, 0) ?? 0;
  const records = session?.gymEntries.reduce((n, e) => n + e.sets.filter((s) => s.isPR).length, 0) ?? 0;
  return (
    <Tile hue={HUES.marigold} level={session ? Math.min(1, 0.3 + sets / 24) : 0} label="Gym">
      <TileHead title="Gym">
        {session && <div className="fc-edit"><button type="button" className="vb-round" aria-label="Edit gym session" title="Edit" onClick={() => setEditing(true)}><Pencil size={17} /></button><ConfirmDelete label="Delete gym session" onConfirm={onDelete} /></div>}
      </TileHead>
      {session ? (
        <>
          <p className="fc-main">{session.gymEntries.length} {session.gymEntries.length === 1 ? "lift" : "lifts"}, {sets} {sets === 1 ? "set" : "sets"}</p>
          {records > 0 && <p>{records} personal {records === 1 ? "best" : "bests"}</p>}
          <ul className="fc-lifts">
            {session.gymEntries.map((e, i) => <li key={i}><b>{e.name}</b><span>{e.sets.map((s, n) => <i key={n} data-pr={s.isPR} title={s.isPR ? "Personal best" : undefined}>{setText(s)}{s.isPR && <span className="sr-only"> personal best</span>}</i>)}</span></li>)}
          </ul>
        </>
      ) : (
        <div className="fc-blank"><p>No gym logged for this day.</p><button type="button" className="vb-btn" onClick={() => setEditing(true)}><Plus size={20} aria-hidden /> Log gym</button></div>
      )}
      {editing && <GymSheet {...props} onClose={() => setEditing(false)} />}
    </Tile>
  );
}

function GymSheet({ date, campId, session, allSessions, exercises, onSave, onCreateExercise, onClose }: Props & { onClose: () => void }) {
  const [entries, setEntries] = useState<GymEntry[]>(session?.gymEntries ?? []);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const q = search.trim().toLowerCase();
  const matches = q ? exercises.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 6) : [];
  const exact = exercises.some((e) => e.name.toLowerCase() === q);
  const best = (e: GymEntry) => exerciseBest(allSessions, e.exerciseId, e.name, date);
  const filled = (s: GymSet) => s.weight != null || s.reps != null;

  function addLift(ex: Exercise) {
    setEntries((es) => [...es, { exerciseId: ex.id, name: ex.name, muscle: ex.muscle ?? undefined, sets: [{ weight: null, reps: null }] }]);
    setSearch("");
  }
  async function addNew() {
    const ex = await onCreateExercise(search.trim());
    if (ex) addLift(ex);
  }
  const setSets = (i: number, change: (sets: GymSet[]) => GymSet[]) => setEntries((es) => es.map((e, n) => (n === i ? { ...e, sets: change(e.sets) } : e)));
  const patch = (i: number, s: number, p: Partial<GymSet>) => setSets(i, (sets) => sets.map((x, n) => (n === s ? { ...x, ...p } : x)));

  async function save() {
    setSaving(true);
    // A set is a personal best when it beats everything lifted before this day.
    const gymEntries = entries
      .map((e) => ({ ...e, sets: e.sets.filter(filled).map((s) => ({ ...s, isPR: (s.weight ?? 0) > 0 && (s.weight ?? 0) > best(e) })) }))
      .filter((e) => e.sets.length > 0);
    const ok = await onSave({ campId, date, kind: "gym", focus: null, durationMin: null, effort: null, sparRounds: [], learnings: [], gymEntries, note: null });
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={session ? "Edit gym session" : "Log gym"} hue={HUES.marigold}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save session" saving={saving} disabled={!entries.some((e) => e.sets.some(filled))}>
        <div className="vb-field" data-full="true">
          <label htmlFor="fc-lift">Add a lift</label>
          <input id="fc-lift" autoComplete="off" placeholder="Bench press" value={search} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); if (matches[0]) addLift(matches[0]); else if (q) void addNew(); }} />
          {q && (
            <ul className="fc-results">
              {matches.map((e) => <li key={e.id}><button type="button" onClick={() => addLift(e)}><b>{e.name}</b>{e.muscle && <span>{e.muscle}</span>}</button></li>)}
              {!exact && <li><button type="button" onClick={addNew}><b>Add “{search.trim()}” as a new lift</b><Plus size={18} aria-hidden /></button></li>}
            </ul>
          )}
        </div>
        {entries.map((e, i) => {
          const last = lastExerciseEntry(allSessions, e.exerciseId, e.name, date);
          return (
            <section key={i} className="fc-lift" data-full="true" aria-label={e.name}>
              <header><h3>{e.name}</h3><button type="button" className="vb-round" aria-label={`Remove ${e.name}`} onClick={() => setEntries((es) => es.filter((_, n) => n !== i))}><X size={17} /></button></header>
              {last && <p>{format(parseISO(last.date), "EEE d MMM")}: {last.entry.sets.map(setText).join(", ")}</p>}
              {e.sets.map((s, n) => (
                <div key={n} className="fc-row fc-set">
                  <b>{n + 1}</b>
                  <input type="number" min="0" step="any" inputMode="decimal" aria-label={`${e.name} set ${n + 1} weight`} placeholder="Weight" value={s.weight ?? ""} onChange={(x) => patch(i, n, { weight: toNum(x.target.value) })} />
                  <span aria-hidden>×</span>
                  <input type="number" min="0" step="1" inputMode="numeric" aria-label={`${e.name} set ${n + 1} reps`} placeholder="Reps" value={s.reps ?? ""} onChange={(x) => { const r = toNum(x.target.value); patch(i, n, { reps: r === null ? null : Math.round(r) }); }} />
                  {(s.weight ?? 0) > best(e) && <em>Best yet</em>}
                  <button type="button" className="vb-round" aria-label={`Remove set ${n + 1}`} onClick={() => setSets(i, (sets) => sets.filter((_, k) => k !== n))}><X size={17} /></button>
                </div>
              ))}
              <div className="fc-adds"><button type="button" onClick={() => setSets(i, (sets) => [...sets, { weight: sets.at(-1)?.weight ?? null, reps: null }])}><Plus size={16} aria-hidden /> Set</button></div>
            </section>
          );
        })}
      </SheetForm>
    </Sheet>
  );
}
