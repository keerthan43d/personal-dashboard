"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArrowLeft, Check, ExternalLink, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { ConfirmDelete, Pills, Rolling } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { ClientDialog } from "@/components/clients/client-dialog";
import { DeleteClient } from "@/components/clients/delete-client";
import { DeliverableDialog } from "@/components/clients/deliverable-dialog";
import { JobRow } from "@/components/clients/finished";
import { JobCard } from "@/components/clients/job-card";
import { LogHoursDialog } from "@/components/clients/log-hours-dialog";
import { ProjectDialog } from "@/components/clients/project-dialog";
import { archiveClient, attempt, closeAllWork, hueOf, isHere, isOpen, toCollect } from "@/components/clients/work";
import { useClients } from "@/lib/hooks/use-clients";
import { fmt } from "@/lib/utils/date";
import { DELIVERABLE_TYPE_LABELS, formatHours, formatMoney } from "@/lib/utils/format";
import type { Project } from "@/lib/db/schemas";
import "@/components/clients/clients.css";

type View = "work" | "time" | "delivered";
type Dialog = { kind: "client" | "work" | "hours" | "delivery" | "delete" } | { kind: "edit"; project: Project };

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const today = useToday();
  const { clients, projects, tasks, timeLogs, deliverables, loadClient, editClient, removeTimeLog, removeDeliverable } = useClients();
  const [state, setState] = useState<{ id: string; failed?: boolean } | null>(null);
  const [view, setView] = useState<View>("work");
  const [dialog, setDialog] = useState<Dialog | null>(null);

  useEffect(() => {
    let live = true;
    loadClient(id).then(() => live && setState({ id }), (e) => { console.error("[Clients] load error:", e); if (live) setState({ id, failed: true }); });
    return () => { live = false; };
  }, [id, loadClient]);

  const client = clients.find((c) => c.id === id);
  const ready = state?.id === id && !state.failed;
  if (!ready || !client) {
    return (
      <KineticPage title="Client">
        <div className="vb-empty">
          <p>{state?.id !== id ? "Getting this client." : state.failed ? "This client didn't load. Check your connection and refresh." : "This client doesn't exist any more."}</p>
          <Link href="/clients" className="vb-btn vb-btn-light" style={{ marginTop: 14 }}><ArrowLeft size={18} aria-hidden /> All clients</Link>
        </div>
      </KineticPage>
    );
  }

  const open = projects.filter(isOpen);
  const done = projects.filter((p) => !isOpen(p)).sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const hours = timeLogs.reduce((s, l) => s + l.hours, 0);
  const owed = toCollect(projects, clients);
  const hue = hueOf(client.id);
  const close = () => setDialog(null);
  const titleOf = (pid?: string) => projects.find((p) => p.id === pid)?.title;

  return (
    <KineticPage title="Clients" subtitle={client.name}>
      <Link href="/clients" className="cl-back"><ArrowLeft size={18} aria-hidden /> All clients</Link>
      <section className="cl-who" style={{ background: hue.color }}>
        <h1>{client.name}</h1>
        {(client.company || client.email) && <p>{client.company}{client.company && client.email && ", "}{client.email && <a href={`mailto:${client.email}`}>{client.email}</a>}</p>}
        {client.notes && <p>{client.notes}</p>}
        <div className="cl-facts">
          <p><Rolling text={String(open.length)} /><span>open</span></p>
          <p><Rolling text={String(done.length)} /><span>closed</span></p>
          <p><b>{hours ? formatHours(hours) : "0h"}</b><span>logged</span></p>
          {owed && <p><b>{owed}</b><span>not fully paid</span></p>}
        </div>
        <div className="cl-go">
          {isHere(client)
            ? <button type="button" className="vb-btn" onClick={() => void archiveClient(client)}><Archive size={18} aria-hidden /> Archive</button>
            : <button type="button" className="vb-btn" onClick={() => void attempt(() => editClient(id, { status: "active" }))}><Undo2 size={18} aria-hidden /> Bring back</button>}
          {open.length > 1 && <button type="button" className="vb-btn vb-btn-quiet" onClick={(e) => { burstFrom(e.currentTarget, PARTY, 34, 1.4); void closeAllWork(client); }}><Check size={20} strokeWidth={3} aria-hidden /> Close all jobs</button>}
          <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setDialog({ kind: "client" })}><Pencil size={17} aria-hidden /> Edit</button>
          <button type="button" className="vb-round" aria-label={`Delete ${client.name}`} title="Delete client" onClick={() => setDialog({ kind: "delete" })}><Trash2 size={19} /></button>
        </div>
      </section>

      <div className="cl-bar">
        <Pills label="Show" value={view} onChange={setView} color={hue.color} options={[
          { value: "work", label: "Jobs", count: projects.length },
          { value: "time", label: "Time", count: timeLogs.length },
          { value: "delivered", label: "Delivered", count: deliverables.length },
        ]} />
        <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog({ kind: view === "work" ? "work" : view === "time" ? "hours" : "delivery" })}>
          <Plus size={19} aria-hidden /> {view === "work" ? "Add job" : view === "time" ? "Log hours" : "Add a delivery"}
        </button>
      </div>

      {view === "work" && (
        <>
          {!projects.length && <p className="vb-empty">No jobs yet for {client.name}.</p>}
          <ul className="vb-grid cl-solo" style={{ color: "#16121f" }}>
            <AnimatePresence initial={false} mode="popLayout">
              {open.map((p) => <JobCard key={p.id} project={p} client={client} tasks={tasks.filter((t) => t.projectId === p.id)} today={today} onEdit={() => setDialog({ kind: "edit", project: p })} removable />)}
            </AnimatePresence>
          </ul>
          {done.length > 0 && <section className="cl-month"><h2>Closed</h2><ul><AnimatePresence initial={false}>{done.map((p) => <JobRow key={p.id} client={client} project={p} />)}</AnimatePresence></ul></section>}
        </>
      )}

      {view === "time" && (
        <section className="cl-month">
          {!timeLogs.length && <p className="vb-empty">No hours logged yet.</p>}
          <ul>
            <AnimatePresence initial={false}>
              {[...timeLogs].sort((a, b) => b.date.localeCompare(a.date)).map((l) => (
                <motion.li key={l.id} exit={{ opacity: 0, x: 120 }}>
                  <span className="cl-hours">{formatHours(l.hours)}</span>
                  <span className="cl-name"><b>{l.description ?? titleOf(l.projectId) ?? "General work"}</b><small>{fmt.date(l.date)}{l.description && titleOf(l.projectId) ? `, ${titleOf(l.projectId)}` : ""}</small></span>
                  <ConfirmDelete label={`Delete ${formatHours(l.hours)} on ${fmt.date(l.date)}`} onConfirm={() => void attempt(() => removeTimeLog(l.id))} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {hours > 0 && <p className="cl-total"><b>{formatHours(hours)}</b> in total{client.hourlyRate ? `, worth ${formatMoney(hours * client.hourlyRate, client.currency)} at your hourly rate` : ""}</p>}
        </section>
      )}

      {view === "delivered" && (
        <section className="cl-month">
          {!deliverables.length && <p className="vb-empty">Nothing delivered yet.</p>}
          <ul>
            <AnimatePresence initial={false}>
              {deliverables.map((d) => (
                <motion.li key={d.id} exit={{ opacity: 0, x: 120 }}>
                  <span className="cl-badge" style={{ background: hue.color }}><Check size={20} strokeWidth={3} aria-hidden /></span>
                  <span className="cl-name"><b>{d.title}</b><small>{DELIVERABLE_TYPE_LABELS[d.type]}, {fmt.date(d.deliveredAt)}{titleOf(d.projectId) ? `, ${titleOf(d.projectId)}` : ""}</small>{d.notes && <small>{d.notes}</small>}</span>
                  {d.url && <a className="vb-round" href={d.url} target="_blank" rel="noreferrer" aria-label={`Open ${d.title}`} title="Open link"><ExternalLink size={18} /></a>}
                  <ConfirmDelete label={`Delete ${d.title}`} onConfirm={() => void attempt(() => removeDeliverable(d.id))} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      {dialog?.kind === "client" && <ClientDialog existing={client} onClose={close} />}
      {dialog?.kind === "work" && <ProjectDialog client={client} onClose={close} />}
      {dialog?.kind === "edit" && <ProjectDialog client={client} existing={dialog.project} onClose={close} />}
      {dialog?.kind === "hours" && <LogHoursDialog client={client} projects={projects} today={today} onClose={close} />}
      {dialog?.kind === "delivery" && <DeliverableDialog client={client} projects={projects} today={today} onClose={close} />}
      {dialog?.kind === "delete" && <DeleteClient client={client} onClose={close} onDeleted={() => router.push("/clients")} />}
    </KineticPage>
  );
}
