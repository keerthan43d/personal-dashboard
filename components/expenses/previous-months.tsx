"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { formatMoney } from "@/lib/utils/format";
import type { ExpenseArchive } from "@/lib/db/expenses-repository";
import { useExpensesStore } from "./expenses-store";
import { TxnRow, longDate } from "./transactions";

export function PreviousMonths() {
  const archives = useExpensesStore((s) => s.archives);
  if (!archives.length) return <p className="vb-empty">No finished months yet. When a month ends, or you archive one, it moves here.</p>;
  return <ul className="ex-months">{archives.map((a) => <Month key={a.id} archive={a} />)}</ul>;
}

function Month({ archive: a }: { archive: ExpenseArchive }) {
  const [open, setOpen] = useState(false);
  const removeArchive = useExpensesStore((s) => s.removeArchive);
  return (
    <li className="ex-panel">
      <div className="ex-month">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronDown size={24} aria-hidden />
          <span><b>{a.label}</b><small>{a.txnCount} {a.txnCount === 1 ? "entry" : "entries"}, closed {longDate(a.createdAt.slice(0, 10))}</small></span>
          <span className="ex-month-sums"><span>{formatMoney(a.expenseTotal)} spent</span><span>{formatMoney(a.incomeTotal)} in</span></span>
        </button>
        <ConfirmDelete label={`Delete ${a.label} for good`} onConfirm={() => { removeArchive(a.id).catch(() => toast.error("That month wasn't deleted. Try again.")); }} />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} style={{ overflow: "clip" }}>
            <p className="ex-closing">Closed with {formatMoney(a.bankClosing)} in the bank and {formatMoney(a.cashClosing)} in cash.</p>
            <ul className="ex-day">{a.transactions.map((t, i) => <li key={i}><TxnRow txn={t}><small className="ex-when">{longDate(t.spentAt)}</small></TxnRow></li>)}</ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
