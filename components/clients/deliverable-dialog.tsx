"use client";
import { useState } from "react";
import { AreaField, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { useClients } from "@/lib/hooks/use-clients";
import { DELIVERABLE_TYPE_LABELS } from "@/lib/utils/format";
import type { Client, Deliverable, Project } from "@/lib/db/schemas";
import { attempt, hueOf } from "./work";

/** Mount only while open. */
export function DeliverableDialog({ client, projects, today, onClose }: { client: Client; projects: Project[]; today: string; onClose: () => void }) {
  const addDeliverable = useClients((s) => s.addDeliverable);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ projectId: "", title: "", type: "other", url: "", deliveredAt: today, notes: "" });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const ok = await attempt(() => addDeliverable({
      clientId: client.id,
      projectId: form.projectId || undefined,
      title: form.title.trim(),
      type: form.type as Deliverable["type"],
      url: form.url.trim() || undefined,
      deliveredAt: form.deliveredAt,
      notes: form.notes.trim() || undefined,
    }));
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Add a delivery" hue={hueOf(client.id)}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Add delivery" saving={saving} disabled={!form.title.trim() || !form.deliveredAt}>
        <TextField full label="What did you deliver?" value={form.title} onChange={set("title")} />
        <SelectField label="Type" value={form.type} onChange={set("type")} options={Object.entries(DELIVERABLE_TYPE_LABELS).map(([value, label]) => ({ value, label }))} />
        <TextField label="Delivered on" type="date" value={form.deliveredAt} onChange={set("deliveredAt")} />
        <SelectField full label="Work" value={form.projectId} onChange={set("projectId")} options={[{ value: "", label: "Not linked" }, ...projects.map((p) => ({ value: p.id, label: p.title }))]} />
        <TextField full label="Link" type="url" placeholder="https://" value={form.url} onChange={set("url")} />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
