"use client";
import { useState } from "react";
import { Sheet } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { useClients } from "@/lib/hooks/use-clients";
import type { Client } from "@/lib/db/schemas";
import { attempt } from "./work";

/** Asks before deleting a client for good. Mount only while open. */
export function DeleteClient({ client, onClose, onDeleted }: { client: Client; onClose: () => void; onDeleted?: () => void }) {
  const removeClient = useClients((s) => s.removeClient);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    setDeleting(true);
    if (await attempt(() => removeClient(client.id))) (onDeleted ?? onClose)();
    else setDeleting(false);
  }
  return (
    <Sheet open onClose={onClose} title={`Delete ${client.name}?`} hue={HUES.coral}>
      <div className="vb-sheet-body"><p data-full="true">This removes the client with all their jobs, steps, hours and deliveries. It can&apos;t be undone. To keep the history, archive them instead.</p></div>
      <footer>
        <button type="button" className="vb-btn vb-btn-quiet" onClick={onClose}>Keep client</button>
        <button type="button" className="vb-btn" disabled={deleting} onClick={remove}>{deleting ? "Deleting" : "Delete for good"}</button>
      </footer>
    </Sheet>
  );
}
