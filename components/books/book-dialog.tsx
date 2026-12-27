"use client";
/** Add or edit a book. Mount only while open. */
import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { AreaField, FieldGroup, SelectField, Sheet, SheetForm, Stars, TextField } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { attempt } from "@/components/media/actions";
import { Cover } from "@/components/media/cover";
import { useBooks } from "@/lib/hooks/use-books";
import type { Book } from "@/lib/db/schemas";

const STATUS = [{ value: "wishlist", label: "Wishlist" }, { value: "reading", label: "Reading" }, { value: "finished", label: "Finished" }, { value: "dnf", label: "Dropped" }];
const text = (v: string) => v.trim() || undefined;

/** Open Library answers a missing cover with a 1 pixel image, so check the size. */
function coverExists(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 1);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
async function lookUpCover(isbn: string, title: string, author: string): Promise<string | null> {
  if (isbn) {
    const url = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg`;
    if (await coverExists(url)) return url;
  }
  if (!title) return null;
  const res = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ title, author, limit: "1", fields: "cover_edition_key,edition_key" })}`);
  const doc = (await res.json()).docs?.[0];
  const key = doc?.cover_edition_key ?? doc?.edition_key?.[0];
  const url = key && `https://covers.openlibrary.org/b/olid/${key}-L.jpg`;
  return url && (await coverExists(url)) ? url : null;
}

export function BookDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const { books, add, edit } = useBooks();
  const existing = books.find((b) => b.id === id);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    author: existing?.author ?? "",
    coverUrl: existing?.coverUrl ?? "",
    isbn: existing?.isbn ?? "",
    genre: existing?.genre ?? "",
    status: (existing?.status ?? "wishlist") as string,
    rating: existing?.rating ?? 0,
    startedAt: existing?.startedAt ?? "",
    finishedAt: existing?.finishedAt ?? "",
    notes: existing?.notes ?? "",
    pages: existing?.pages?.toString() ?? "",
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function findCover() {
    setSearching(true);
    try {
      const url = await lookUpCover(form.isbn.trim(), form.title.trim(), form.author.trim());
      if (url) set("coverUrl")(url);
      else toast.error("No cover found. Add the ISBN, or paste a cover link.");
    } catch {
      toast.error("The cover search didn't work. Try again, or paste a link.");
    } finally {
      setSearching(false);
    }
  }
  async function save() {
    setSaving(true);
    const data = {
      title: form.title.trim(),
      author: form.author.trim(),
      coverUrl: text(form.coverUrl),
      isbn: text(form.isbn),
      genre: text(form.genre),
      status: form.status as Book["status"],
      rating: form.rating || undefined,
      startedAt: form.startedAt || undefined,
      finishedAt: form.finishedAt || undefined,
      notes: text(form.notes),
      pages: Math.trunc(Number(form.pages)) || undefined,
    };
    const ok = await attempt(() => (id ? edit(id, data) : add({ ...data, takeaways: [] })));
    if (ok) onClose();
    else setSaving(false);
  }
  const started = form.status !== "wishlist";
  return (
    <Sheet open onClose={onClose} title={id ? "Edit book" : "Add a book"} hue={HUES.green} wide>
      <SheetForm onSubmit={save} onCancel={onClose} submit={id ? "Save book" : "Add book"} saving={saving} disabled={!form.title.trim() || !form.author.trim()}>
        <div className="md-form-top" data-full="true">
          <Cover item={{ title: form.title || "Cover", image: form.coverUrl || undefined }} shape="film" eager />
          <div>
            <TextField label="Title" value={form.title} onChange={set("title")} />
            <TextField label="Author" value={form.author} onChange={set("author")} />
            <button type="button" className="vb-btn" disabled={searching || (!form.title.trim() && !form.isbn.trim())} onClick={findCover}><Search size={18} aria-hidden /> {searching ? "Searching" : "Find cover"}</button>
          </div>
        </div>
        <SelectField label="Status" value={form.status} onChange={set("status")} options={STATUS} />
        <FieldGroup label={form.rating ? `Rating, ${form.rating} out of 5` : "Rating"}><Stars value={form.rating} max={5} size={30} onRate={(n) => setForm((f) => ({ ...f, rating: f.rating === n ? 0 : n }))} /></FieldGroup>
        {started && <TextField label="Started" type="date" value={form.startedAt} onChange={set("startedAt")} />}
        {started && <TextField label="Finished" type="date" value={form.finishedAt} onChange={set("finishedAt")} />}
        <TextField label="Genre" value={form.genre} onChange={set("genre")} />
        <TextField label="Pages" type="number" min="1" step="1" value={form.pages} onChange={set("pages")} />
        <TextField full label="ISBN, helps find the cover" value={form.isbn} onChange={set("isbn")} />
        <TextField full label="Cover link" type="url" placeholder="https://" value={form.coverUrl} onChange={set("coverUrl")} />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
