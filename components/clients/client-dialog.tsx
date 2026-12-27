"use client";
import { useState } from "react";
import { AreaField, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client } from "@/lib/db/schemas";
import { attempt, hueOf, isHere } from "./work";

const STATUS = [
  { value: "active", label: "On your list" },
  { value: "archived", label: "Archived" },
];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"].map((c) => ({ value: c, label: c }));

/** Mount only while open. */
export function ClientDialog({ existing, onClose }: { existing: Client; onClose: () => void }) {
  const editClient = useClients((s) => s.editClient);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: existing.name,
    company: existing.company ?? "",
    email: existing.email ?? "",
    status: isHere(existing) ? "active" : "archived",
    hourlyRate: existing.hourlyRate?.toString() ?? "",
    currency: existing.currency || "INR",
    notes: existing.notes ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const ok = await attempt(() => editClient(existing.id, {
      name: form.name.trim(),
      company: form.company.trim() || undefined,
      email: form.email.trim() || undefined,
      status: form.status as Client["status"],
      hourlyRate: Number(form.hourlyRate) || undefined,
      currency: form.currency,
      notes: form.notes.trim() || undefined,
    }));
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title="Edit client" hue={hueOf(existing.id)}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save client" saving={saving} disabled={!form.name.trim()}>
        <TextField full label="Name" value={form.name} onChange={set("name")} />
        <TextField label="Company" value={form.company} onChange={set("company")} />
        <TextField label="Email" type="email" value={form.email} onChange={set("email")} />
        <TextField label="Hourly rate" type="number" min="0" step="any" value={form.hourlyRate} onChange={set("hourlyRate")} />
        <SelectField label="Currency" value={form.currency} onChange={set("currency")} options={CURRENCIES} />
        <SelectField full label="Where they sit" value={form.status} onChange={set("status")} options={STATUS} />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
