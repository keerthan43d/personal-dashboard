"use client";
import { useEffect, useRef } from "react";
import { Coins, Landmark } from "lucide-react";
import { Rolling, Tile } from "@/components/kinetic/parts";
import { burstFrom } from "@/components/kinetic/fx";
import { formatMoney } from "@/lib/utils/format";
import type { ExpenseAccount, MoneyBalance } from "@/lib/db/expenses-repository";
import { ACCOUNTS } from "./constants";

const ICONS = { bank: Landmark, cash: Coins };

/** Bank and Cash as two vessels. The one you tap is the one you pay from. */
export function Vessels({ balance, account, onPick }: { balance: MoneyBalance; account: ExpenseAccount; onPick: (a: ExpenseAccount) => void }) {
  return (["bank", "cash"] as const).map((a) => (
    <Vessel key={a} account={a} amount={balance[a]} total={Math.max(0, balance.bank) + Math.max(0, balance.cash)} picked={account === a} onPick={() => onPick(a)} />
  ));
}

function Vessel({ account, amount, total, picked, onPick }: { account: ExpenseAccount; amount: number; total: number; picked: boolean; onPick: () => void }) {
  const { label, hue } = ACCOUNTS[account];
  const Icon = ICONS[account];
  const icon = useRef<HTMLSpanElement>(null);
  const before = useRef(amount);
  useEffect(() => {
    if (before.current !== amount && icon.current) burstFrom(icon.current, [hue.color, hue.pale, "#ffffff"], amount > before.current ? 34 : 16, amount > before.current ? 1.5 : 0.8);
    before.current = amount;
  }, [amount, hue]);
  const share = total > 0 ? Math.max(0, amount) / total : 0;
  return (
    <Tile hue={hue} level={share * 0.92} label={`${label} balance`} className="ex-vessel">
      <button type="button" aria-pressed={picked} onClick={onPick} aria-label={`Use ${label.toLowerCase()}, ${formatMoney(amount)}`}>
        <span className="vb-line"><span ref={icon} className="ex-icon"><Icon size={22} aria-hidden /></span><b>{label}</b></span>
        <span className="ex-amount"><Rolling text={formatMoney(amount)} /></span>
        <span className="ex-pick">{picked ? `Using ${label.toLowerCase()}` : `Tap to use ${label.toLowerCase()}`}</span>
      </button>
    </Tile>
  );
}
