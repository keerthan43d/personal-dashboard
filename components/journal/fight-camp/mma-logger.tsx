"use client";
import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import type { Learning, LearningType, Session, SessionInput, SparResult, SparRound } from "@/lib/db/fight-camp-repository";
import { ConfirmDelete, NumField, Pills, Tile, TileHead } from "@/components/kinetic/parts";
import { AreaField, FieldGroup, Sheet, SheetForm } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { Scale } from "./bits";

const FOCUS = ["Striking", "Wrestling", "BJJ", "Sparring", "Conditioning"].map((f) => ({ value: f, label: f }));
const RESULTS: { value: SparResult; label: string }[] = [{ value: "win", label: "Won" }, { value: "even", label: "Even" }, { value: "loss", label: "Lost" }];
const LESSONS: { value: LearningType; label: string }[] = [{ value: "mistake", label: "Mistake" }, { value: "fix", label: "Fix" }, { value: "technique", label: "Technique" }];
const nameOf = <T extends string>(list: { value: T; label: string }[], v: T) => list.find((x) => x.value === v)?.label ?? v;

export function MmaTile({ date, campId, session, onSave, onDelete }: {
  date: string; campId: string; session: Session | null;
  onSave: (s: SessionInput) => Promise<boolean>; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const rounds = session?.sparRounds ?? [];
  const tally = RESULTS.map((r) => ({ ...r, n: rounds.filter((x) => x.result === r.value).length })).filter((r) => r.n);
  return (
    <Tile hue={HUES.pink} level={session ? Math.max(0.3, (session.effort ?? 6) / 10) : 0} label="MMA">
      <TileHead title="MMA">
        {session && <div className="fc-edit"><button type="button" className="vb-round" aria-label="Edit MMA session" title="Edit" onClick={() => setEditing(true)}><Pencil size={17} /></button><ConfirmDelete label="Delete MMA session" onConfirm={onDelete} /></div>}
      </TileHead>
      {session ? (
        <>
          <p className="fc-main">{session.focus || "Session"}</p>
          <p>{[session.durationMin && `${session.durationMin} minutes`, session.effort && `effort ${session.effort} of 10`].filter(Boolean).join(", ")}</p>
          {rounds.length > 0 && (
            <>
              <ul className="fc-rounds">{rounds.map((r, i) => <li key={i} data-result={r.result} title={[r.partner, r.length && `${r.length} min`, r.note].filter(Boolean).join(", ")}><b>{r.round}</b>{nameOf(RESULTS, r.result)}{r.partner && <small>{r.partner}</small>}</li>)}</ul>
              <p>{rounds.length} {rounds.length === 1 ? "round" : "rounds"}: {tally.map((t) => `${t.n} ${t.label.toLowerCase()}`).join(", ")}</p>
            </>
          )}
          {session.learnings.length > 0 && <ul className="fc-list">{session.learnings.map((l, i) => <li key={i}><b>{nameOf(LESSONS, l.type)}</b><span>{l.text}</span></li>)}</ul>}
          {session.note && <p className="fc-note">{session.note}</p>}
        </>
      ) : (
        <div className="fc-blank"><p>No MMA logged for this day.</p><button type="button" className="vb-btn" onClick={() => setEditing(true)}><Plus size={20} aria-hidden /> Log MMA</button></div>
      )}
      {editing && <MmaSheet date={date} campId={campId} session={session} onSave={onSave} onClose={() => setEditing(false)} />}
    </Tile>
  );
}

function MmaSheet({ date, campId, session, onSave, onClose }: { date: string; campId: string; session: Session | null; onSave: (s: SessionInput) => Promise<boolean>; onClose: () => void }) {
  const [focus, setFocus] = useState(session?.focus ?? "");
  const [minutes, setMinutes] = useState(session?.durationMin ?? 0);
  const [effort, setEffort] = useState<number | null>(session?.effort ?? null);
  const [rounds, setRounds] = useState<SparRound[]>(session?.sparRounds ?? []);
  const [lessons, setLessons] = useState<Learning[]>(session?.learnings ?? []);
  const [note, setNote] = useState(session?.note ?? "");
  const [saving, setSaving] = useState(false);
  const setRound = (i: number, patch: Partial<SparRound>) => setRounds((rs) => rs.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  const setLesson = (i: number, patch: Partial<Learning>) => setLessons((ls) => ls.map((l, n) => (n === i ? { ...l, ...patch } : l)));

  async function save() {
    setSaving(true);
    const ok = await onSave({
      campId, date, kind: "mma", focus: focus || null, durationMin: Math.round(minutes) || null, effort,
      sparRounds: rounds, learnings: lessons.filter((l) => l.text.trim()), gymEntries: [], note: note.trim() || null,
    });
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={session ? "Edit MMA session" : "Log MMA"} hue={HUES.pink} wide>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save session" saving={saving}>
        <FieldGroup full label="Focus"><Pills ink label="Focus" value={focus} options={FOCUS} onChange={(f) => setFocus(f === focus ? "" : f)} /></FieldGroup>
        <NumField label="Time" suffix="minutes" max={600} value={minutes} onChange={setMinutes} />
        <div data-full="true"><Scale label="Effort" max={10} value={effort} onChange={setEffort} /></div>
        <FieldGroup full label="Sparring rounds, tap to add one">
          <div className="fc-adds">{RESULTS.map((r) => <button key={r.value} type="button" onClick={() => setRounds((rs) => [...rs, { round: rs.length + 1, result: r.value }])}><Plus size={16} aria-hidden /> {r.label}</button>)}</div>
          {rounds.map((r, i) => (
            <div key={i} className="fc-row">
              <b>{r.round}</b>
              <select aria-label={`Round ${r.round} result`} value={r.result} onChange={(e) => setRound(i, { result: e.target.value as SparResult })}>{RESULTS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
              <input aria-label={`Round ${r.round} partner`} placeholder="Partner" value={r.partner ?? ""} onChange={(e) => setRound(i, { partner: e.target.value })} />
              <button type="button" className="vb-round" aria-label={`Remove round ${r.round}`} onClick={() => setRounds((rs) => rs.filter((_, n) => n !== i).map((x, n) => ({ ...x, round: n + 1 })))}><X size={17} /></button>
            </div>
          ))}
        </FieldGroup>
        <FieldGroup full label="What you learned, tap to add">
          <div className="fc-adds">{LESSONS.map((l) => <button key={l.value} type="button" onClick={() => setLessons((ls) => [...ls, { text: "", type: l.value, tags: [] }])}><Plus size={16} aria-hidden /> {l.label}</button>)}</div>
          {lessons.map((l, i) => (
            <div key={i} className="fc-row">
              <select aria-label={`Lesson ${i + 1} type`} value={l.type} onChange={(e) => setLesson(i, { type: e.target.value as LearningType })}>{LESSONS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
              <input aria-label={`Lesson ${i + 1}`} placeholder="Dropped my left hand" value={l.text} onChange={(e) => setLesson(i, { text: e.target.value })} />
              <button type="button" className="vb-round" aria-label={`Remove lesson ${i + 1}`} onClick={() => setLessons((ls) => ls.filter((_, n) => n !== i))}><X size={17} /></button>
            </div>
          ))}
        </FieldGroup>
        <AreaField label="Note" value={note} onChange={setNote} />
      </SheetForm>
    </Sheet>
  );
}
