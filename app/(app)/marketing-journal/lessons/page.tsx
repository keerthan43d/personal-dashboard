"use client";
import { useState } from "react";
import { Plus, Repeat } from "lucide-react";
import { HUES } from "@/components/kinetic/hues";
import { Back, Chips, Hero } from "@/components/kinetic/layout";
import { KineticPage } from "@/components/kinetic/page";
import { Pills, Rolling } from "@/components/kinetic/parts";
import { LearningDialog } from "@/components/marketing-journal/learning-dialog";
import { knownTags, LEARNING_TYPE, resolveChain } from "@/components/marketing-journal/marketing-helpers";
import { LessonCard, MarketingLoading, useMarketingData } from "@/components/marketing-journal/marketing-ui";
import type { LearningType, MktLearning } from "@/lib/db/marketing-repository";
import "@/components/marketing-journal/marketing.css";

const NONE = { type: "all" as "all" | LearningType, client: "", service: "", tag: "", repeat: false };

export default function LessonsPage() {
  const { clients, services, campaigns, learnings, state } = useMarketingData();
  const [f, setF] = useState(NONE);
  const [dialog, setDialog] = useState<{ lesson?: MktLearning } | null>(null);

  const rows = learnings.map((l) => ({ l, ...resolveChain(l, campaigns, services, clients) })).filter(({ l, service, client }) =>
    (!f.client || client?.id === f.client) && (!f.service || service?.type === f.service) && (!f.tag || l.tags.includes(f.tag)) && (!f.repeat || l.repeat));
  const shown = rows.filter((r) => f.type === "all" || r.l.type === f.type);
  const tags = knownTags(learnings).filter((t) => learnings.some((l) => l.tags.includes(t)));
  const filtered = f.type !== "all" || !!f.client || !!f.service || !!f.tag || f.repeat;

  return (
    <KineticPage title="Marketing Journal" subtitle="Lessons">
      <Back href="/marketing-journal">All clients</Back>
      <Hero actions={state === "ready" && <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({})}><Plus size={20} aria-hidden /> Log a lesson</button>}>
        <Rolling text={String(learnings.length)} /> <span>{learnings.length === 1 ? "lesson learned" : "lessons learned"}</span>
      </Hero>
      {state !== "ready" ? <MarketingLoading /> : (
        <>
          <div className="kx-bar">
            <Pills label="Show" value={f.type} onChange={(type) => setF({ ...f, type })} color={f.type === "all" ? undefined : LEARNING_TYPE[f.type].hue.color} options={[
              { value: "all", label: "All", count: rows.length }, { value: "worked", label: "Worked", count: rows.filter((r) => r.l.type === "worked").length }, { value: "didnt", label: "Didn't work", count: rows.filter((r) => r.l.type === "didnt").length }]} />
            <div className="kx-go">
              <select className="kx-pick" aria-label="Client" value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })}><option value="">All clients</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <select className="kx-pick" aria-label="Service" value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}><option value="">All services</option>{[...new Set(services.map((s) => s.type))].map((t) => <option key={t} value={t}>{t}</option>)}</select>
              <button type="button" className="vb-btn vb-btn-quiet" aria-pressed={f.repeat} style={f.repeat ? { background: HUES.green.color, color: "#16121f", boxShadow: "none" } : undefined} onClick={() => setF({ ...f, repeat: !f.repeat })}><Repeat size={17} aria-hidden /> Do again</button>
              {filtered && <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setF(NONE)}>Clear</button>}
            </div>
          </div>
          {tags.length > 0 && <div style={{ marginBottom: 24 }}><Chips label="Tags" options={tags.map((t) => ({ value: t, label: t }))} on={(t) => f.tag === t} onToggle={(t) => setF({ ...f, tag: f.tag === t ? "" : t })} /></div>}
          {!shown.length && <p className="vb-empty">{learnings.length ? "No lessons match those filters." : "Every lesson you log on a campaign lands here."}</p>}
          <div className="kx-cards">
            {shown.map(({ l, campaign, client }, i) => <LessonCard key={l.id} learning={l} index={i} from={client && campaign ? { campaignId: campaign.id, clientName: client.name, campaignName: campaign.name } : undefined} onEdit={() => setDialog({ lesson: l })} />)}
          </div>
        </>
      )}
      {dialog && <LearningDialog existing={dialog.lesson} onClose={() => setDialog(null)} />}
    </KineticPage>
  );
}
