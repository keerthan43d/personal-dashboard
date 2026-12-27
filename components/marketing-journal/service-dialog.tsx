"use client";
import { useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import type { Hue } from "@/components/kinetic/hues";
import { AreaField, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { knownServiceTypes, optionsOf, SERVICE_STATUS } from "./marketing-helpers";
import { useMarketing } from "./marketing-store";
import type { FeeKind, MktService, ServiceStatus } from "@/lib/db/marketing-repository";

/** Mount only while open. */
export function ServiceDialog({ clientId, existing, hue, onClose }: { clientId: string; existing?: MktService; hue: Hue; onClose: () => void }) {
  const { services, addService, editService } = useMarketing();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: existing?.type ?? "", status: existing?.status ?? "active", startDate: existing?.startDate ?? "", endDate: existing?.endDate ?? "",
    fee: existing?.fee?.toString() ?? "", feeKind: existing?.feeKind ?? "monthly", description: existing?.description ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const fee = form.fee === "" ? null : Number(form.fee);
    const data = {
      clientId, type: form.type.trim(), status: form.status as ServiceStatus, startDate: form.startDate || null, endDate: form.endDate || null,
      fee, feeKind: fee === null ? null : (form.feeKind as FeeKind), description: form.description.trim() || null,
    };
    if (await attempt(() => (existing ? editService(existing.id, data) : addService(data)))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={existing ? "Edit service" : "Add a service"} hue={hue}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save service" saving={saving} disabled={!form.type.trim()}>
        <TextField label="Service" list="mk-services" value={form.type} onChange={set("type")} placeholder="Google Ads" />
        <datalist id="mk-services">{knownServiceTypes(services).map((t) => <option key={t} value={t} />)}</datalist>
        <SelectField label="Status" value={form.status} onChange={set("status")} options={optionsOf(SERVICE_STATUS)} />
        <TextField label="Fee in rupees" type="number" min="0" step="any" value={form.fee} onChange={set("fee")} />
        <SelectField label="Charged" value={form.feeKind} onChange={set("feeKind")} options={[{ value: "monthly", label: "Every month" }, { value: "project", label: "For the project" }]} />
        <TextField label="Started" type="date" value={form.startDate} onChange={set("startDate")} />
        <TextField label="Ended" type="date" value={form.endDate} onChange={set("endDate")} />
        <AreaField label="What it covers" value={form.description} onChange={set("description")} />
      </SheetForm>
    </Sheet>
  );
}
