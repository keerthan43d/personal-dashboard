"use client";
import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { TextField } from "@/components/kinetic/sheet";
import { burstFrom } from "@/components/kinetic/fx";
import { PARTY } from "@/components/kinetic/hues";
import { useClients } from "@/lib/hooks/use-clients";
import { attempt, isHere } from "./work";

/** Hangs up a new client, with a first job if there is one. A known name opens that client instead. */
export function AddClient({ onDone }: { onDone: (id: string, isNew: boolean) => void }) {
  const { clients, addClient, addProject, editClient } = useClients();
  const [client, setClient] = useState("");
  const [work, setWork] = useState("");
  const [saving, setSaving] = useState(false);
  const list = useId();

  const name = client.trim();
  const title = work.trim();
  const matches = clients.filter((c) => c.name.trim().toLowerCase() === name.toLowerCase());
  const known = matches.find(isHere) ?? matches[0];

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name || saving) return;
    const button = e.currentTarget.querySelector("button[type=submit]");
    setSaving(true);
    let id = "";
    const ok = await attempt(async () => {
      const owner = known ?? (await addClient({ name, status: "active", currency: "INR" }));
      id = owner.id;
      if (!isHere(owner)) await editClient(owner.id, { status: "active" });
      if (title) await addProject({ clientId: owner.id, title, status: "active", paymentStatus: "unpaid" });
    });
    setSaving(false);
    if (!ok) return;
    if (button) burstFrom(button, PARTY, 24, 1.1);
    setClient(""); setWork("");
    onDone(id, !known || !isHere(known));
  }

  return (
    <form className="cl-quick" onSubmit={add} aria-label="Add a client">
      <TextField full label="Client" value={client} onChange={setClient} list={list} maxLength={120} placeholder="Who is it for?" />
      <datalist id={list}>{[...new Set(clients.map((c) => c.name))].map((n) => <option key={n} value={n} />)}</datalist>
      <TextField full label="First job (optional)" value={work} onChange={setWork} maxLength={200} placeholder="What are you doing for them?" />
      <button type="submit" className="vb-btn" disabled={!name || saving}><Plus size={20} aria-hidden /> {saving ? "Adding" : known && !title ? "Open client" : known ? "Add job" : "Add client"}</button>
      <p aria-live="polite">{!known ? "" : isHere(known) ? `${known.name} is already hanging below.` : `${known.name} is archived. This brings them back.`}</p>
    </form>
  );
}
