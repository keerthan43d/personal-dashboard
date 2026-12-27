"use client";
import { useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Pills } from "@/components/kinetic/parts";
import { AreaField, FieldGroup, SelectField, Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import { CAMPAIGN_STATUS, optionsOf, VERDICT } from "./marketing-helpers";
import { useMarketing } from "./marketing-store";
import type { CampaignStatus, MktCampaign, Verdict } from "@/lib/db/marketing-repository";

const RESULTS = [["budgetSpent", "Money spent, in rupees"], ["leads", "Leads"], ["conversions", "Conversions"], ["costPerLead", "Cost per lead"], ["reach", "Reach"], ["clicks", "Clicks"]] as const;

/** Mount only while open. */
export function CampaignDialog({ existing, services, onClose }: {
  existing?: MktCampaign; services: { value: string; label: string }[]; onClose: () => void;
}) {
  const { addCampaign, editCampaign } = useMarketing();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    serviceId: existing?.serviceId ?? services[0]?.value ?? "", name: existing?.name ?? "", goal: existing?.goal ?? "",
    startDate: existing?.startDate ?? "", endDate: existing?.endDate ?? "", status: existing?.status ?? "planning", verdict: existing?.verdict ?? "none",
    budgetSpent: existing?.budgetSpent?.toString() ?? "", leads: existing?.leads?.toString() ?? "", conversions: existing?.conversions?.toString() ?? "",
    costPerLead: existing?.costPerLead?.toString() ?? "", reach: existing?.reach?.toString() ?? "", clicks: existing?.clicks?.toString() ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const n = (v: string) => (v === "" ? null : Number(v)); // blank stays blank, never zero
    const data = {
      serviceId: form.serviceId, name: form.name.trim(), goal: form.goal.trim() || null, startDate: form.startDate || null, endDate: form.endDate || null,
      status: form.status as CampaignStatus, verdict: form.verdict === "none" ? null : (form.verdict as Verdict),
      budgetSpent: n(form.budgetSpent), leads: n(form.leads), conversions: n(form.conversions), costPerLead: n(form.costPerLead), reach: n(form.reach), clicks: n(form.clicks),
    };
    if (await attempt(() => (existing ? editCampaign(existing.id, data) : addCampaign(data)))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open wide onClose={onClose} title={existing ? "Edit campaign" : "Add a campaign"} hue={form.verdict === "none" ? HUES.violet : VERDICT[form.verdict as Verdict].hue}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save campaign" saving={saving} disabled={!form.name.trim() || !form.serviceId}>
        <TextField label="Name" value={form.name} onChange={set("name")} />
        <SelectField label="Service" value={form.serviceId} onChange={set("serviceId")} options={services} />
        <AreaField label="Goal, in plain words" value={form.goal} onChange={set("goal")} />
        <TextField label="Starts" type="date" value={form.startDate} onChange={set("startDate")} />
        <TextField label="Ends" type="date" value={form.endDate} onChange={set("endDate")} />
        <SelectField full label="Status" value={form.status} onChange={set("status")} options={optionsOf(CAMPAIGN_STATUS)} />
        <p className="mk-h">Results. Fill in only what applies.</p>
        {RESULTS.map(([k, label]) => <TextField key={k} label={label} type="number" min="0" step={k === "budgetSpent" || k === "costPerLead" ? "any" : 1} value={form[k]} onChange={set(k)} />)}
        <FieldGroup full label="Verdict">
          <Pills ink label="Verdict" value={form.verdict} onChange={set("verdict")} options={[{ value: "none", label: "Not yet" }, ...optionsOf(VERDICT)]} />
        </FieldGroup>
      </SheetForm>
    </Sheet>
  );
}
