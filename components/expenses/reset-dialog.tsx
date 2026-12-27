"use client";
import { useEffect, useRef, useState } from "react";
import { Archive, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { useExpensesStore } from "./expenses-store";

/** Mount only while open. */
export function ResetDialog({ onClose }: { onClose: () => void }) {
  const { resetMonth, hardReset } = useExpensesStore();
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onClose();
    } catch {
      toast.error("The reset didn't finish. Check your connection and try again.");
      setBusy(false);
    }
  }
  function wipe() {
    clearTimeout(timer.current);
    if (armed) { run(hardReset, "This month was deleted. Balances are ₹0."); return; }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 4000);
  }
  return (
    <Sheet open onClose={onClose} title="Start fresh" hue={HUES.coral}>
      <div className="vb-sheet-body ex-reset">
        <section className="vb-form" data-full="true">
          <h3>Archive this month</h3>
          <p>Moves this month to Previous, then sets both balances and the list to zero. You can still open it there.</p>
          <button type="button" className="vb-btn" disabled={busy} onClick={() => run(resetMonth, "Month archived. Balances are ₹0.")}><Archive size={19} aria-hidden /> Archive and reset</button>
        </section>
        <section className="vb-form" data-full="true">
          <h3>Delete this month</h3>
          <p>Deletes this month&apos;s entries without keeping a copy and sets both balances to zero. This can&apos;t be undone.</p>
          <button type="button" className={`vb-btn${armed ? "" : " vb-btn-quiet"}`} disabled={busy} onClick={wipe}><Trash2 size={19} aria-hidden /> {armed ? "Tap again to delete for good" : "Delete this month"}</button>
        </section>
      </div>
    </Sheet>
  );
}
