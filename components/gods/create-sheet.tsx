"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, messageOf } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { AreaField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { AddSource, SourceList } from "./sources";
import { godHue, type God, type GodSource } from "./types";

/** Who they are first, then what they have read. Mount only while open. */
export function CreateSheet({ onChanged, onClose }: { onChanged: (g: God) => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: "", title: "", tagline: "", avatarUrl: "", systemInstructions: "" });
  const [saving, setSaving] = useState(false);
  const [god, setGod] = useState<God | null>(null);
  const [sources, setSources] = useState<GodSource[]>([]);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function create() {
    setSaving(true);
    try {
      const d = await api<{ god: God }>("/api/gods", form);
      setGod(d.god);
      onChanged(d.god);
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setSaving(false);
    }
  }
  function update(next: GodSource[]) {
    setSources(next);
    if (god) onChanged({ ...god, sourceCount: next.length });
  }

  if (god) {
    return (
      <Sheet open wide onClose={onClose} title={`What has ${god.name} written?`} hue={godHue(god.id)}>
        <div className="vb-sheet-body">
          <p data-full="true">Add books, essays or speeches. {god.name} answers from these.</p>
          <AddSource godId={god.id} godName={god.name} onAdded={(s) => update([...sources, s])} />
          <SourceList godId={god.id} sources={sources} onRemoved={(id) => update(sources.filter((s) => s.id !== id))} />
        </div>
        <footer><button type="button" className="vb-btn" onClick={onClose}>{sources.length ? "Done" : "Do this later"}</button></footer>
      </Sheet>
    );
  }
  return (
    <Sheet open onClose={onClose} title="Summon a legend" hue={HUES.marigold}>
      <SheetForm onSubmit={create} onCancel={onClose} submit="Next: their work" saving={saving} disabled={!form.name.trim()}>
        <TextField label="Name" value={form.name} onChange={set("name")} placeholder="David Ogilvy" />
        <TextField label="Known as" value={form.title} onChange={set("title")} placeholder="Father of Advertising" />
        <TextField full label="Motto" value={form.tagline} onChange={set("tagline")} />
        <TextField full type="url" label="Picture link" value={form.avatarUrl} onChange={set("avatarUrl")} placeholder="https://" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {form.avatarUrl && <img key={form.avatarUrl} className="go-preview" src={form.avatarUrl} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
        <AreaField label="How do they think and talk?" value={form.systemInstructions} onChange={set("systemInstructions")} placeholder="You believe research comes first. You speak plainly, hold strong opinions and don't hedge." style={{ minHeight: 120 }} />
      </SheetForm>
    </Sheet>
  );
}
