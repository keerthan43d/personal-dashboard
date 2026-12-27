"use client";
import { useEffect, useMemo } from "react";
import Link from "next/link";
import { Pencil, Repeat } from "lucide-react";
import { attempt } from "@/components/kinetic/actions";
import { Loading } from "@/components/kinetic/layout";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { campaignChain, LEARNING_TYPE } from "./marketing-helpers";
import { useMarketing } from "./marketing-store";
import type { MktLearning } from "@/lib/db/marketing-repository";

/** Loads the journal once and says where that stands. */
export function useMarketingData() {
  const store = useMarketing();
  const { loaded, broken, load } = store;
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);
  return { ...store, state: broken ? "failed" as const : loaded ? "ready" as const : "loading" as const };
}

export function MarketingLoading() {
  const { loaded, broken, load } = useMarketing();
  return <Loading state={broken ? "failed" : loaded ? "ready" : "loading"} what="your marketing journal" onRetry={() => void load()}
    hint="If you have never used this tab, its tables may be missing: run supabase/migrations/0014_marketing_journal.sql in Supabase first." />;
}

/** "Client: campaign" choices for the lesson form. */
export function useCampaignOptions() {
  const { campaigns, services, clients } = useMarketing();
  return useMemo(() => campaigns.map((c) => {
    const client = campaignChain(c, services, clients).client;
    return { value: c.id, label: client ? `${client.name}: ${c.name}` : c.name };
  }), [campaigns, services, clients]);
}

export function LessonCard({ learning, from, onEdit, index = 0 }: {
  learning: MktLearning; from?: { campaignId: string; clientName: string; campaignName: string }; onEdit: () => void; index?: number;
}) {
  const removeLearning = useMarketing((s) => s.removeLearning);
  const look = LEARNING_TYPE[learning.type];
  return (
    <article className="kx-card" style={{ background: look.hue.pale, animationDelay: `${Math.min(index, 16) * 40}ms` }}>
      <div className="kx-meta">
        <span className="kx-badge" style={{ background: look.hue.color }}>{look.label}</span>
        {learning.repeat && <span className="kx-badge"><Repeat size={14} strokeWidth={2.6} aria-hidden /> Do it again</span>}
      </div>
      <p style={{ fontSize: 18 }}>{learning.lesson}</p>
      {learning.tags.length > 0 && <div className="kx-tags">{learning.tags.map((t) => <span key={t}>{t}</span>)}</div>}
      <footer>
        <small>{from && <Link href={`/marketing-journal/campaign/${from.campaignId}`} className="mk-link">{from.clientName}, {from.campaignName}</Link>}</small>
        <button type="button" className="vb-round" aria-label="Edit lesson" title="Edit" onClick={onEdit}><Pencil size={16} /></button>
        <ConfirmDelete label="Delete lesson" onConfirm={() => void attempt(() => removeLearning(learning.id))} />
      </footer>
    </article>
  );
}
