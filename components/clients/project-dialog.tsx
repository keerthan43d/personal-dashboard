"use client";
import { useState } from "react";
import { AreaField, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client, Project } from "@/lib/db/schemas";
import { attempt, closeWork, hueOf } from "./work";

const STATUS = [
  { value: "active", label: "Working on it" },
  { value: "review", label: "In review" },
  { value: "blocked", label: "On hold" },
  { value: "done", label: "Closed" },
];
const PAYMENT = [
  { value: "unpaid", label: "Not paid" },
  { value: "partial", label: "Partly paid" },
  { value: "paid", label: "Paid" },
];

/** Mount only while open. */
export function ProjectDialog({ client, existing, onClose }: { client: Client; existing?: Project; onClose: () => void }) {
  const { addProject, editProject, reopenProject } = useClients();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    status: (existing?.status ?? "active") as string,
    deadline: existing?.deadline ?? "",
    paymentAmount: existing?.paymentAmount?.toString() ?? "",
    paymentStatus: (existing?.paymentStatus ?? "unpaid") as string,
    notes: existing?.notes ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const status = form.status as Project["status"];
    const data = {
      clientId: client.id,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      deadline: form.deadline || undefined,
      paymentAmount: Number(form.paymentAmount) || undefined,
      paymentStatus: form.paymentStatus as Project["paymentStatus"],
      notes: form.notes.trim() || undefined,
    };
    const ok = await attempt(async () => {
      if (!existing) { await addProject({ ...data, status, completedAt: status === "done" ? new Date().toISOString() : undefined }); return; }
      const wasDone = existing.status === "done";
      if (wasDone && status !== "done") await reopenProject(existing.id);
      await editProject(existing.id, status === "done" ? data : { ...data, status });
    });
    if (!ok) { setSaving(false); return; }
    onClose();
    if (existing && existing.status !== "done" && status === "done") void closeWork(existing, client);
  }
  return (
    <Sheet open onClose={onClose} title={existing ? "Edit job" : "New job"} hue={hueOf(client.id)}>
      <SheetForm onSubmit={save} onCancel={onClose} submit={existing ? "Save job" : "Add job"} saving={saving} disabled={!form.title.trim()}>
        <TextField full label="Job" value={form.title} onChange={set("title")} />
        <AreaField label="What's included" value={form.description} onChange={set("description")} />
        <SelectField label="Status" value={form.status} onChange={set("status")} options={STATUS} />
        <TextField label="Due" type="date" value={form.deadline} onChange={set("deadline")} />
        <TextField label={`Amount (${client.currency || "INR"})`} type="number" min="0" step="any" value={form.paymentAmount} onChange={set("paymentAmount")} />
        <SelectField label="Payment" value={form.paymentStatus} onChange={set("paymentStatus")} options={PAYMENT} />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
