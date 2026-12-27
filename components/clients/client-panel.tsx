"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArrowUpRight, Check, Plus, Trash2, X } from "lucide-react";
import { Tile } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client, Project, Task } from "@/lib/db/schemas";
import { JobCard } from "./job-card";
import { archiveClient, attempt, closeAllWork, hueOf, isOpen, progressOf } from "./work";

/** Type a job, press Enter, and it is there. The box stays ready for the next one. */
function NewJob({ client }: { client: Client }) {
  const addProject = useClients((s) => s.addProject);
  const [title, setTitle] = useState("");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // Touch keyboards would cover the jobs, so only take the cursor where there is a mouse.
    if (window.matchMedia("(hover: hover)").matches) form.current?.querySelector("input")?.focus({ preventScroll: true });
    form.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const job = title.trim();
    if (!job) return;
    burstFrom(e.currentTarget.querySelector("button")!, PARTY, 16, 0.9);
    setTitle("");
    const ok = await attempt(() => addProject({ clientId: client.id, title: job, status: "active", paymentStatus: "unpaid" }));
    if (!ok) setTitle((now) => now || job); // hand it back so it can be sent again
  }
  return (
    <form ref={form} className="cl-new" onSubmit={add}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} autoComplete="off" aria-label={`New job for ${client.name}`} placeholder={`New job for ${client.name}`} />
      <button type="submit" className="vb-btn" disabled={!title.trim()}><Plus size={20} aria-hidden /> Add job</button>
    </form>
  );
}

/** Everything open for the picked client. */
export function ClientPanel({ client, projects, tasks, today, onEdit, onDelete, onClose }: {
  client: Client; projects: Project[]; tasks: Task[]; today: string; onEdit: (p: Project) => void; onDelete: () => void; onClose: () => void;
}) {
  const open = projects.filter(isOpen);
  return (
    <motion.div className="cl-panel" initial={{ opacity: 0, y: -70, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 280, damping: 22 }}>
      <Tile hue={hueOf(client.id)} level={progressOf(open, tasks)} label={client.name}>
        <header className="cl-head">
          <h2><Link href={`/clients/${client.id}`} title="Hours, deliveries and details">{client.name}<ArrowUpRight size={24} aria-hidden /></Link>{client.company && <small>{client.company}</small>}</h2>
          <button type="button" className="vb-round" aria-label={`Archive ${client.name}`} title="Archive this client" onClick={() => void archiveClient(client)}><Archive size={19} /></button>
          <button type="button" className="vb-round" aria-label={`Delete ${client.name}`} title="Delete this client" onClick={onDelete}><Trash2 size={19} /></button>
          <button type="button" className="vb-round" aria-label={`Close ${client.name}`} title="Close" onClick={onClose}><X size={22} /></button>
        </header>
        <NewJob client={client} />
        <ul className="cl-jobs">
          <AnimatePresence initial={false}>
            {open.map((p) => <JobCard key={p.id} project={p} client={client} tasks={tasks.filter((t) => t.projectId === p.id)} today={today} onEdit={() => onEdit(p)} removable />)}
          </AnimatePresence>
        </ul>
        {!open.length && <p className="cl-none">No open jobs. Type one above to start.</p>}
        {open.length > 1 && (
          <div className="cl-all">
            <p>{open.length} open jobs</p>
            <button type="button" className="vb-btn vb-btn-quiet" onClick={(e) => { burstFrom(e.currentTarget, PARTY, 34, 1.4); void closeAllWork(client); }}><Check size={20} strokeWidth={3} aria-hidden /> Close them all</button>
          </div>
        )}
      </Tile>
    </motion.div>
  );
}
