"use client";
/** Backup, restore and clearing of the older tabs' data. */
import { useRef, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { attempt } from "@/components/kinetic/actions";
import { HUES } from "@/components/kinetic/hues";
import { ConfirmSheet, Dots } from "@/components/kinetic/layout";
import { Pills, Tile, TileHead } from "@/components/kinetic/parts";
import { TextField } from "@/components/kinetic/sheet";
import { repo } from "@/lib/db";
import { ExportSnapshotSchema, type ExportSnapshot } from "@/lib/db/schemas";

const COVERS = "Clients and their work, Library, Visions, TV Shows, journal entries, habits, your ONE project, deep work, scorecards, problems and ships.";
const LEFT_OUT = "Expenses, Vision Board, Marketing Journal, The Stupa, Fight Camp, journal to-dos, the hour log and Gods of Marketing";

async function download() {
  const snapshot = await repo.exportAll();
  const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `command-chamber-backup-${format(new Date(), "yyyy-MM-dd-HHmm")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const summary = (s: ExportSnapshot) => ([
  [s.clients.length, "client"], [s.projects.length, "job"], [s.books.length, "book"], [s.movies.length, "film"], [s.tvShows.length, "show"], [s.journalEntries.length, "journal day"],
] as const).map(([n, one]) => `${n} ${n === 1 ? one : `${one}s`}`);

export function DataTiles() {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [backup, setBackup] = useState<ExportSnapshot | null>(null);
  const [mode, setMode] = useState<"add" | "replace">("add");
  const [clearing, setClearing] = useState(false);
  const [typed, setTyped] = useState("");

  async function save() {
    setBusy(true);
    if (await attempt(download, "The backup didn't download. Check your connection and try again.")) toast.success("Backup downloaded");
    setBusy(false);
  }

  async function read(f: File | undefined) {
    if (file.current) file.current.value = "";
    if (!f) return;
    try {
      setBackup(ExportSnapshotSchema.parse(JSON.parse(await f.text())));
      setMode("add");
    } catch (e) {
      console.error("[Restore] unreadable file:", e);
      toast.error("That file isn't a backup from this dashboard. Nothing was changed.");
    }
  }

  async function restore() {
    if (!backup) return;
    if (mode === "replace" && !(await attempt(download, "Your current data couldn't be backed up first, so nothing was changed."))) return;
    if (await attempt(() => repo.importAll(backup, mode === "add"), mode === "add" ? "Part of the backup didn't restore. You can run it again safely." : "The restore stopped partway. Restore the backup that just downloaded, or try again.")) window.location.reload();
  }

  async function clear() {
    if (!(await attempt(download, "Your data couldn't be backed up first, so nothing was deleted."))) return;
    if (await attempt(() => repo.clearAll(), "Deleting stopped partway. The backup that just downloaded has everything.")) window.location.reload();
  }

  return (
    <>
      <Tile hue={HUES.sky} level={busy ? 0.95 : 0.4} label="Backup">
        <TileHead title="Backup" />
        <p className="se-text">Your data is saved online in Supabase, so it is the same on every device. A backup is an extra copy in a file.</p>
        <p className="se-text"><b>In the file:</b> {COVERS}</p>
        <p className="se-text"><b>Not in the file:</b> {LEFT_OUT}.</p>
        <div className="kx-go se-acts">
          <button type="button" className="vb-btn" disabled={busy} onClick={save}>{busy ? <>Collecting <Dots /></> : "Download backup"}</button>
          <button type="button" className="vb-btn vb-btn-quiet" onClick={() => file.current?.click()}>Restore from a file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Backup file" onChange={(e) => void read(e.target.files?.[0])} />
        </div>
      </Tile>

      <Tile wide hue={HUES.coral} level={0.12} label="Delete everything">
        <TileHead title="Start from zero" />
        <p className="se-text">Deletes {COVERS.charAt(0).toLowerCase() + COVERS.slice(1)} {LEFT_OUT} stay as they are.</p>
        <div className="kx-go se-acts"><button type="button" className="vb-btn" onClick={() => { setTyped(""); setClearing(true); }}>Delete this data</button></div>
      </Tile>

      {backup && (
        <ConfirmSheet title="Restore this backup" hue={mode === "add" ? HUES.sky : HUES.coral} keep="Cancel" go={mode === "add" ? "Add to my data" : "Replace my data"} going="Restoring" onConfirm={restore} onClose={() => setBackup(null)}>
          <p>Saved on {format(new Date(backup.exportedAt), "d MMMM yyyy, h:mm a")}: {summary(backup).join(", ")}.</p>
          <Pills ink label="How to restore" value={mode} onChange={setMode} options={[{ value: "add", label: "Add to what I have" }, { value: "replace", label: "Replace what I have" }]} />
          <p>{mode === "add" ? "Nothing gets deleted. Where something is in both, the version in the file wins." : "Deletes what is in these tabs now, then puts the file in its place. A backup of what you have now downloads first."}</p>
        </ConfirmSheet>
      )}
      {clearing && (
        <ConfirmSheet title="Delete this data?" keep="Keep everything" go="Delete for good" going="Deleting" disabled={typed.trim().toLowerCase() !== "delete"} onConfirm={clear} onClose={() => setClearing(false)}>
          <p>A backup downloads first. After that, everything it covers is deleted from every device.</p>
          <TextField label='Type "delete" to go ahead' value={typed} onChange={setTyped} />
        </ConfirmSheet>
      )}
    </>
  );
}
