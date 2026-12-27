"use client";
import { useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import { Pills } from "@/components/kinetic/parts";
import { AreaField, FieldGroup, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { SHIP_TYPES } from "./ship-types";
import type { ShipLog, ShipLogInput } from "@/lib/db/schemas";

export function ShipLogDialog({ open, onClose, entryDate, existing, onSave }: {
  open: boolean; onClose: () => void; entryDate: string; existing?: ShipLog; onSave: (data: ShipLogInput) => Promise<void>; onDelete?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [url, setUrl] = useState(existing?.url ?? "");
  const [type, setType] = useState<ShipLog["type"]>(existing?.type ?? "feature");

  async function save() {
    setSaving(true);
    if (await attempt(() => onSave({ entryDate, title: title.trim(), description: description.trim() || undefined, url: url.trim() || undefined, type }))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open={open} onClose={onClose} title={existing ? "Edit ship" : "Log a ship"} hue={SHIP_TYPES[type].hue}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save ship" saving={saving} disabled={!title.trim()}>
        <TextField full label="What did you ship?" value={title} onChange={setTitle} />
        <AreaField label="A few details" value={description} onChange={setDescription} />
        <TextField full label="Link" value={url} onChange={setUrl} placeholder="https://" />
        <FieldGroup full label="Type">
          <Pills ink label="Type" value={type} onChange={setType} options={(Object.keys(SHIP_TYPES) as ShipLog["type"][]).map((t) => ({ value: t, label: SHIP_TYPES[t].label }))} />
        </FieldGroup>
      </SheetForm>
    </Sheet>
  );
}
