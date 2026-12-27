"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Library, Plus } from "lucide-react";
import { attempt } from "@/components/kinetic/actions";
import { ConfirmSheet, Hero } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Pills, Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { ClientDialog } from "@/components/marketing-journal/client-dialog";
import { LearningDialog } from "@/components/marketing-journal/learning-dialog";
import { campaignsForClient, CLIENT_STATUS, hueOfClient, moneyCompact, plural, servicesForClient, totalSpend } from "@/components/marketing-journal/marketing-helpers";
import { MarketingLoading, useMarketingData } from "@/components/marketing-journal/marketing-ui";
import type { ClientStatus } from "@/lib/db/marketing-repository";
import "@/components/marketing-journal/marketing.css";

type View = "all" | ClientStatus;

export default function MarketingJournalPage() {
  const { clients, services, campaigns, learnings, state, seedSamples, wipeSamples } = useMarketingData();
  const [view, setView] = useState<View>("all");
  const [dialog, setDialog] = useState<"client" | "lesson" | "wipe" | null>(null);
  const [seeding, setSeeding] = useState(false);

  const running = campaigns.filter((c) => c.status === "running").length;
  const samples = clients.filter((c) => c.isSample);
  const shown = clients.filter((c) => view === "all" || c.status === view);
  const close = () => setDialog(null);

  async function seed() {
    setSeeding(true);
    await attempt(seedSamples, "The examples didn't load. Try again.");
    setSeeding(false);
  }

  return (
    <KineticPage title="Marketing Journal">
      <Hero sub={state === "ready" && `${plural(clients.length, "client")}, ${plural(learnings.length, "lesson")} logged, ${moneyCompact(totalSpend(campaigns))} of ad spend tracked`}
        actions={state === "ready" && <>
          <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog("lesson")}><Plus size={20} aria-hidden /> Log a lesson</button>
          <Link href="/marketing-journal/lessons" className="vb-btn vb-btn-quiet"><Library size={18} aria-hidden /> All lessons</Link>
        </>}>
        <Rolling text={String(running)} /> <span>{running === 1 ? "campaign running" : "campaigns running"}</span>
      </Hero>

      {state !== "ready" ? <MarketingLoading /> : (
        <>
          <div className="kx-bar">
            <Pills label="Show" value={view} onChange={setView} options={[{ value: "all", label: "All", count: clients.length },
              ...(Object.keys(CLIENT_STATUS) as ClientStatus[]).map((s) => ({ value: s as View, label: CLIENT_STATUS[s], count: clients.filter((c) => c.status === s).length }))]} />
            <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog("client")}><Plus size={19} aria-hidden /> Add a client</button>
          </div>
          {!shown.length && <p className="vb-empty">{clients.length ? "Nobody here right now." : "Add your first client, or load a few examples to see how it fits together."}</p>}
          <div className="vb-grid">
            {shown.map((c) => {
              const own = servicesForClient(services, c.id);
              const active = own.filter((s) => s.status === "active").length;
              const pushes = campaignsForClient(services, campaigns, c.id);
              const ids = new Set(pushes.map((p) => p.id));
              const lessons = learnings.filter((l) => ids.has(l.campaignId)).length;
              return (
                <Link key={c.id} href={`/marketing-journal/client/${c.id}`} className="vb-tile-link">
                  <Tile className="mk-tile" hue={hueOfClient(c.color)} level={own.length ? (active / own.length) * 0.92 : 0} label={c.name}>
                    <TileHead title={c.name}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {c.logoUrl ? <img className="mk-logo" src={c.logoUrl} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <ArrowUpRight size={26} aria-hidden style={{ flex: "none" }} />}
                    </TileHead>
                    <div className="kx-meta"><span className="kx-badge">{CLIENT_STATUS[c.status]}</span>{[c.industry, c.city].filter(Boolean).join(", ")}</div>
                    <div className="kx-facts">
                      <p><b>{active}</b>{active === 1 ? "active service" : "active services"}{own.length > active && ` of ${own.length}`}</p>
                      <p><b>{pushes.length}</b>{pushes.length === 1 ? "campaign" : "campaigns"}</p>
                      <p><b>{lessons}</b>{lessons === 1 ? "lesson" : "lessons"}</p>
                    </div>
                  </Tile>
                </Link>
              );
            })}
          </div>
          <div className="mk-sample">
            {samples.length ? <>Example clients are loaded.<button type="button" className="vb-btn vb-btn-quiet" onClick={() => setDialog("wipe")}>Remove the examples</button></>
              : <button type="button" className="vb-btn vb-btn-quiet" disabled={seeding} onClick={seed}>{seeding ? "Loading examples" : "Load example clients"}</button>}
          </div>
        </>
      )}

      {dialog === "client" && <ClientDialog onClose={close} />}
      {dialog === "lesson" && <LearningDialog onClose={close} />}
      {dialog === "wipe" && (
        <ConfirmSheet title="Remove the examples?" keep="Keep them" go="Remove examples" going="Removing" onClose={close}
          onConfirm={async () => { if (await attempt(wipeSamples, "The examples weren't removed. Try again.")) close(); }}>
          <p>This removes {samples.map((c) => c.name).join(", ")} with everything under them, including anything you added there yourself. Your own clients stay.</p>
        </ConfirmSheet>
      )}
    </KineticPage>
  );
}
