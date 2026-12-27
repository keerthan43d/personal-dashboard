"use client";
import { useState } from "react";
import { AreaField, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client, Project } from "@/lib/db/schemas";
import { attempt, hueOf } from "./work";

/** Mount only while open. */
export function LogHoursDialog({ client, projects, today, onClose }: { client: Client; projects: Project[]; today: string; onClose: () => void }) {
  const addTimeLog = useClients((s) => s.addTimeLog);
  const [saving, setSaving] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [date, setDate] = useState(today);
  const [hours, setHours] = useState("");
  const [description, setDescription] = useState("");
  const n = Number(hours);

  async function save() {
    setSaving(true);
    const ok = await attempt(() => addTimeLog({ clientId: client.id, projectId: projectId || undefined, date, hours: n, description: description.trim() || undefined }));
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Log hours" hue={hueOf(client.id)}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Log hours" saving={saving} disabled={!(n > 0 && n <= 24) || !date}>
        <TextField label="Hours" type="number" min="0.25" max="24" step="0.25" value={hours} onChange={setHours} />
        <TextField label="Date" type="date" value={date} onChange={setDate} />
        <SelectField full label="Work" value={projectId} onChange={setProjectId} options={[{ value: "", label: "General work" }, ...projects.map((p) => ({ value: p.id, label: p.title }))]} />
        <AreaField label="What did you do?" value={description} onChange={setDescription} />
      </SheetForm>
    </Sheet>
  );
}
