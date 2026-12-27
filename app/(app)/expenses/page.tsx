"use client";
import { useEffect, useState } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { KineticPage, useToday } from "@/components/kinetic/page";
import { Pills, Rolling } from "@/components/kinetic/parts";
import { EditBalanceDialog } from "@/components/expenses/edit-balance-dialog";
import { EntryTile } from "@/components/expenses/entry-tile";
import { useExpensesStore } from "@/components/expenses/expenses-store";
import { PeriodView } from "@/components/expenses/period-view";
import { PreviousMonths } from "@/components/expenses/previous-months";
import { ResetDialog } from "@/components/expenses/reset-dialog";
import { Transactions } from "@/components/expenses/transactions";
import { Vessels } from "@/components/expenses/vessels";
import type { ExpenseAccount } from "@/lib/db/expenses-repository";
import { formatMoney } from "@/lib/utils/format";
import "@/components/expenses/expenses.css";

type View = "daily" | "weekly" | "monthly" | "previous";
const VIEWS: { value: View; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "previous", label: "Previous" },
];

export default function ExpensesPage() {
  const { load, loaded, balance, expenses } = useExpensesStore();
  const today = useToday();
  const [view, setView] = useState<View>("daily");
  const [account, setAccount] = useState<ExpenseAccount>("bank");
  const [dialog, setDialog] = useState<"balance" | "reset" | null>(null);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const total = balance ? balance.bank + balance.cash : 0;
  const spent = expenses.reduce((a, e) => (e.type === "expense" ? a + e.amount : a), 0);

  return (
    <KineticPage title="Expenses">
      <section className="ex-hero">
        <h1><Rolling text={formatMoney(total)} /><span>in bank and cash</span></h1>
        {balance && (
          <div className="vb-line">
            <button type="button" className="vb-btn vb-btn-light" onClick={() => setDialog("balance")}><Pencil size={18} aria-hidden /> Set balances</button>
            <button type="button" className="vb-btn vb-btn-quiet" onClick={() => setDialog("reset")}><RotateCcw size={18} aria-hidden /> Start fresh</button>
          </div>
        )}
      </section>

      {!loaded && <p className="vb-empty">Counting your money.</p>}
      {loaded && !balance && (
        <div className="vb-empty">
          <p>Your balances didn&apos;t load, so nothing can be added yet.</p>
          <button type="button" className="vb-btn vb-btn-light" onClick={load} style={{ marginTop: 14 }}>Try again</button>
        </div>
      )}
      {balance && (
        <>
          <div className="vb-grid">
            <Vessels balance={balance} account={account} onPick={setAccount} />
            <EntryTile account={account} today={today} spent={spent} drained={spent > 0 ? spent / (spent + Math.max(0, total)) : 0} />
          </div>
          <div className="ex-views"><Pills label="View" value={view} options={VIEWS} onChange={setView} /></div>
          {view === "daily" && <Transactions today={today} />}
          {(view === "weekly" || view === "monthly") && <PeriodView key={view} kind={view} today={today} />}
          {view === "previous" && <PreviousMonths />}
        </>
      )}

      {dialog === "balance" && balance && <EditBalanceDialog balance={balance} onClose={() => setDialog(null)} />}
      {dialog === "reset" && <ResetDialog onClose={() => setDialog(null)} />}
    </KineticPage>
  );
}
