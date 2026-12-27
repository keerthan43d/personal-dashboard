"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { Food, FoodEntryInput, FoodEntry, FoodSlot, Meal, MealItem, Settings } from "@/lib/db/fight-camp-repository";
import { ConfirmDelete, NumField, Pills, Rolling, Tile, TileHead } from "@/components/kinetic/parts";
import { FieldGroup, Sheet, TextField } from "@/components/kinetic/sheet";
import { burstFrom } from "@/components/kinetic/fx";
import { HUES, PARTY } from "@/components/kinetic/hues";
import { Bar } from "./bits";

const SLOTS: { value: FoodSlot; label: string }[] = [{ value: "breakfast", label: "Breakfast" }, { value: "lunch", label: "Lunch" }, { value: "snack", label: "Snack" }, { value: "dinner", label: "Dinner" }];
const r1 = (n: number) => Math.round(n * 10) / 10;
const total = (list: { kcal: number; protein: number; carbs: number; fat: number }[], k: "kcal" | "protein" | "carbs" | "fat") => Math.round(list.reduce((s, e) => s + e[k], 0));

type Props = {
  date: string; foods: Food[]; meals: Meal[]; entries: FoodEntry[]; settings: Settings; busy: boolean;
  onAdd: (e: FoodEntryInput) => Promise<boolean>;
  onLogMeal: (m: Meal) => Promise<boolean>;
  onCreateMeal: (name: string, items: MealItem[], slot: FoodSlot) => Promise<boolean>;
};

export function FoodTile({ onDelete, ...props }: Props & { onDelete: (id: string) => void }) {
  const { entries, meals, settings: s, busy, onLogMeal } = props;
  const [adding, setAdding] = useState(false);
  const protein = total(entries, "protein");
  const others = [["Calories", total(entries, "kcal"), s.kcalTarget, ""], ["Carbs", total(entries, "carbs"), s.carbsTarget, " g"], ["Fat", total(entries, "fat"), s.fatTarget, " g"]] as const;
  return (
    <Tile hue={HUES.green} level={s.proteinTarget ? protein / s.proteinTarget : 0} label="Food">
      <TileHead title="Food"><button type="button" className="vb-btn" onClick={() => setAdding(true)}><Plus size={20} aria-hidden /> Add food</button></TileHead>
      <p className="vb-big"><Rolling text={`${protein} g`} /><em>of {s.proteinTarget} g protein</em></p>
      <div className="fc-bars">{others.map(([name, value, target, unit]) => <Bar key={name} value={target ? value / target : 0} right={`${value.toLocaleString("en-IN")} of ${target.toLocaleString("en-IN")}${unit}`}>{name}</Bar>)}</div>
      {meals.length > 0 && (
        <div className="fc-meals" role="group" aria-label="Log a saved meal">
          {meals.map((m) => <button key={m.id} type="button" disabled={busy} title={`${total(m.items, "kcal")} calories, ${total(m.items, "protein")} g protein`} onClick={async (e) => { const el = e.currentTarget; if (await onLogMeal(m)) burstFrom(el, PARTY, 16, 0.9); }}><Plus size={16} aria-hidden /> {m.name}</button>)}
        </div>
      )}
      <ul className="fc-foods">
        <AnimatePresence initial={false}>
          {entries.map((e) => (
            <motion.li key={e.id} initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 90 }} transition={{ type: "spring", stiffness: 340, damping: 26 }}>
              <span><b>{e.label}</b><small>{e.slot.charAt(0).toUpperCase() + e.slot.slice(1)}, {Math.round(e.kcal)} calories, {Math.round(e.protein)} g protein</small></span>
              <ConfirmDelete label={`Delete ${e.label}`} onConfirm={() => onDelete(e.id)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!entries.length && <p>Nothing eaten yet, or nothing logged.</p>}
      {adding && <FoodSheet {...props} onClose={() => setAdding(false)} />}
    </Tile>
  );
}

function FoodSheet({ date, foods, entries, busy, onAdd, onCreateMeal, onClose }: Props & { onClose: () => void }) {
  const [slot, setSlot] = useState<FoodSlot>(() => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snack" : "dinner"; });
  const [search, setSearch] = useState("");
  const [amount, setAmount] = useState(1);
  const [own, setOwn] = useState({ label: "", kcal: 0, protein: 0 });
  const [mealName, setMealName] = useState("");
  const q = search.trim().toLowerCase();
  const matches = foods.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 6);
  const times = amount || 1;

  async function add(f: Food, el: Element) {
    const ok = await onAdd({
      date, slot, label: `${times !== 1 ? `${times}× ` : ""}${f.name}${f.serving ? ` (${f.serving})` : ""}`,
      kcal: r1(f.kcal * times), protein: r1(f.protein * times), carbs: r1(f.carbs * times), fat: r1(f.fat * times), sort: entries.length,
    });
    if (ok) { burstFrom(el, PARTY, 16, 0.9); setSearch(""); setAmount(1); }
  }
  async function addOwn(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !own.label.trim()) return;
    if (await onAdd({ date, slot, label: own.label.trim(), kcal: own.kcal, protein: own.protein, carbs: 0, fat: 0, sort: entries.length })) setOwn({ label: "", kcal: 0, protein: 0 });
  }
  async function saveMeal(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !mealName.trim()) return;
    if (await onCreateMeal(mealName.trim(), entries.map((x) => ({ name: x.label, qty: 1, kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat })), slot)) setMealName("");
  }
  return (
    <Sheet open onClose={onClose} title="Add food" hue={HUES.green}>
      <div className="vb-sheet-form">
        <div className="vb-sheet-body">
          <div data-full="true"><Pills ink label="Meal" value={slot} options={SLOTS} onChange={setSlot} /></div>
          <TextField label="Find a food" placeholder="Eggs" value={search} onChange={setSearch} />
          <NumField label="Servings" max={50} value={amount} onChange={setAmount} />
          <ul className="fc-results" data-full="true">
            {matches.map((f) => <li key={f.id}><button type="button" disabled={busy} onClick={(e) => add(f, e.currentTarget)}><b>{f.name} {f.serving && <small>{f.serving}</small>}</b><span>{Math.round(f.kcal * times)} calories, {r1(f.protein * times)} g protein</span></button></li>)}
            {!matches.length && <li><p>{foods.length ? "No match. Add it yourself below." : "Your food list is empty. Add food yourself below."}</p></li>}
          </ul>
          <form className="fc-own" data-full="true" onSubmit={addOwn}>
            <TextField full label="Or type what you ate" value={own.label} onChange={(label) => setOwn({ ...own, label })} />
            <NumField label="Calories" max={10000} value={own.kcal} onChange={(kcal) => setOwn({ ...own, kcal })} />
            <NumField label="Protein" suffix="g" max={1000} value={own.protein} onChange={(protein) => setOwn({ ...own, protein })} />
            <button type="submit" className="vb-btn" disabled={busy || !own.label.trim()}>Add</button>
          </form>
          {entries.length > 0 && (
            <FieldGroup full label="Save this day's food as one meal">
              <form className="fc-row" onSubmit={saveMeal}><input aria-label="Meal name" placeholder="Training day" value={mealName} onChange={(e) => setMealName(e.target.value)} /><button type="submit" className="vb-btn" disabled={busy || !mealName.trim()}>Save meal</button></form>
            </FieldGroup>
          )}
        </div>
        <footer><button type="button" className="vb-btn" onClick={onClose}>Done</button></footer>
      </div>
    </Sheet>
  );
}
