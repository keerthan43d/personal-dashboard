"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { attempt } from "@/components/kinetic/actions";
import { Back, ConfirmSheet } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { CampaignDialog } from "@/components/marketing-journal/campaign-dialog";
import { LearningDialog } from "@/components/marketing-journal/learning-dialog";
import { CAMPAIGN_STATUS, campaignChain, campaignLook, costPerLead, LEARNING_TYPE, learningsForCampaign, money, num, plural } from "@/components/marketing-journal/marketing-helpers";
import { LessonCard, MarketingLoading, useMarketingData } from "@/components/marketing-journal/marketing-ui";
import type { MktLearning } from "@/lib/db/marketing-repository";
import "@/components/marketing-journal/marketing.css";

const day = (d: string) => format(parseISO(d), "d MMM yyyy");

export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { clients, services, campaigns, learnings, state, removeCampaign } = useMarketingData();
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete" } | { kind: "lesson"; lesson?: MktLearning } | null>(null);
  const [gone, setGone] = useState(false);
  const close = () => setDialog(null);

  const campaign = campaigns.find((c) => c.id === id);
  if (state !== "ready" || !campaign || gone) {
    return (
      <KineticPage title="Marketing Journal">
        <Back href="/marketing-journal">All clients</Back>
        {state !== "ready" ? <MarketingLoading /> : !gone && <p className="vb-empty">This campaign doesn&apos;t exist any more.</p>}
      </KineticPage>
    );
  }

  const { service, client } = campaignChain(campaign, services, clients);
  const home = client ? `/marketing-journal/client/${client.id}` : "/marketing-journal";
  const lessons = learningsForCampaign(learnings, id);
  const look = campaignLook(campaign);
  const cpl = costPerLead(campaign);
  const facts = ([
    [money(campaign.budgetSpent), "spent"], [num(campaign.leads), "leads"], [num(campaign.conversions), "conversions"],
    [cpl && money(cpl.value), cpl?.derived ? "per lead, worked out" : "per lead"], [num(campaign.reach), "reach"], [num(campaign.clicks), "clicks"],
  ] as const).filter(([v]) => v !== null);

  return (
    <KineticPage title="Marketing Journal" subtitle={campaign.name}>
      <Back href={home}>{client?.name ?? "All clients"}</Back>
      <section className="kx-who" style={{ background: look.hue.color }}>
        <div className="kx-meta">
          <span className="kx-badge">{look.label}</span>
          {campaign.verdict && <span className="kx-badge">{CAMPAIGN_STATUS[campaign.status].label}</span>}
          {service && client && <Link href={home} className="mk-link">{client.name}, {service.type}</Link>}
        </div>
        <h1>{campaign.name}</h1>
        {campaign.goal && <p><b>Goal:</b> {campaign.goal}</p>}
        {(campaign.startDate || campaign.endDate) && <p>{campaign.startDate ? day(campaign.startDate) : "Start not set"}{campaign.endDate ? ` to ${day(campaign.endDate)}` : campaign.status === "running" ? ", still running" : ""}</p>}
        {facts.length ? <div className="kx-facts">{facts.map(([v, label]) => <p key={label}><Rolling text={v!} />{label}</p>)}</div> : <p style={{ margin: "18px 0" }}>No results filled in yet.</p>}
        <div className="kx-go">
          <button type="button" className="vb-btn" onClick={() => setDialog({ kind: "edit" })}><Pencil size={17} aria-hidden /> {facts.length ? "Edit" : "Add results"}</button>
          <button type="button" className="vb-round" aria-label={`Delete ${campaign.name}`} title="Delete campaign" onClick={() => setDialog({ kind: "delete" })}><Trash2 size={19} /></button>
        </div>
      </section>

      <div className="kx-bar"><h2 className="vb-h">What you learned</h2><button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({ kind: "lesson" })}><Plus size={19} aria-hidden /> Log a lesson</button></div>
      <div className="vb-grid" style={{ alignItems: "start" }}>
        {(["worked", "didnt"] as const).map((type) => {
          const mine = lessons.filter((l) => l.type === type);
          return (
            <Tile key={type} hue={LEARNING_TYPE[type].hue} label={LEARNING_TYPE[type].label} level={lessons.length ? mine.length / lessons.length : 0}>
              <TileHead title={LEARNING_TYPE[type].label}><p>{plural(mine.length, "lesson")}</p></TileHead>
              <div className="mk-lessons">{mine.map((l, i) => <LessonCard key={l.id} learning={l} index={i} onEdit={() => setDialog({ kind: "lesson", lesson: l })} />)}{!mine.length && <p style={{ fontWeight: 600 }}>Nothing logged yet.</p>}</div>
            </Tile>
          );
        })}
      </div>

      {dialog?.kind === "edit" && <CampaignDialog existing={campaign} services={services.map((s) => ({ value: s.id, label: `${clients.find((c) => c.id === s.clientId)?.name ?? "No client"}: ${s.type}` }))} onClose={close} />}
      {dialog?.kind === "lesson" && <LearningDialog existing={dialog.lesson} campaignId={id} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmSheet title={`Delete ${campaign.name}?`} keep="Keep campaign" go="Delete for good" going="Deleting" onClose={close}
          onConfirm={async () => {
            setGone(true);
            if (await attempt(() => removeCampaign(id))) router.push(home);
            else setGone(false);
          }}>
          <p>This also deletes {plural(lessons.length, "lesson")} logged under it. It can&apos;t be undone.</p>
        </ConfirmSheet>
      )}
    </KineticPage>
  );
}
