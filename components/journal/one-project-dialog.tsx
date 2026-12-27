"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { AreaField, FieldGroup, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import type { Milestone, OneProject, OneProjectInput } from "@/lib/db/schemas";

interface Props {
  onClose: () => void;
  existing?: OneProject;
  onSave: (data: OneProjectInput) => Promise<void>;
}

export function OneProjectDialog({ onClose, existing, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [steps, setSteps] = useState<Milestone[]>(existing?.milestones ?? []);
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? "");
  const [startedAt, setStartedAt] = useState(existing?.startedAt ?? "");

  async function save() {
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        milestones: steps.filter((m) => m.label.trim()),
        targetDate: targetDate || undefined,
        startedAt: startedAt || undefined,
        active: existing?.active ?? true,
      });
      onClose();
    } catch (e) {
      console.error("[OneProject] save error:", e);
      toast.error("That didn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open onClose={onClose} title={existing ? "Edit the one project" : "Set the one project"} hue={HUES.pink}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save" saving={saving} disabled={!title.trim()}>
        <TextField full label="Title" value={title} onChange={setTitle} required />
        <AreaField label="Why it matters, and what done looks like" value={description} onChange={setDescription} />
        <FieldGroup label="Milestones" full>
          {steps.map((m, i) => (
            <div key={m.id} className="vb-field jn-step-edit">
              <input value={m.label} aria-label={`Milestone ${i + 1}`} autoFocus={!m.label} onChange={(e) => setSteps((s) => s.map((x) => (x.id === m.id ? { ...x, label: e.target.value } : x)))} />
              <button type="button" className="vb-round" aria-label={`Remove milestone ${i + 1}`} onClick={() => setSteps((s) => s.filter((x) => x.id !== m.id))}><X size={18} /></button>
            </div>
          ))}
          <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setSteps((s) => [...s, { id: crypto.randomUUID(), label: "", done: false }])}><Plus size={18} /> Add milestone</button>
        </FieldGroup>
        <TextField label="Started" type="date" value={startedAt} onChange={setStartedAt} />
        <TextField label="Target date" type="date" value={targetDate} onChange={setTargetDate} />
      </SheetForm>
    </Sheet>
  );
}
