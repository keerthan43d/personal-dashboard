"use client";
import { useState } from "react";
import { AreaField, FieldGroup, Sheet, SheetForm, Stars } from "@/components/kinetic/sheet";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { attempt } from "./actions";
import type { Item, Media } from "./use-media";

/** Asked right after something is finished, while it's fresh. */
export function RateSheet({ item, media: { kind, rate }, onTakeaway, onClose }: {
  item: Item; media: Media; onTakeaway?: (text: string) => Promise<void>; onClose: () => void;
}) {
  const [stars, setStars] = useState(item.rating ?? 0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const ok = await attempt(async () => {
      if (stars !== (item.rating ?? 0)) await rate(item.id, stars || item.rating!);
      if (onTakeaway && note.trim()) await onTakeaway(note.trim());
    });
    if (ok) onClose();
    else setSaving(false);
  }
  return (
    <Sheet open onClose={onClose} title={`How was ${item.title}?`} hue={kind.hue}>
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save" saving={saving} disabled={!stars && !note.trim()}>
        <FieldGroup full label={stars ? `Your rating, ${stars} out of ${kind.max}` : "Your rating"}>
          <div className="md-rate" onClick={(e) => { const star = (e.target as Element).closest("button"); if (star) burstFrom(star, PARTY, 12, 0.8); }}>
            <Stars value={stars} max={kind.max} size={kind.max > 5 ? 34 : 48} onRate={(n) => setStars(n === stars ? 0 : n)} />
          </div>
        </FieldGroup>
        {onTakeaway && <AreaField label="One thing you'll keep from it" value={note} onChange={setNote} />}
      </SheetForm>
    </Sheet>
  );
}
