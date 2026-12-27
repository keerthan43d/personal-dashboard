"use client";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ArrowUpRight, Pencil, Plus } from "lucide-react";
import { ShipLogDialog } from "@/components/journal/ship-log-dialog";
import { SHIP_TYPES } from "@/components/journal/ship-types";
import { attempt, hrefOf } from "@/components/kinetic/actions";
import { Back, Hero, Loading, type LoadState } from "@/components/kinetic/layout";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { ConfirmDelete, Pills, Rolling } from "@/components/kinetic/parts";
import { useProductivity } from "@/lib/hooks/use-productivity";
import type { ShipLog } from "@/lib/db/schemas";

type View = "all" | ShipLog["type"];
const TYPES = Object.keys(SHIP_TYPES) as ShipLog["type"][];

export default function ShipsPage() {
  const today = useToday();
  const { shipLogs, loadShipLogs, addShip, editShip, removeShip } = useProductivity();
  const [state, setState] = useState<LoadState>("loading");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  const [dialog, setDialog] = useState<{ ship?: ShipLog } | null>(null);

  useEffect(() => {
    if (state === "loading") loadShipLogs().then(() => setState("ready"), (e) => { console.error("[Ships] load error:", e); setState("failed"); });
  }, [state, loadShipLogs]);

  const q = search.trim().toLowerCase();
  const found = shipLogs.filter((s) => !q || s.title.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q));
  const shown = found.filter((s) => view === "all" || s.type === view);
  const month = shipLogs.filter((s) => s.entryDate.slice(0, 7) === today.slice(0, 7)).length;

  return (
    <KineticPage title="Journal" subtitle="Ship log">
      <Back href="/journal">Journal</Back>
      <Hero sub={state === "ready" && `${month} this month`} actions={state === "ready" && <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({})}><Plus size={20} aria-hidden /> Log a ship</button>}>
        <Rolling text={String(shipLogs.length)} /> <span>{shipLogs.length === 1 ? "thing shipped" : "things shipped"}</span>
      </Hero>
      <Loading state={state} what="your ship log" onRetry={() => setState("loading")} />
      {state === "ready" && (
        <>
          <div className="kx-bar">
            <Pills label="Type" value={view} onChange={setView} color={view === "all" ? undefined : SHIP_TYPES[view].hue.color} options={[{ value: "all" as View, label: "All", count: found.length },
              ...TYPES.map((t) => ({ value: t as View, label: SHIP_TYPES[t].label, count: found.filter((s) => s.type === t).length }))]} />
            <input type="search" className="vb-search" aria-label="Search ships" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {!shown.length && <p className="vb-empty">{shipLogs.length ? "No ships match." : "Nothing shipped yet. Log the first thing you put out into the world."}</p>}
          <div className="kx-cards">
            {shown.map((s, i) => (
              <article key={s.id} className="kx-card" style={{ background: SHIP_TYPES[s.type].hue.color, animationDelay: `${Math.min(i, 16) * 40}ms` }}>
                <h3>{s.title}</h3>
                {s.description && <p>{s.description}</p>}
                {s.url && <a className="kx-textlink" href={hrefOf(s.url)} target="_blank" rel="noopener noreferrer">See it live <ArrowUpRight size={18} aria-hidden /></a>}
                <footer>
                  <small>{SHIP_TYPES[s.type].label}, {format(parseISO(s.entryDate), "d MMM yyyy")}</small>
                  <button type="button" className="vb-round" aria-label={`Edit ${s.title}`} title="Edit" onClick={() => setDialog({ ship: s })}><Pencil size={16} /></button>
                  <ConfirmDelete label={`Delete ${s.title}`} onConfirm={() => void attempt(() => removeShip(s.id))} />
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
      {dialog && <ShipLogDialog open onClose={() => setDialog(null)} entryDate={dialog.ship?.entryDate ?? today} existing={dialog.ship}
        onSave={async (data) => { if (dialog.ship) await editShip(dialog.ship.id, data); else await addShip(data); }} />}
    </KineticPage>
  );
}
