"use client";
/** Films, books and shows through one shape, so the wall and detail page can be shared. */
import { format } from "date-fns";
import { HUES, type Hue } from "@/components/kinetic/hues";
import { useBooks } from "@/lib/hooks/use-books";
import { useMovies } from "@/lib/hooks/use-movies";
import { useTvShows } from "@/lib/hooks/use-tv-shows";
import { fmt } from "@/lib/utils/date";
import type { Book, Movie, TvShow } from "@/lib/db/schemas";

export type Item = {
  id: string; title: string; by?: string; year?: number; image?: string; rating?: number;
  status: string; tags: string[]; facts: string[]; notes?: string; takeaways?: string[]; pages?: number;
};
export type Kind = {
  shape: "film" | "book" | "tv";
  route: string; title: string; hue: Hue; max: number;
  one: string; add: string; search: string;
  statuses: { value: string; label: string }[];
  /** Statuses for "want to", "in progress" and "done". */
  wish: string; now: string; done: string;
  /** What the hero counts, e.g. "films watched". */
  counted: (n: number) => string;
  pickHint: string; pickEmpty: string; start: string;
  /** The next step offered on a card, by status. */
  next: Record<string, { to: string; label: string } | undefined>;
};
export type Media = {
  kind: Kind; items: Item[];
  load: () => Promise<void>;
  setStatus: (id: string, status: string) => Promise<void>;
  /** Tapping the current rating again clears it. */
  rate: (id: string, n: number) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

const today = () => format(new Date(), "yyyy-MM-dd");
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const facts = (...list: (string | false | 0 | undefined)[]) => list.filter((f): f is string => !!f);
const SCREEN = [{ value: "watching", label: "Watching" }, { value: "watchlist", label: "Watchlist" }, { value: "watched", label: "Watched" }];

const FILMS: Kind = {
  shape: "film", route: "/movies", title: "Visions", hue: HUES.coral, max: 10,
  one: "film", add: "Add a film", search: "Search films and directors",
  statuses: SCREEN, wish: "watchlist", now: "watching", done: "watched",
  counted: (n) => (n === 1 ? "film watched" : "films watched"),
  pickHint: "Can't decide what to watch tonight?", pickEmpty: "Put a few films on your watchlist and I'll pick one for you.", start: "Watch this one",
  next: { watchlist: { to: "watched", label: "Mark watched" }, watching: { to: "watched", label: "Mark watched" } },
};
const SHOWS: Kind = {
  shape: "tv", route: "/tv-shows", title: "TV Shows", hue: HUES.violet, max: 10,
  one: "show", add: "Add a show", search: "Search shows and creators",
  statuses: SCREEN, wish: "watchlist", now: "watching", done: "watched",
  counted: (n) => (n === 1 ? "show watched" : "shows watched"),
  pickHint: "Can't decide what to start?", pickEmpty: "Put a few shows on your watchlist and I'll pick one for you.", start: "Start this one",
  next: { watchlist: { to: "watching", label: "Start" }, watching: { to: "watched", label: "Mark watched" } },
};
const BOOKS: Kind = {
  shape: "book", route: "/books", title: "Library", hue: HUES.green, max: 5,
  one: "book", add: "Add a book", search: "Search books and authors",
  statuses: [{ value: "reading", label: "Reading" }, { value: "wishlist", label: "Wishlist" }, { value: "finished", label: "Finished" }, { value: "dnf", label: "Dropped" }],
  wish: "wishlist", now: "reading", done: "finished",
  counted: (n) => (n === 1 ? "book finished" : "books finished"),
  pickHint: "Can't decide what to read next?", pickEmpty: "Put a few books on your wishlist and I'll pick one for you.", start: "Start reading",
  next: { wishlist: { to: "reading", label: "Start" }, reading: { to: "finished", label: "Mark finished" }, dnf: { to: "reading", label: "Try again" } },
};

const filmItem = (m: Movie): Item => ({
  id: m.id, title: m.title, by: m.director, year: m.year, image: m.posterUrl, rating: m.rating, status: m.status, tags: m.genres, notes: m.notes,
  facts: facts(m.runtime && `${m.runtime} minutes`, m.watchedAt && `Watched ${fmt.date(m.watchedAt)}`),
});
const showItem = (s: TvShow): Item => ({
  id: s.id, title: s.title, by: s.creator, year: s.year, image: s.posterUrl, rating: s.rating, status: s.status, tags: s.genres, notes: s.notes,
  facts: facts(s.network, s.seasons && plural(s.seasons, "season"), s.episodes && plural(s.episodes, "episode"), s.watchedAt && `Watched ${fmt.date(s.watchedAt)}`),
});
const bookItem = (b: Book): Item => ({
  id: b.id, title: b.title, by: b.author, image: b.coverUrl, rating: b.rating, status: b.status, tags: b.genre ? [b.genre] : [], notes: b.notes, takeaways: b.takeaways, pages: b.pages,
  facts: facts(b.pages && plural(b.pages, "page"), b.startedAt && `Started ${fmt.date(b.startedAt)}`, b.finishedAt && `Finished ${fmt.date(b.finishedAt)}`),
});

export function useFilms(): Media {
  const { movies, load, edit, remove } = useMovies();
  const get = (id: string) => movies.find((m) => m.id === id);
  return {
    kind: FILMS, items: movies.map(filmItem), load, remove,
    setStatus: (id, status) => edit(id, { status: status as Movie["status"], ...(status === "watched" && { watchedAt: get(id)?.watchedAt ?? today() }) }),
    rate: (id, n) => edit(id, { rating: get(id)?.rating === n ? undefined : n }),
  };
}
export function useShows(): Media {
  const { shows, load, edit, remove } = useTvShows();
  const get = (id: string) => shows.find((s) => s.id === id);
  return {
    kind: SHOWS, items: shows.map(showItem), load, remove,
    setStatus: (id, status) => edit(id, { status: status as TvShow["status"], ...(status === "watched" && { watchedAt: get(id)?.watchedAt ?? today() }) }),
    rate: (id, n) => edit(id, { rating: get(id)?.rating === n ? undefined : n }),
  };
}
export function useLibrary(): Media {
  const { books, load, edit, remove } = useBooks();
  const get = (id: string) => books.find((b) => b.id === id);
  return {
    kind: BOOKS, items: books.map(bookItem), load, remove,
    setStatus: (id, status) => edit(id, {
      status: status as Book["status"],
      ...(status === "reading" && { startedAt: get(id)?.startedAt ?? today() }),
      ...(status === "finished" && { finishedAt: get(id)?.finishedAt ?? today() }),
    }),
    rate: (id, n) => edit(id, { rating: get(id)?.rating === n ? undefined : n }),
  };
}
