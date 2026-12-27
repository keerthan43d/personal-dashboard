import { Bus, Clapperboard, HeartPulse, PlugZap, ShoppingBag, Shapes, Utensils, type LucideIcon } from "lucide-react";
import { HUES } from "@/components/kinetic/hues";
import type { ExpenseAccount } from "@/lib/db/expenses-repository";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Health",
  "Entertainment",
  "Utilities",
  "Other",
] as const;

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: Utensils,
  Transport: Bus,
  Shopping: ShoppingBag,
  Health: HeartPulse,
  Entertainment: Clapperboard,
  Utilities: PlugZap,
  Other: Shapes,
};

export const ACCOUNTS: Record<ExpenseAccount, { label: string; hue: { color: string; pale: string } }> = {
  bank: { label: "Bank", hue: HUES.marigold },
  cash: { label: "Cash", hue: HUES.green },
};
