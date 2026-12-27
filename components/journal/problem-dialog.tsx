"use client";
import { useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { TagField } from "@/components/kinetic/layout";
import { AreaField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import type { ProblemLog, ProblemLogInput } from "@/lib/db/schemas";

const FIELDS = [
  ["whatTheProblemWas", "What was the problem?"], ["context", "Where it happened: client, tool, project"],
  ["whatDidntWork", "What didn't work"], ["whatSolvedIt", "What solved it"], ["whyItWorked", "Why it worked"],
] as const;

export function ProblemDialog({ open, onClose, entryDate, existing, onSave, suggestions }: {
  open: boolean; onClose: () => void; entryDate: string; existing?: ProblemLog; onSave: (data: ProblemLogInput) => Promise<void>;
  onDelete?: () => void; suggestions?: string[];
}) {
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState(existing?.tags ?? []);
  const [form, setForm] = useState({
    title: existing?.title ?? "", whatTheProblemWas: existing?.whatTheProblemWas ?? "", context: existing?.context ?? "",
    whatDidntWork: existing?.whatDidntWork ?? "", whatSolvedIt: existing?.whatSolvedIt ?? "", whyItWorked: existing?.whyItWorked ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const rest = Object.fromEntries(FIELDS.map(([k]) => [k, form[k].trim() || undefined]));
    if (await attempt(() => onSave({ entryDate, title: form.title.trim(), tags, ...rest }))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open={open} onClose={onClose} title={existing ? "Edit problem" : "Log a problem"} hue={form.whatSolvedIt.trim() ? HUES.green : HUES.coral}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save problem" saving={saving} disabled={!form.title.trim()}>
        <TextField full label="Problem, in one line" value={form.title} onChange={set("title")} />
        {FIELDS.map(([k, label]) => <AreaField key={k} label={label} value={form[k]} onChange={set(k)} />)}
        <TagField tags={tags} onChange={setTags} suggestions={suggestions} clean={(t) => t.trim().toLowerCase().replace(/\s+/g, "-")} />
      </SheetForm>
    </Sheet>
  );
}
