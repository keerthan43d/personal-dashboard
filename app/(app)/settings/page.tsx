"use client";
import { useEffect, useState } from "react";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { ConfirmDelete, Tick, Tile, TileHead } from "@/components/kinetic/parts";
import { TextField } from "@/components/kinetic/sheet";
import { DataTiles } from "@/components/settings/data-tiles";
import { useJournal } from "@/lib/hooks/use-journal";
import "@/components/settings/settings.css";

export default function SettingsPage() {
  const { habits, loadHabits, addHabit, editHabit, removeHabit } = useJournal();
  const [state, setState] = useState<LoadState>("loading");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (state === "loading") loadHabits().then(() => setState("ready"), (e) => { console.error("[Settings] habits load error:", e); setState("failed"); });
  }, [state, loadHabits]);

  const on = habits.filter((h) => h.active).length;
  const taken = habits.some((h) => h.name.toLowerCase() === name.trim().toLowerCase());

  async function add() {
    setSaving(true);
    if (await attempt(() => addHabit({ name: name.trim(), order: habits.length, active: true }))) setName("");
    setSaving(false);
  }

  return (
    <KineticPage title="Settings">
      <Hero sub="Your daily habits and your data."><span>Settings</span></Hero>
      <div className="vb-grid">
        <Tile hue={HUES.green} level={habits.length ? (on / habits.length) * 0.9 : 0} label="Daily habits">
          <TileHead title="Daily habits">{state === "ready" && <p>{on} of {habits.length} on</p>}</TileHead>
          {state !== "ready" ? <Loading state={state} what="your habits" onRetry={() => setState("loading")} /> : (
            <>
              <ul className="se-habits">
                {habits.map((h) => (
                  <li key={h.id} data-off={!h.active}>
                    <Tick done={h.active} label={`Track ${h.name}`} onClick={() => void attempt(() => editHabit(h.id, { active: !h.active }))} />
                    <b>{h.name}</b>
                    {!h.active && <small>Off</small>}
                    <ConfirmDelete label={`Delete ${h.name}`} onConfirm={() => void attempt(() => removeHabit(h.id))} />
                  </li>
                ))}
              </ul>
              {!habits.length && <p className="se-text" style={{ marginBottom: 14 }}>No habits yet. Add the first one.</p>}
              <form className="se-add" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !taken && !saving) void add(); }}>
                <TextField label="New habit" value={name} onChange={setName} hint={taken && name.trim() ? "You already have this one." : undefined} />
                <button type="submit" className="vb-btn" disabled={!name.trim() || taken || saving}>{saving ? "Adding" : "Add"}</button>
              </form>
            </>
          )}
        </Tile>
        <DataTiles />
      </div>
    </KineticPage>
  );
}
