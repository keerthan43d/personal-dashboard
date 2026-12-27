"use client";
import { format, isValid, parseISO, subDays } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Shapes, Wallet } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/kinetic/parts";
import { formatMoney } from "@/lib/utils/format";
import type { ArchivedTxn } from "@/lib/db/expenses-repository";
import { useExpensesStore } from "./expenses-store";
import { ACCOUNTS, CATEGORY_ICONS } from "./constants";

export const longDate = (iso: string) => {
  const d = parseISO(iso);
  return isValid(d) ? format(d, "EEEE, d MMM") : iso;
};

export function TxnRow({ txn, children }: { txn: ArchivedTxn; children?: React.ReactNode }) {
  const income = txn.type === "income";
  const Icon = txn.category ? CATEGORY_ICONS[txn.category] ?? Shapes : Wallet;
  return (
    <>
      <span className="ex-icon" style={{ background: ACCOUNTS[txn.account].hue.color }}><Icon size={19} aria-hidden /></span>
      <span className="ex-name"><b>{txn.description}</b><small>{ACCOUNTS[txn.account].label}{txn.category ? `, ${txn.category.toLowerCase()}` : ""}</small></span>
      <span className="ex-sum" data-in={income}>{income ? "+" : "−"}{formatMoney(txn.amount)}</span>
      {children}
    </>
  );
}

export function Transactions({ today }: { today: string }) {
  const { expenses, removeExpense } = useExpensesStore();
  if (!expenses.length) return <p className="vb-empty">Nothing logged this month. Add the first one above.</p>;

  const days = [...new Set(expenses.map((e) => e.spentAt))].sort().reverse();
  const yesterday = format(subDays(parseISO(today), 1), "yyyy-MM-dd");
  return days.map((day) => {
    const items = expenses.filter((e) => e.spentAt === day);
    const spent = items.reduce((a, e) => (e.type === "expense" ? a + e.amount : a), 0);
    return (
      <section key={day} className="ex-day">
        <header><h3>{day === today ? "Today" : day === yesterday ? "Yesterday" : longDate(day)}</h3>{spent > 0 && <p>{formatMoney(spent)} spent</p>}</header>
        <ul>
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((e) => (
              <motion.li key={e.id} layout="position" initial={{ x: -60, opacity: 0, scale: 0.9 }} animate={{ x: 0, opacity: 1, scale: 1 }} exit={{ x: 160, opacity: 0, rotate: 4 }} transition={{ type: "spring", stiffness: 380, damping: 28 }}>
                <TxnRow txn={e}>
                  <ConfirmDelete label={`Delete ${e.description}`} onConfirm={() => {
                    removeExpense(e.id).catch(() => toast.error("That wasn't deleted. Check your connection and try again."));
                  }} />
                </TxnRow>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>
    );
  });
}
