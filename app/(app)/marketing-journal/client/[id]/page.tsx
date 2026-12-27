"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { attempt, hrefOf } from "@/components/kinetic/actions";
import { Back, ConfirmSheet } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { CampaignDialog } from "@/components/marketing-journal/campaign-dialog";
import { ClientDialog } from "@/components/marketing-journal/client-dialog";
import { campaignLook, campaignsForClient, campaignsForService, CLIENT_STATUS, hueOfClient, money, moneyCompact, plural, SERVICE_STATUS, servicesForClient, totalSpend } from "@/components/marketing-journal/marketing-helpers";
import { MarketingLoading, useMarketingData } from "@/components/marketing-journal/marketing-ui";
import { ServiceDialog } from "@/components/marketing-journal/service-dialog";
import type { MktService } from "@/lib/db/marketing-repository";
import "@/components/marketing-journal/marketing.css";

type Dialog = { kind: "client" | "campaign" | "delete" } | { kind: "service"; service?: MktService } | { kind: "drop"; service: MktService };
const month = (d: string) => format(parseISO(d), "MMM yyyy");
const day = (d: string) => format(parseISO(d), "d MMM yyyy");

export default function MarketingClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, services, campaigns, learnings, state, removeClient, removeService } = useMarketingData();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [gone, setGone] = useState(false);
  const close = () => setDialog(null);

  const client = clients.find((c) => c.id === id);
  if (state !== "ready" || !client || gone) {
    return (
      <KineticPage title="Marketing Journal">
        <Back href="/marketing-journal">All clients</Back>
        {state !== "ready" ? <MarketingLoading /> : !gone && <p className="vb-empty">This client doesn&apos;t exist any more.</p>}
      </KineticPage>
    );
  }

  const own = servicesForClient(services, id);
  const pushes = campaignsForClient(services, campaigns, id);
  const lessonsIn = (list: { id: string }[]) => learnings.filter((l) => list.some((c) => c.id === l.campaignId)).length;
  const hue = hueOfClient(client.color);

  return (
    <KineticPage title="Marketing Journal" subtitle={client.name}>
      <Back href="/marketing-journal">All clients</Back>
      <section className="kx-who" style={{ background: hue.color }}>
        <div className="kx-meta"><span className="kx-badge">{CLIENT_STATUS[client.status]}</span>{[client.industry, client.city].filter(Boolean).join(", ")}</div>
        <h1>{client.name}</h1>
        {client.notes && <p>{client.notes}</p>}
        <p>{[client.startedAt && `Working together since ${month(client.startedAt)}`, client.contact && `Contact: ${client.contact}`].filter(Boolean).join(". ")} {client.website && <a href={hrefOf(client.website)} target="_blank" rel="noopener noreferrer">Open website</a>}</p>
        <div className="kx-facts">
          <p><Rolling text={String(own.filter((s) => s.status === "active").length)} />active services</p>
          <p><Rolling text={String(pushes.length)} />campaigns</p>
          <p><Rolling text={String(lessonsIn(pushes))} />lessons</p>
          {totalSpend(pushes) > 0 && <p><b>{moneyCompact(totalSpend(pushes))}</b>ad spend</p>}
        </div>
        <div className="kx-go">
          <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setDialog({ kind: "client" })}><Pencil size={17} aria-hidden /> Edit</button>
          <button type="button" className="vb-round" aria-label={`Delete ${client.name}`} title="Delete client" onClick={() => setDialog({ kind: "delete" })}><Trash2 size={19} /></button>
        </div>
      </section>

      <div className="kx-bar"><h2 className="vb-h">Services</h2><button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({ kind: "service" })}><Plus size={19} aria-hidden /> Add a service</button></div>
      {!own.length && <p className="vb-empty">Add the first thing you do for {client.name}, like Google Ads, a website or SEO.</p>}
      <div className="vb-grid">
        {own.map((s) => {
          const under = campaignsForService(campaigns, s.id);
          const fee = money(s.fee);
          return (
            <Tile key={s.id} hue={hue} label={s.type} level={s.status === "finished" ? 1 : s.status === "active" ? 0.4 : 0.12}>
              <TileHead title={s.type}>{fee && <p>{fee}{s.feeKind === "monthly" ? " a month" : s.feeKind === "project" ? " for the project" : ""}</p>}</TileHead>
              <div className="kx-meta" style={{ marginTop: 10 }}><span className="kx-badge">{SERVICE_STATUS[s.status]}</span>{(s.startDate || s.endDate) && `${s.startDate ? month(s.startDate) : "Start not set"} to ${s.endDate ? month(s.endDate) : "now"}`}</div>
              {s.description && <p className="mk-line">{s.description}</p>}
              <div className="mk-acts">
                <span>{plural(under.length, "campaign")}</span>
                <button type="button" className="vb-round" aria-label={`Edit ${s.type}`} title="Edit" onClick={() => setDialog({ kind: "service", service: s })}><Pencil size={17} /></button>
                <button type="button" className="vb-round" aria-label={`Delete ${s.type}`} title="Delete" onClick={() => setDialog({ kind: "drop", service: s })}><Trash2 size={17} /></button>
              </div>
            </Tile>
          );
        })}
      </div>

      <div className="kx-bar" style={{ marginTop: 60 }}><h2 className="vb-h">Campaigns</h2>{own.length > 0 && <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({ kind: "campaign" })}><Plus size={19} aria-hidden /> Add a campaign</button>}</div>
      {!pushes.length && <p className="vb-empty">{own.length ? "No campaigns yet." : "Add a service first. Campaigns go under it."}</p>}
      <ul className="kx-rows">
        {pushes.map((c) => {
          const look = campaignLook(c);
          return (
            <li key={c.id}>
              <Link href={`/marketing-journal/campaign/${c.id}`}>
                <span className="kx-dot" style={{ background: look.hue.color }}><ArrowUpRight size={20} aria-hidden /></span>
                <span className="kx-name"><b>{c.name}</b><small>{[own.find((s) => s.id === c.serviceId)?.type, c.startDate && `${day(c.startDate)}${c.endDate ? ` to ${day(c.endDate)}` : ""}`].filter(Boolean).join(", ")}</small></span>
                <span className="kx-badge" style={{ background: look.hue.color }}>{look.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {dialog?.kind === "client" && <ClientDialog existing={client} onClose={close} />}
      {dialog?.kind === "service" && <ServiceDialog clientId={id} existing={dialog.service} hue={hue} onClose={close} />}
      {dialog?.kind === "campaign" && <CampaignDialog services={own.map((s) => ({ value: s.id, label: s.status === "active" ? s.type : `${s.type} (${SERVICE_STATUS[s.status].toLowerCase()})` }))} onClose={close} />}
      {dialog?.kind === "drop" && (
        <ConfirmSheet title={`Delete ${dialog.service.type}?`} keep="Keep service" go="Delete for good" going="Deleting" onClose={close}
          onConfirm={async () => { if (await attempt(() => removeService(dialog.service.id))) close(); }}>
          <p>This also deletes {plural(campaignsForService(campaigns, dialog.service.id).length, "campaign")} and {plural(lessonsIn(campaignsForService(campaigns, dialog.service.id)), "lesson")} under it. It can&apos;t be undone.</p>
        </ConfirmSheet>
      )}
      {dialog?.kind === "delete" && (
        <ConfirmSheet title={`Delete ${client.name}?`} keep="Keep client" go="Delete for good" going="Deleting" onClose={close}
          onConfirm={async () => {
            setGone(true);
            if (await attempt(() => removeClient(id))) router.push("/marketing-journal");
            else setGone(false);
          }}>
          <p>This also deletes everything under them:</p>
          <ul><li>{plural(own.length, "service")}</li><li>{plural(pushes.length, "campaign")}</li><li>{plural(lessonsIn(pushes), "lesson")}</li></ul>
          <p>It can&apos;t be undone. To keep the history, set the client to Past instead.</p>
        </ConfirmSheet>
      )}
    </KineticPage>
  );
}
