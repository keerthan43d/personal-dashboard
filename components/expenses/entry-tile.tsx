"use client";
import { useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Chip, NumField, Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { TextField } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { emitFx } from "@/components/kinetic/fx";
import { formatMoney } from "@/lib/utils/format";
import type { ExpenseAccount, TxType } from "@/lib/db/expenses-repository";
import { useExpensesStore } from "./expenses-store";
import { ACCOUNTS, CATEGORY_ICONS, EXPENSE_CATEGORIES } from "./constants";

/** Log money out or in. The tile fills with the share of this period's money already spent. */
export function EntryTile({ account, today, spent, drained }: { account: ExpenseAccount; today: string; spent: number; drained: number }) {
  const addExpense = useExpensesStore((s) => s.addExpense);
  const [amount, setAmount] = useState(0);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [picked, setPicked] = useState<string | null>(null); // null follows today
  const [saving, setSaving] = useState<TxType | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const spentAt = picked ?? today;
  const valid = amount > 0 && !!description.trim() && !!spentAt;

  async function submit(type: TxType) {
    if (!valid || saving) return;
    setSaving(type);
    try {
      await addExpense({ amount, description: description.trim(), account, category: category || null, type, spentAt });
      if (type === "income") emitFx("hit", { title: `+${formatMoney(amount)}`, line: `Into ${account === "bank" ? "the bank" : "cash"}`, color: ACCOUNTS[account].hue.color });
      setAmount(0);
      setDescription("");
      setCategory("");
      setPicked(null);
      form.current?.querySelector("input")?.focus({ preventScroll: true });
    } catch (e) {
      console.error("[Expenses] add error:", e);
      toast.error("That wasn't saved. Check your connection and try again.");
    } finally {
      setSaving(null);
    }
  }

  const name = ACCOUNTS[account].label.toLowerCase();
  return (
    <Tile hue={HUES.coral} level={drained} wide label="Add money in or out">
      <TileHead title="Money out, money in"><p><Rolling text={formatMoney(spent)} /> spent this month</p></TileHead>
      <form ref={form} className="vb-form ex-form" onSubmit={(e) => { e.preventDefault(); submit("expense"); }}>
        <div className="ex-big">
          <NumField label="Amount" prefix="₹" value={amount} max={1e10} onChange={setAmount} />
          <div className="vb-chips">
            {[100, 500, 2000].map((n) => <Chip key={n} label={`+${n.toLocaleString("en-IN")}`} color={HUES.coral.color} onClick={() => setAmount((v) => v + n)} />)}
          </div>
        </div>
        <div className="ex-what">
          <TextField label="What was it for?" value={description} onChange={setDescription} maxLength={200} />
          <TextField label="Date" type="date" value={spentAt} onChange={setPicked} required />
        </div>
        <div className="ex-cats" role="group" aria-label="Category, optional">
          {EXPENSE_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            return <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(category === c ? "" : c)}><Icon size={20} aria-hidden />{c}</button>;
          })}
        </div>
        <div className="ex-go">
          <button type="submit" className="vb-btn" disabled={!valid || !!saving}><ArrowUpRight size={20} aria-hidden />{saving === "expense" ? "Saving" : `Spent from ${name}`}</button>
          <button type="button" className="vb-btn vb-btn-light" disabled={!valid || !!saving} onClick={() => submit("income")}><ArrowDownLeft size={20} aria-hidden />{saving === "income" ? "Saving" : `Got paid into ${name}`}</button>
        </div>
      </form>
    </Tile>
  );
}
