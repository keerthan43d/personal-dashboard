"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Pencil, Plus } from "lucide-react";
import { ConfirmDelete, Tick } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { useClients } from "@/lib/hooks/use-clients";
import { formatMoney } from "@/lib/utils/format";
import type { Client, Project, Task } from "@/lib/db/schemas";
import { PAY_LABEL, attempt, dueText, closeWork } from "./work";

const STATE: Partial<Record<Project["status"], string>> = { blocked: "On hold", review: "In review" };

/** One open piece of work: tick its tasks, then close it. */
export function JobCard({ project, client, tasks, today, onEdit, removable }: {
  project: Project; client: Client; tasks: Task[]; today: string; onEdit: () => void; removable?: boolean;
}) {
  const { toggleTask, addTask, removeTask, removeProject } = useClients();
  const [stamped, setStamped] = useState(false);
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const due = project.deadline ? dueText(project.deadline, today) : null;

  async function done(e: React.MouseEvent) {
    burstFrom(e.currentTarget, PARTY, 34, 1.4);
    setStamped(true);
    if (!(await closeWork(project, client))) setStamped(false);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || adding) return;
    setAdding(true);
    if (await attempt(() => addTask({ projectId: project.id, clientId: client.id, title: title.trim(), done: false }))) setTitle("");
    setAdding(false);
  }

  return (
    <motion.li className="cl-job" layout="position" exit={{ x: 220, rotate: 7, opacity: 0, transition: { delay: 0.55, duration: 0.35, ease: "easeIn" } }}>
      <header>
        <div>
          <h3>{project.title}</h3>
          {project.description && <p>{project.description}</p>}
          <p className="cl-meta">
            {STATE[project.status] && <b>{STATE[project.status]}</b>}
            {due && <span data-late={due.late}>{due.text}</span>}
            {!!project.paymentAmount && <span>{formatMoney(project.paymentAmount, client.currency)}, {PAY_LABEL[project.paymentStatus]}</span>}
          </p>
        </div>
        <button type="button" className="vb-round" aria-label={`Edit ${project.title}`} title="Edit" onClick={onEdit}><Pencil size={17} /></button>
        {removable && <ConfirmDelete label={`Delete ${project.title}`} onConfirm={() => void attempt(() => removeProject(project.id))} />}
      </header>

      <ul className="cl-tasks">
        <AnimatePresence initial={false}>
          {tasks.map((t) => (
            <motion.li key={t.id} data-done={t.done} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
              <Tick done={t.done} label={t.title} onClick={(e) => { if (!t.done) burstFrom(e.currentTarget, PARTY, 10, 0.7); void attempt(() => toggleTask(t.id, !t.done)); }} />
              <span>{t.title}</span>
              <ConfirmDelete label={`Delete ${t.title}`} onConfirm={() => void attempt(() => removeTask(t.id))} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <form className="cl-add" onSubmit={add}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a step" aria-label={`Add a step to ${project.title}`} maxLength={200} />
        <button type="submit" className="vb-round" aria-label="Add step" disabled={!title.trim() || adding}><Plus size={20} /></button>
      </form>
      <button type="button" className="vb-btn cl-done" disabled={stamped} onClick={done}><Check size={21} strokeWidth={3} aria-hidden /> Close job</button>

      {stamped && (
        <motion.span className="cl-stamp" aria-hidden initial={{ scale: 3.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -11, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 22 }}>Done</motion.span>
      )}
    </motion.li>
  );
}
