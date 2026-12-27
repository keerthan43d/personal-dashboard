"use client";
import { useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import { TagField } from "@/components/kinetic/layout";
import { Pills, Tick } from "@/components/kinetic/parts";
import { AreaField, FieldGroup, SelectField, Sheet, SheetForm } from "@/components/kinetic/sheet";
import { knownTags, LEARNING_TYPE, optionsOf } from "./marketing-helpers";
import { useCampaignOptions } from "./marketing-ui";
import { useMarketing } from "./marketing-store";
import type { LearningType, MktLearning } from "@/lib/db/marketing-repository";

/** Mount only while open. */
export function LearningDialog({ existing, campaignId, onClose }: { existing?: MktLearning; campaignId?: string; onClose: () => void }) {
  const { learnings, addLearning, editLearning } = useMarketing();
  const campaigns = useCampaignOptions();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    campaignId: existing?.campaignId ?? campaignId ?? campaigns[0]?.value ?? "", type: existing?.type ?? ("worked" as LearningType),
    lesson: existing?.lesson ?? "", tags: existing?.tags ?? [], repeat: existing?.repeat ?? false,
  });
  const set = <K extends keyof typeof form>(k: K) => (v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    const data = { ...form, lesson: form.lesson.trim() };
    if (await attempt(() => (existing ? editLearning(existing.id, data) : addLearning(data)))) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={existing ? "Edit lesson" : "Log a lesson"} hue={LEARNING_TYPE[form.type].hue}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save lesson" saving={saving} disabled={!form.lesson.trim() || !form.campaignId}>
        <FieldGroup full label="This is about"><Pills ink label="This is about" value={form.type} onChange={set("type")} options={optionsOf(LEARNING_TYPE) as { value: LearningType; label: string }[]} /></FieldGroup>
        <AreaField autoFocus label="The lesson, in a line or two" value={form.lesson} onChange={set("lesson")} />
        {campaigns.length ? <SelectField full label="Campaign" value={form.campaignId} onChange={set("campaignId")} options={campaigns} />
          : <p data-full="true">Lessons belong to a campaign. Open a client and add a campaign first.</p>}
        <TagField tags={form.tags} onChange={set("tags")} suggestions={knownTags(learnings)} />
        <div className="vb-line" data-full="true"><Tick done={form.repeat} label="Do this again" onClick={() => set("repeat")(!form.repeat)} /><b>Do this again next time</b></div>
      </SheetForm>
    </Sheet>
  );
}
