"use client";
import Link from "next/link";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, INK, PARTY } from "@/components/kinetic/hues";
import { Rolling, Tick, Tile, TileHead } from "@/components/kinetic/parts";
import type { JournalHabit } from "@/lib/db/schemas";

interface Props {
  habits: JournalHabit[];
  checked: Record<string, boolean>;
  onChange: (checked: Record<string, boolean>) => void;
}

export function HabitsRow({ habits, checked, onChange }: Props) {
  const active = habits.filter((h) => h.active);
  const done = active.filter((h) => checked[h.name]).length;

  return (
    <Tile hue={HUES.green} level={active.length ? done / active.length : 0} label="Habits">
      <TileHead title="Habits">{active.length > 0 && <p><Rolling text={`${done}/${active.length}`} /></p>}</TileHead>
      {active.length === 0 ? (
        <p className="jn-none">No habits yet. Add some in <Link href="/settings">Settings</Link> and tick them off here.</p>
      ) : (
        <ul className="jn-habits">
          {active.map((h) => {
            const on = !!checked[h.name];
            return (
              <li key={h.id} data-done={on}>
                <Tick done={on} label={h.name} onClick={(e) => {
                  onChange({ ...checked, [h.name]: !on });
                  if (on) return;
                  const last = done + 1 === active.length;
                  burstFrom(e.currentTarget, last ? PARTY : [HUES.green.color, INK, "#ffffff"], last ? 90 : 14, last ? 1.8 : 0.8);
                }} />
                <span>{h.name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Tile>
  );
}
