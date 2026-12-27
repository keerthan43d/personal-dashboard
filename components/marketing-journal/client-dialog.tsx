"use client";
import { useState } from "react";
import { format } from "date-fns";
import { attempt } from "@/components/kinetic/actions";
import { AreaField, FieldGroup, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { CLIENT_STATUS, hueOfClient, optionsOf } from "./marketing-helpers";
import { useMarketing } from "./marketing-store";
import type { ClientStatus, MktClient } from "@/lib/db/marketing-repository";

const SWATCHES = [["#FFD600", "Yellow"], ["#6BD98A", "Green"], ["#4F9DFF", "Blue"], ["#E60012", "Red"], ["#9B59B6", "Purple"], ["#FF8A3D", "Orange"], ["#E8E8E8", "Grey"]] as const;

/** Mount only while open. */
export function ClientDialog({ existing, onClose }: { existing?: MktClient; onClose: () => void }) {
  const { addClient, editClient } = useMarketing();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: existing?.name ?? "", industry: existing?.industry ?? "", city: existing?.city ?? "", color: existing?.color ?? "#FFD600",
    status: existing?.status ?? "active", contact: existing?.contact ?? "", website: existing?.website ?? "",
    startedAt: existing ? existing.startedAt ?? "" : format(new Date(), "yyyy-MM-dd"), notes: existing?.notes ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const text = (v: string) => v.trim() || null;
    const data = {
      name: form.name.trim(), industry: text(form.industry), city: text(form.city), color: form.color, logoUrl: existing?.logoUrl ?? null,
      status: form.status as ClientStatus, contact: text(form.contact), website: text(form.website), startedAt: form.startedAt || null, notes: text(form.notes),
    };
    if (await attempt(() => (existing ? editClient(existing.id, data) : addClient(data)))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={existing ? "Edit client" : "Add a client"} hue={hueOfClient(form.color)}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save client" saving={saving} disabled={!form.name.trim()}>
        <TextField full label="Name" value={form.name} onChange={set("name")} />
        <TextField label="Industry" value={form.industry} onChange={set("industry")} />
        <TextField label="City" value={form.city} onChange={set("city")} />
        <SelectField label="Status" value={form.status} onChange={set("status")} options={optionsOf(CLIENT_STATUS)} />
        <TextField label="Working since" type="date" value={form.startedAt} onChange={set("startedAt")} />
        <FieldGroup full label="Colour">
          <div className="mk-swatches">{SWATCHES.map(([c, name]) => <button key={c} type="button" aria-label={name} title={name} aria-pressed={form.color === c} style={{ background: c }} onClick={() => set("color")(c)} />)}</div>
        </FieldGroup>
        <TextField label="Main contact" value={form.contact} onChange={set("contact")} />
        <TextField label="Website" value={form.website} onChange={set("website")} placeholder="https://" />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
