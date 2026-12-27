"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetForm, TextField } from "@/components/kinetic/sheet";
import type { MoneyBalance } from "@/lib/db/expenses-repository";
import { useExpensesStore } from "./expenses-store";

/** Mount only while open, so the fields start from the current balances. */
export function EditBalanceDialog({ balance, onClose }: { balance: MoneyBalance; onClose: () => void }) {
  const updateBalance = useExpensesStore((s) => s.updateBalance);
  const [bank, setBank] = useState(String(balance.bank));
  const [cash, setCash] = useState(String(balance.cash));
  const [saving, setSaving] = useState(false);
  const valid = [bank, cash].every((v) => v.trim() !== "" && Number.isFinite(Number(v)));

  async function save() {
    setSaving(true);
    try {
      await updateBalance({ bank: Number(bank), cash: Number(cash) });
      onClose();
    } catch {
      toast.error("Balances weren't saved. Check your connection and try again.");
      setSaving(false);
    }
  }
  return (
    <Sheet open onClose={onClose} title="Set balances">
      <SheetForm onSubmit={save} onCancel={onClose} submit="Save balances" saving={saving} disabled={!valid}>
        <TextField label="In the bank (₹)" type="number" step="any" inputMode="decimal" value={bank} onChange={setBank} />
        <TextField label="In cash (₹)" type="number" step="any" inputMode="decimal" value={cash} onChange={setCash} />
      </SheetForm>
    </Sheet>
  );
}
