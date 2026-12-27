"use client";
/** Add or edit a film or a show. Mount only while open. */
import { useState } from "react";
import { format } from "date-fns";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { AreaField, FieldGroup, SelectField, Sheet, SheetForm, Stars, TextField } from "@/components/kinetic/sheet";
import { HUES } from "@/components/kinetic/hues";
import { useMovies } from "@/lib/hooks/use-movies";
import { useTvShows } from "@/lib/hooks/use-tv-shows";
import type { Movie, TvShow } from "@/lib/db/schemas";
import { attempt } from "./actions";
import { Cover } from "./cover";

const COMMON = ["Action", "Animation", "Comedy", "Crime", "Documentary", "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Thriller"];
const GENRES = { film: [...COMMON, "Western"], show: [...COMMON, "Reality", "Talk Show"] };
const STATUS = [{ value: "watchlist", label: "Watchlist" }, { value: "watching", label: "Watching" }, { value: "watched", label: "Watched" }];
const whole = (v: string) => Math.trunc(Number(v)) || undefined;
const text = (v: string) => v.trim() || undefined;

export function ScreenDialog({ type, id, onClose }: { type: "film" | "show"; id?: string; onClose: () => void }) {
  const films = useMovies();
  const shows = useTvShows();
  const film: Movie | undefined = type === "film" ? films.movies.find((m) => m.id === id) : undefined;
  const show: TvShow | undefined = type === "show" ? shows.shows.find((s) => s.id === id) : undefined;
  const existing = film ?? show;
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    by: film?.director ?? show?.creator ?? "",
    year: existing?.year?.toString() ?? "",
    posterUrl: existing?.posterUrl ?? "",
    status: (existing?.status ?? "watchlist") as string,
    rating: existing?.rating ?? 0,
    notes: existing?.notes ?? "",
    watchedAt: existing?.watchedAt ?? "",
    runtime: film?.runtime?.toString() ?? "",
    seasons: show?.seasons?.toString() ?? "",
    episodes: show?.episodes?.toString() ?? "",
    network: show?.network ?? "",
    genres: existing?.genres ?? [],
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function findPoster() {
    const key = process.env.NEXT_PUBLIC_TMDB_KEY;
    if (!key) {
      toast.info("Poster search needs a TMDB key: add NEXT_PUBLIC_TMDB_KEY to .env.local. You can also paste a poster link.");
      return;
    }
    setSearching(true);
    try {
      const params = new URLSearchParams({ api_key: key, query: form.title.trim() });
      if (form.year) params.set(type === "film" ? "year" : "first_air_date_year", form.year);
      const res = await fetch(`https://api.themoviedb.org/3/search/${type === "film" ? "movie" : "tv"}?${params}`);
      if (!res.ok) throw new Error(`TMDB ${res.status}`);
      const hit = (await res.json()).results?.[0];
      if (!hit) { toast.error(`TMDB has no ${type} with that title.`); return; }
      setForm((f) => ({
        ...f,
        posterUrl: hit.poster_path ? `https://image.tmdb.org/t/p/w500${hit.poster_path}` : f.posterUrl,
        year: (hit.release_date ?? hit.first_air_date)?.split("-")[0] || f.year,
      }));
    } catch {
      toast.error("The poster search didn't work. Try again, or paste a link.");
    } finally {
      setSearching(false);
    }
  }

  function rate(n: number) {
    setForm((f) => {
      const rating = f.rating === n ? 0 : n;
      // A rated film has been watched: mark it and date it if needed.
      return type === "film" && rating ? { ...f, rating, status: "watched", watchedAt: f.watchedAt || format(new Date(), "yyyy-MM-dd") } : { ...f, rating };
    });
  }

  async function save() {
    setSaving(true);
    const shared = {
      title: form.title.trim(),
      year: whole(form.year),
      posterUrl: text(form.posterUrl),
      status: form.status as Movie["status"],
      rating: form.rating || undefined,
      notes: text(form.notes),
      watchedAt: form.watchedAt || undefined,
      genres: form.genres,
    };
    const ok = await attempt(async () => {
      if (type === "film") {
        const data = { ...shared, director: text(form.by), runtime: whole(form.runtime) };
        await (id ? films.edit(id, data) : films.add(data));
      } else {
        const data = { ...shared, creator: text(form.by), seasons: whole(form.seasons), episodes: whole(form.episodes), network: text(form.network) };
        await (id ? shows.edit(id, data) : shows.add(data));
      }
    });
    if (ok) onClose();
    else setSaving(false);
  }

  return (
    <Sheet open onClose={onClose} title={`${id ? "Edit" : "Add a"} ${type}`} hue={type === "film" ? HUES.coral : HUES.violet} wide>
      <SheetForm onSubmit={save} onCancel={onClose} submit={id ? `Save ${type}` : `Add ${type}`} saving={saving} disabled={!form.title.trim()}>
        <div className="md-form-top" data-full="true">
          <Cover item={{ title: form.title || "Poster", image: form.posterUrl || undefined }} shape={type === "film" ? "film" : "tv"} eager />
          <div>
            <TextField label="Title" value={form.title} onChange={set("title")} />
            <TextField label={type === "film" ? "Director" : "Creator"} value={form.by} onChange={set("by")} />
            <button type="button" className="vb-btn" disabled={searching || !form.title.trim()} onClick={findPoster}><Search size={18} aria-hidden /> {searching ? "Searching" : "Find poster"}</button>
          </div>
        </div>
        <SelectField label="Status" value={form.status} onChange={set("status")} options={STATUS} />
        {form.status === "watched" ? <TextField label="Watched on" type="date" value={form.watchedAt} onChange={set("watchedAt")} /> : <span aria-hidden />}
        <FieldGroup full label={form.rating ? `Rating, ${form.rating} out of 10` : "Rating"}><Stars value={form.rating} max={10} size={26} onRate={rate} /></FieldGroup>
        <TextField label="Year" type="number" min={type === "film" ? "1888" : "1928"} max="2100" step="1" value={form.year} onChange={set("year")} />
        {type === "film" ? (
          <TextField label="Length in minutes" type="number" min="1" step="1" value={form.runtime} onChange={set("runtime")} />
        ) : (
          <>
            <TextField label="Network" value={form.network} onChange={set("network")} />
            <TextField label="Seasons" type="number" min="1" step="1" value={form.seasons} onChange={set("seasons")} />
            <TextField label="Episodes" type="number" min="1" step="1" value={form.episodes} onChange={set("episodes")} />
          </>
        )}
        <FieldGroup full label="Genres">
          <div className="md-genres">
            {GENRES[type].map((g) => <button key={g} type="button" aria-pressed={form.genres.includes(g)} onClick={() => setForm((f) => ({ ...f, genres: f.genres.includes(g) ? f.genres.filter((x) => x !== g) : [...f.genres, g] }))}>{g}</button>)}
          </div>
        </FieldGroup>
        <TextField full label="Poster link" type="url" placeholder="https://" value={form.posterUrl} onChange={set("posterUrl")} />
        <AreaField label="Notes" value={form.notes} onChange={set("notes")} />
      </SheetForm>
    </Sheet>
  );
}
