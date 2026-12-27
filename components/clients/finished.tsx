"use client";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Check, IndianRupee, Trash2, Undo2 } from "lucide-react";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { useClients } from "@/lib/hooks/use-clients";
import { formatMoney } from "@/lib/utils/format";
import type { Client, Project } from "@/lib/db/schemas";
import { PAY_LABEL, attempt, hueOf, isOpen } from "./work";

export type ClosedJob = { client: Client; project: Project };

/** Every closed job, newest first. */
export function closedJobs(clients: Client[], projects: Project[]): ClosedJob[] {
  return projects
    .filter((p) => !isOpen(p))
    .flatMap((project) => { const client = clients.find((c) => c.id === project.clientId); return client ? [{ client, project }] : []; })
    .sort((a, b) => (b.project.completedAt ?? "").localeCompare(a.project.completedAt ?? ""));
}

const rowMotion = {
  layout: "position", initial: { opacity: 0, x: -50 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -160, rotate: -4 },
  transition: { type: "spring", stiffness: 380, damping: 30 },
} as const;

export function ClosedJobs({ rows, searching }: { rows: ClosedJob[]; searching: boolean }) {
  if (!rows.length) return <p className="vb-empty">{searching ? "No closed job matches that search." : "Nothing closed yet. Press “Close job” on a card and it lands here."}</p>;
  const groups = new Map<string, ClosedJob[]>();
  for (const r of rows) {
    const key = r.project.completedAt ? format(parseISO(r.project.completedAt), "MMMM yyyy") : "No closing date";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups].map(([month, list]) => (
    <section key={month} className="cl-month">
      <h2>{month}</h2>
      <ul><AnimatePresence initial={false} mode="popLayout">{list.map((r) => <JobRow key={r.project.id} {...r} />)}</AnimatePresence></ul>
    </section>
  ));
}

export function JobRow({ client, project }: ClosedJob) {
  const { editProject, reopenProject } = useClients();
  return (
    <motion.li {...rowMotion}>
      <span className="cl-badge" style={{ background: hueOf(client.id).color }}><Check size={20} strokeWidth={3} aria-hidden /></span>
      <span className="cl-name">
        <b>{project.title}</b>
        <small><Link href={`/clients/${client.id}`}>{client.name}</Link>{project.completedAt && `, ${format(parseISO(project.completedAt), "d MMM")}`}</small>
      </span>
      {!!project.paymentAmount && <span className="cl-sum">{formatMoney(project.paymentAmount, client.currency)}<small>{PAY_LABEL[project.paymentStatus]}</small></span>}
      <span className="cl-row-go">
        {!!project.paymentAmount && project.paymentStatus !== "paid" && (
          <button type="button" className="vb-btn vb-btn-light" onClick={(e) => { burstFrom(e.currentTarget, PARTY, 22, 1); void attempt(() => editProject(project.id, { paymentStatus: "paid" })); }}><IndianRupee size={17} aria-hidden /> Mark paid</button>
        )}
        <button type="button" className="vb-btn vb-btn-quiet" onClick={() => void attempt(() => reopenProject(project.id))}><Undo2 size={17} aria-hidden /> Reopen</button>
      </span>
    </motion.li>
  );
}

export function ArchivedClients({ clients, projects, searching, onDelete }: { clients: Client[]; projects: Project[]; searching: boolean; onDelete: (c: Client) => void }) {
  const editClient = useClients((s) => s.editClient);
  if (!clients.length) return <p className="vb-empty">{searching ? "No archived client matches that search." : "Nobody is archived. Archive a client you’ve stopped working with and they wait here."}</p>;
  return (
    <section className="cl-month">
      <ul>
        <AnimatePresence initial={false} mode="popLayout">
          {clients.map((c) => {
            const own = projects.filter((p) => p.clientId === c.id);
            const open = own.filter(isOpen).length;
            return (
              <motion.li key={c.id} {...rowMotion}>
                <span className="cl-badge" style={{ background: hueOf(c.id).color }}><Archive size={18} aria-hidden /></span>
                <span className="cl-name"><b>{c.name}</b><small><Link href={`/clients/${c.id}`}>{own.length ? `${own.length} ${own.length === 1 ? "job" : "jobs"}` : "No jobs"}</Link>{open > 0 && `, ${open} still open`}</small></span>
                <span className="cl-row-go"><button type="button" className="vb-btn vb-btn-quiet" onClick={() => void attempt(() => editClient(c.id, { status: "active" }))}><Undo2 size={17} aria-hidden /> Bring back</button><button type="button" className="vb-round" aria-label={`Delete ${c.name}`} title="Delete this client" onClick={() => onDelete(c)}><Trash2 size={18} /></button></span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </section>
  );
}
