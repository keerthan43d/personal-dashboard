"use client";
import { v4 as uuid } from "uuid";
import { supabase } from "./supabase-client";
import type {
  Client,      ClientInput,
  Project,     ProjectInput,
  Task,        TaskInput,
  TimeLog,     TimeLogInput,
  Deliverable, DeliverableInput,
  Book,        BookInput,
  Movie,       MovieInput,
  TvShow,      TvShowInput,
  JournalEntry,  JournalEntryInput,
  ProblemLog,    ProblemLogInput,
  JournalHabit,  JournalHabitInput,
  OneProject,    OneProjectInput,    Milestone,
  DeepWorkLog,   DeepWorkLogInput,
  UrgeLog,       UrgeLogInput,
  WeeklyScorecard, WeeklyScorecardInput,
  ShipLog,       ShipLogInput,
  ExportSnapshot,
} from "./schemas";
import type { DataRepository } from "./repository";

const now = () => new Date().toISOString();

// ─── DB row types (snake_case Postgres columns) ───────────────
type ClientRow = {
  id: string; name: string; company: string | null; email: string | null;
  avatar: string | null; status: string; hourly_rate: number | null;
  currency: string; notes: string | null; created_at: string; archived_at: string | null;
};
type ProjectRow = {
  id: string; client_id: string; title: string; description: string | null;
  status: string; deadline: string | null; payment_amount: number | null;
  payment_status: string; notes: string | null; created_at: string; completed_at: string | null;
};
type TaskRow = {
  id: string; project_id: string; client_id: string; title: string;
  done: boolean; order: number; created_at: string; completed_at: string | null;
};
type TimeLogRow = {
  id: string; client_id: string; project_id: string | null;
  date: string; hours: number; description: string | null; created_at: string;
};
type DeliverableRow = {
  id: string; client_id: string; project_id: string | null; title: string;
  type: string; url: string | null; delivered_at: string; notes: string | null; created_at: string;
};
type BookRow = {
  id: string; title: string; author: string; cover_url: string | null;
  isbn: string | null; genre: string | null; status: string; rating: number | null;
  takeaways: string[]; started_at: string | null; finished_at: string | null;
  notes: string | null; pages: number | null; created_at: string;
};
type MovieRow = {
  id: string; title: string; director: string | null; year: number | null;
  poster_url: string | null; tmdb_id: number | null; genres: string[]; status: string;
  rating: number | null; notes: string | null; watched_at: string | null;
  runtime: number | null; created_at: string;
};
type TvShowRow = {
  id: string; title: string; creator: string | null; year: number | null;
  poster_url: string | null; tmdb_id: number | null; genres: string[]; status: string;
  rating: number | null; notes: string | null; watched_at: string | null;
  seasons: number | null; episodes: number | null; network: string | null; created_at: string;
};
type JournalEntryRow = {
  id: string; date: string; mood: number | null; energy: number | null;
  free_write: string | null; wins: string[]; ideas: string[];
  tomorrow_focus: string | null; habits: Record<string, boolean>;
  updated_at: string; created_at: string;
};
type ProblemLogRow = {
  id: string; entry_date: string; title: string;
  what_the_problem_was: string | null; context: string | null;
  what_didnt_work: string | null; what_solved_it: string | null;
  why_it_worked: string | null; tags: string[];
  created_at: string; updated_at: string;
};
type JournalHabitRow = {
  id: string; name: string; order: number; active: boolean; created_at: string;
};

// ─── Row → Entity ─────────────────────────────────────────────
function fromClientRow(r: ClientRow): Client {
  return {
    id: r.id, name: r.name, status: r.status as Client["status"],
    currency: r.currency, createdAt: r.created_at,
    ...(r.company     != null && { company:    r.company }),
    ...(r.email       != null && { email:      r.email }),
    ...(r.avatar      != null && { avatar:     r.avatar }),
    ...(r.hourly_rate != null && { hourlyRate: r.hourly_rate }),
    ...(r.notes       != null && { notes:      r.notes }),
    ...(r.archived_at != null && { archivedAt: r.archived_at }),
  };
}
function fromProjectRow(r: ProjectRow): Project {
  return {
    id: r.id, clientId: r.client_id, title: r.title,
    status: r.status as Project["status"],
    paymentStatus: r.payment_status as Project["paymentStatus"],
    createdAt: r.created_at,
    ...(r.description    != null && { description:   r.description }),
    ...(r.deadline       != null && { deadline:       r.deadline }),
    ...(r.payment_amount != null && { paymentAmount:  r.payment_amount }),
    ...(r.notes          != null && { notes:          r.notes }),
    ...(r.completed_at   != null && { completedAt:    r.completed_at }),
  };
}
function fromTaskRow(r: TaskRow): Task {
  return {
    id: r.id, projectId: r.project_id, clientId: r.client_id,
    title: r.title, done: r.done, order: r.order, createdAt: r.created_at,
    ...(r.completed_at != null && { completedAt: r.completed_at }),
  };
}
function fromTimeLogRow(r: TimeLogRow): TimeLog {
  return {
    id: r.id, clientId: r.client_id, date: r.date,
    hours: r.hours, createdAt: r.created_at,
    ...(r.project_id  != null && { projectId:   r.project_id }),
    ...(r.description != null && { description: r.description }),
  };
}
function fromDeliverableRow(r: DeliverableRow): Deliverable {
  return {
    id: r.id, clientId: r.client_id, title: r.title,
    type: r.type as Deliverable["type"], deliveredAt: r.delivered_at, createdAt: r.created_at,
    ...(r.project_id != null && { projectId: r.project_id }),
    ...(r.url        != null && { url:       r.url }),
    ...(r.notes      != null && { notes:     r.notes }),
  };
}
function fromBookRow(r: BookRow): Book {
  return {
    id: r.id, title: r.title, author: r.author,
    status: r.status as Book["status"], takeaways: r.takeaways ?? [], createdAt: r.created_at,
    ...(r.cover_url   != null && { coverUrl:   r.cover_url }),
    ...(r.isbn        != null && { isbn:       r.isbn }),
    ...(r.genre       != null && { genre:      r.genre }),
    ...(r.rating      != null && { rating:     r.rating }),
    ...(r.started_at  != null && { startedAt:  r.started_at }),
    ...(r.finished_at != null && { finishedAt: r.finished_at }),
    ...(r.notes       != null && { notes:      r.notes }),
    ...(r.pages       != null && { pages:      r.pages }),
  };
}
function fromMovieRow(r: MovieRow): Movie {
  return {
    id: r.id, title: r.title, status: r.status as Movie["status"],
    genres: r.genres ?? [], createdAt: r.created_at,
    ...(r.director  != null && { director:  r.director }),
    ...(r.year      != null && { year:      r.year }),
    ...(r.poster_url!= null && { posterUrl: r.poster_url }),
    ...(r.tmdb_id   != null && { tmdbId:    r.tmdb_id }),
    ...(r.rating    != null && { rating:    r.rating }),
    ...(r.notes     != null && { notes:     r.notes }),
    ...(r.watched_at!= null && { watchedAt: r.watched_at }),
    ...(r.runtime   != null && { runtime:   r.runtime }),
  };
}

// ─── Entity → Row (only defined keys, no undefined) ──────────
// A key that is present but undefined means "cleared", so it must reach the database as null.
function toClientRow(d: Partial<ClientInput>): Partial<ClientRow> {
  const r: Partial<ClientRow> = {};
  if (d.name       !== undefined) r.name        = d.name;
  if ("company" in d) r.company     = d.company    ?? null;
  if ("email" in d) r.email       = d.email      ?? null;
  if ("avatar" in d) r.avatar      = d.avatar     ?? null;
  if (d.status     !== undefined) r.status      = d.status;
  if ("hourlyRate" in d) r.hourly_rate = d.hourlyRate ?? null;
  if (d.currency   !== undefined) r.currency    = d.currency;
  if ("notes" in d) r.notes       = d.notes      ?? null;
  if ("archivedAt" in d) r.archived_at = d.archivedAt ?? null;
  return r;
}
function toProjectRow(d: Partial<ProjectInput>): Partial<ProjectRow> {
  const r: Partial<ProjectRow> = {};
  if (d.clientId      !== undefined) r.client_id      = d.clientId;
  if (d.title         !== undefined) r.title          = d.title;
  if ("description" in d) r.description    = d.description   ?? null;
  if (d.status        !== undefined) r.status         = d.status;
  if ("deadline" in d) r.deadline       = d.deadline      ?? null;
  if ("paymentAmount" in d) r.payment_amount = d.paymentAmount ?? null;
  if (d.paymentStatus !== undefined) r.payment_status = d.paymentStatus;
  if ("notes" in d) r.notes          = d.notes         ?? null;
  if ("completedAt" in d) r.completed_at   = d.completedAt   ?? null;
  return r;
}
function toTaskRow(d: Partial<TaskInput & { order?: number }>): Partial<TaskRow> {
  const r: Partial<TaskRow> = {};
  if (d.projectId   !== undefined) r.project_id  = d.projectId;
  if (d.clientId    !== undefined) r.client_id   = d.clientId;
  if (d.title       !== undefined) r.title       = d.title;
  if (d.done        !== undefined) r.done        = d.done;
  if (d.order       !== undefined) r.order       = d.order;
  if ("completedAt" in d) r.completed_at = d.completedAt ?? null;
  return r;
}
function toTimeLogRow(d: Partial<TimeLogInput>): Partial<TimeLogRow> {
  const r: Partial<TimeLogRow> = {};
  if (d.clientId    !== undefined) r.client_id  = d.clientId;
  if (d.projectId   !== undefined) r.project_id = d.projectId  ?? null;
  if (d.date        !== undefined) r.date        = d.date;
  if (d.hours       !== undefined) r.hours       = d.hours;
  if (d.description !== undefined) r.description = d.description ?? null;
  return r;
}
function toDeliverableRow(d: Partial<DeliverableInput>): Partial<DeliverableRow> {
  const r: Partial<DeliverableRow> = {};
  if (d.clientId    !== undefined) r.client_id   = d.clientId;
  if (d.projectId   !== undefined) r.project_id  = d.projectId  ?? null;
  if (d.title       !== undefined) r.title        = d.title;
  if (d.type        !== undefined) r.type         = d.type;
  if (d.url         !== undefined) r.url          = d.url        ?? null;
  if (d.deliveredAt !== undefined) r.delivered_at = d.deliveredAt;
  if (d.notes       !== undefined) r.notes        = d.notes      ?? null;
  return r;
}
function toBookRow(d: Partial<BookInput>): Partial<BookRow> {
  const r: Partial<BookRow> = {};
  if (d.title      !== undefined) r.title      = d.title;
  if (d.author     !== undefined) r.author     = d.author;
  if ("coverUrl" in d) r.cover_url  = d.coverUrl   ?? null;
  if ("isbn" in d) r.isbn       = d.isbn       ?? null;
  if ("genre" in d) r.genre      = d.genre      ?? null;
  if (d.status     !== undefined) r.status     = d.status;
  if ("rating" in d) r.rating     = d.rating     ?? null;
  if (d.takeaways  !== undefined) r.takeaways  = d.takeaways  ?? [];
  if ("startedAt" in d) r.started_at = d.startedAt  ?? null;
  if ("finishedAt" in d) r.finished_at= d.finishedAt ?? null;
  if ("notes" in d) r.notes      = d.notes      ?? null;
  if ("pages" in d) r.pages      = d.pages      ?? null;
  return r;
}
function toMovieRow(d: Partial<MovieInput>): Partial<MovieRow> {
  const r: Partial<MovieRow> = {};
  if (d.title     !== undefined) r.title      = d.title;
  if ("director" in d) r.director   = d.director  ?? null;
  if ("year" in d) r.year       = d.year      ?? null;
  if ("posterUrl" in d) r.poster_url = d.posterUrl ?? null;
  if ("tmdbId" in d) r.tmdb_id    = d.tmdbId    ?? null;
  if (d.genres    !== undefined) r.genres     = d.genres    ?? [];
  if (d.status    !== undefined) r.status     = d.status;
  if ("rating" in d) r.rating     = d.rating    ?? null;
  if ("notes" in d) r.notes      = d.notes     ?? null;
  if ("watchedAt" in d) r.watched_at = d.watchedAt ?? null;
  if ("runtime" in d) r.runtime    = d.runtime   ?? null;
  return r;
}

function fromTvShowRow(r: TvShowRow): TvShow {
  return {
    id: r.id, title: r.title, status: r.status as TvShow["status"],
    genres: r.genres ?? [], createdAt: r.created_at,
    ...(r.creator   != null && { creator:   r.creator }),
    ...(r.year      != null && { year:      r.year }),
    ...(r.poster_url!= null && { posterUrl: r.poster_url }),
    ...(r.tmdb_id   != null && { tmdbId:    r.tmdb_id }),
    ...(r.rating    != null && { rating:    r.rating }),
    ...(r.notes     != null && { notes:     r.notes }),
    ...(r.watched_at!= null && { watchedAt: r.watched_at }),
    ...(r.seasons   != null && { seasons:   r.seasons }),
    ...(r.episodes  != null && { episodes:  r.episodes }),
    ...(r.network   != null && { network:   r.network }),
  };
}
function toTvShowRow(d: Partial<TvShow>): Partial<TvShowRow> {
  const r: Partial<TvShowRow> = {};
  if (d.title     !== undefined) r.title      = d.title;
  if ("creator" in d) r.creator    = d.creator   ?? null;
  if ("year" in d) r.year       = d.year      ?? null;
  if ("posterUrl" in d) r.poster_url = d.posterUrl ?? null;
  if ("tmdbId" in d) r.tmdb_id    = d.tmdbId    ?? null;
  if (d.genres    !== undefined) r.genres     = d.genres    ?? [];
  if (d.status    !== undefined) r.status     = d.status;
  if ("rating" in d) r.rating     = d.rating    ?? null;
  if ("notes" in d) r.notes      = d.notes     ?? null;
  if ("watchedAt" in d) r.watched_at = d.watchedAt ?? null;
  if ("seasons" in d) r.seasons    = d.seasons   ?? null;
  if ("episodes" in d) r.episodes   = d.episodes  ?? null;
  if ("network" in d) r.network    = d.network   ?? null;
  return r;
}

function fromJournalEntryRow(r: JournalEntryRow): JournalEntry {
  return {
    id: r.id, date: r.date, wins: r.wins ?? [], ideas: r.ideas ?? [],
    habits: r.habits ?? {}, updatedAt: r.updated_at, createdAt: r.created_at,
    ...(r.mood          != null && { mood:          r.mood }),
    ...(r.energy        != null && { energy:        r.energy }),
    ...(r.free_write    != null && { freeWrite:     r.free_write }),
    ...(r.tomorrow_focus!= null && { tomorrowFocus: r.tomorrow_focus }),
  };
}
function fromProblemLogRow(r: ProblemLogRow): ProblemLog {
  return {
    id: r.id, entryDate: r.entry_date, title: r.title,
    tags: r.tags ?? [], createdAt: r.created_at, updatedAt: r.updated_at,
    ...(r.what_the_problem_was != null && { whatTheProblemWas: r.what_the_problem_was }),
    ...(r.context              != null && { context:           r.context }),
    ...(r.what_didnt_work      != null && { whatDidntWork:     r.what_didnt_work }),
    ...(r.what_solved_it       != null && { whatSolvedIt:      r.what_solved_it }),
    ...(r.why_it_worked        != null && { whyItWorked:       r.why_it_worked }),
  };
}
function fromJournalHabitRow(r: JournalHabitRow): JournalHabit {
  return { id: r.id, name: r.name, order: r.order, active: r.active, createdAt: r.created_at };
}

function toProblemLogRow(d: Partial<ProblemLogInput>): Partial<ProblemLogRow> {
  const r: Partial<ProblemLogRow> = {};
  if (d.entryDate          !== undefined) r.entry_date             = d.entryDate;
  if (d.title              !== undefined) r.title                  = d.title;
  if ("whatTheProblemWas" in d) r.what_the_problem_was   = d.whatTheProblemWas  ?? null;
  if ("context" in d) r.context                = d.context            ?? null;
  if ("whatDidntWork" in d) r.what_didnt_work        = d.whatDidntWork      ?? null;
  if ("whatSolvedIt" in d) r.what_solved_it         = d.whatSolvedIt       ?? null;
  if ("whyItWorked" in d) r.why_it_worked          = d.whyItWorked        ?? null;
  if (d.tags               !== undefined) r.tags                   = d.tags               ?? [];
  return r;
}

// ─── Productivity row types ──────────────────────────────────
type OneProjectRow = {
  id: string; title: string; description: string | null;
  milestones: Milestone[]; target_date: string | null;
  started_at: string | null; active: boolean; created_at: string;
};
type DeepWorkLogRow = {
  id: string; entry_date: string; start_time: string;
  end_time: string | null; duration_minutes: number | null;
  description: string | null; category: string; mode: string;
  created_at: string;
};
type UrgeLogRow = {
  id: string; entry_date: string; urge: string;
  avoiding: string | null; logged_at: string; created_at: string;
};
type WeeklyScorecardRow = {
  id: string; week_start: string;
  deep_work_score: number | null; shipped_score: number | null;
  one_project_score: number | null; notes: string | null;
  created_at: string; updated_at: string;
};
type ShipLogRow = {
  id: string; entry_date: string; title: string;
  description: string | null; url: string | null;
  type: string; created_at: string;
};

function fromOneProjectRow(r: OneProjectRow): OneProject {
  return {
    id: r.id, title: r.title, milestones: r.milestones ?? [],
    active: r.active, createdAt: r.created_at,
    ...(r.description != null && { description: r.description }),
    ...(r.target_date != null && { targetDate:  r.target_date }),
    ...(r.started_at  != null && { startedAt:   r.started_at }),
  };
}
function toOneProjectRow(d: Partial<OneProjectInput>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (d.title       !== undefined) r.title       = d.title;
  if ("description" in d) r.description = d.description ?? null;
  if (d.milestones  !== undefined) r.milestones  = d.milestones ?? [];
  if ("targetDate" in d) r.target_date = d.targetDate  ?? null;
  if ("startedAt" in d) r.started_at  = d.startedAt   ?? null;
  if (d.active      !== undefined) r.active      = d.active;
  return r;
}

function fromDeepWorkLogRow(r: DeepWorkLogRow): DeepWorkLog {
  return {
    id: r.id, entryDate: r.entry_date, startTime: r.start_time,
    category: r.category as DeepWorkLog["category"],
    mode: r.mode as DeepWorkLog["mode"], createdAt: r.created_at,
    ...(r.end_time         != null && { endTime:         r.end_time }),
    ...(r.duration_minutes != null && { durationMinutes: r.duration_minutes }),
    ...(r.description      != null && { description:     r.description }),
  };
}
function toDeepWorkLogRow(d: Partial<DeepWorkLogInput>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (d.entryDate       !== undefined) r.entry_date       = d.entryDate;
  if (d.startTime       !== undefined) r.start_time       = d.startTime;
  if (d.endTime         !== undefined) r.end_time         = d.endTime         ?? null;
  if (d.durationMinutes !== undefined) r.duration_minutes = d.durationMinutes ?? null;
  if (d.description     !== undefined) r.description      = d.description     ?? null;
  if (d.category        !== undefined) r.category         = d.category;
  if (d.mode            !== undefined) r.mode             = d.mode;
  return r;
}

function fromUrgeLogRow(r: UrgeLogRow): UrgeLog {
  return {
    id: r.id, entryDate: r.entry_date, urge: r.urge,
    loggedAt: r.logged_at, createdAt: r.created_at,
    ...(r.avoiding != null && { avoiding: r.avoiding }),
  };
}

function fromWeeklyScorecardRow(r: WeeklyScorecardRow): WeeklyScorecard {
  return {
    id: r.id, weekStart: r.week_start,
    createdAt: r.created_at, updatedAt: r.updated_at,
    ...(r.deep_work_score   != null && { deepWorkScore:   r.deep_work_score }),
    ...(r.shipped_score     != null && { shippedScore:    r.shipped_score }),
    ...(r.one_project_score != null && { oneProjectScore: r.one_project_score }),
    ...(r.notes             != null && { notes:           r.notes }),
  };
}

function fromShipLogRow(r: ShipLogRow): ShipLog {
  return {
    id: r.id, entryDate: r.entry_date, title: r.title,
    type: r.type as ShipLog["type"], createdAt: r.created_at,
    ...(r.description != null && { description: r.description }),
    ...(r.url         != null && { url:         r.url }),
  };
}
function toShipLogRow(d: Partial<ShipLogInput>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (d.entryDate    !== undefined) r.entry_date  = d.entryDate;
  if (d.title        !== undefined) r.title       = d.title;
  if ("description" in d) r.description = d.description ?? null;
  if ("url" in d) r.url         = d.url         ?? null;
  if (d.type         !== undefined) r.type        = d.type;
  return r;
}

function fail(error: { message: string } | null, ctx: string): never {
  throw new Error(`[Supabase] ${ctx}: ${error?.message ?? "unknown error"}`);
}

/** A table whose migration was never run holds nothing to back up or clear. */
const neverCreated = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";

/** Every row of a table. Supabase hands out at most 1000 at a time. */
async function allRows(table: string): Promise<unknown[]> {
  const size = 1000;
  const rows: unknown[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.from(table).select("*").order("id").range(from, from + size - 1);
    if (neverCreated(error)) return rows;
    if (error) fail(error, `read ${table}`);
    rows.push(...(data ?? []));
    if ((data ?? []).length < size) return rows;
  }
}

async function putRows(table: string, rows: object[], onConflict = "id"): Promise<void> {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 500), { onConflict });
    if (error) fail(error, `restore ${table}`);
  }
}

// ─── SupabaseRepository ───────────────────────────────────────
export class SupabaseRepository implements DataRepository {
  // ── Clients ─────────────────────────────────────────────────
  async listClients(opts?: { status?: Client["status"] }): Promise<Client[]> {
    let q = supabase.from("clients").select("*").order("created_at");
    if (opts?.status) q = q.eq("status", opts.status);
    const { data, error } = await q;
    if (error) fail(error, "listClients");
    return (data as ClientRow[]).map(fromClientRow);
  }
  async getClient(id: string): Promise<Client | undefined> {
    const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getClient");
    return data ? fromClientRow(data as ClientRow) : undefined;
  }
  async createClient(input: ClientInput): Promise<Client> {
    const row = { id: uuid(), created_at: now(), ...toClientRow(input) };
    const { data, error } = await supabase.from("clients").insert(row).select().single();
    if (error) fail(error, "createClient");
    return fromClientRow(data as ClientRow);
  }
  async updateClient(id: string, input: Partial<ClientInput>): Promise<Client> {
    const { data, error } = await supabase.from("clients").update(toClientRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateClient");
    return fromClientRow(data as ClientRow);
  }
  async deleteClient(id: string): Promise<void> {
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) fail(error, "deleteClient");
  }

  // ── Projects ─────────────────────────────────────────────────
  async listProjects(opts?: { clientId?: string; status?: Project["status"] }): Promise<Project[]> {
    let q = supabase.from("projects").select("*").order("created_at");
    if (opts?.clientId) q = q.eq("client_id", opts.clientId);
    if (opts?.status)   q = q.eq("status", opts.status);
    const { data, error } = await q;
    if (error) fail(error, "listProjects");
    return (data as ProjectRow[]).map(fromProjectRow);
  }
  async getProject(id: string): Promise<Project | undefined> {
    const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getProject");
    return data ? fromProjectRow(data as ProjectRow) : undefined;
  }
  async createProject(input: ProjectInput): Promise<Project> {
    const row = { id: uuid(), created_at: now(), ...toProjectRow(input) };
    const { data, error } = await supabase.from("projects").insert(row).select().single();
    if (error) fail(error, "createProject");
    return fromProjectRow(data as ProjectRow);
  }
  async updateProject(id: string, input: Partial<ProjectInput>): Promise<Project> {
    const { data, error } = await supabase.from("projects").update(toProjectRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateProject");
    return fromProjectRow(data as ProjectRow);
  }
  async deleteProject(id: string): Promise<void> {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) fail(error, "deleteProject");
  }

  // ── Tasks ────────────────────────────────────────────────────
  async listTasks(opts?: { projectId?: string; clientId?: string; done?: boolean }): Promise<Task[]> {
    let q = supabase.from("tasks").select("*").order("order");
    if (opts?.projectId)           q = q.eq("project_id", opts.projectId);
    else if (opts?.clientId)       q = q.eq("client_id", opts.clientId);
    if (typeof opts?.done === "boolean") q = q.eq("done", opts.done);
    const { data, error } = await q;
    if (error) fail(error, "listTasks");
    return (data as TaskRow[]).map(fromTaskRow);
  }
  async getTask(id: string): Promise<Task | undefined> {
    const { data, error } = await supabase.from("tasks").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getTask");
    return data ? fromTaskRow(data as TaskRow) : undefined;
  }
  async createTask(input: TaskInput): Promise<Task> {
    const { count } = await supabase.from("tasks").select("*", { count: "exact", head: true }).eq("project_id", input.projectId);
    const row = { id: uuid(), created_at: now(), order: count ?? 0, ...toTaskRow(input) };
    const { data, error } = await supabase.from("tasks").insert(row).select().single();
    if (error) fail(error, "createTask");
    return fromTaskRow(data as TaskRow);
  }
  async updateTask(id: string, input: Partial<TaskInput>): Promise<Task> {
    const { data, error } = await supabase.from("tasks").update(toTaskRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateTask");
    return fromTaskRow(data as TaskRow);
  }
  async deleteTask(id: string): Promise<void> {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) fail(error, "deleteTask");
  }
  async reorderTasks(_projectId: string, orderedIds: string[]): Promise<void> {
    const results = await Promise.all(
      orderedIds.map((id, i) => supabase.from("tasks").update({ order: i }).eq("id", id))
    );
    const failed = results.find(r => r.error);
    if (failed?.error) fail(failed.error, "reorderTasks");
  }

  // ── Time Logs ────────────────────────────────────────────────
  async listTimeLogs(opts?: { clientId?: string; projectId?: string; since?: string; until?: string }): Promise<TimeLog[]> {
    let q = supabase.from("time_logs").select("*").order("date");
    if (opts?.clientId)       q = q.eq("client_id", opts.clientId);
    else if (opts?.projectId) q = q.eq("project_id", opts.projectId);
    if (opts?.since) q = q.gte("date", opts.since);
    if (opts?.until) q = q.lte("date", opts.until);
    const { data, error } = await q;
    if (error) fail(error, "listTimeLogs");
    return (data as TimeLogRow[]).map(fromTimeLogRow);
  }
  async createTimeLog(input: TimeLogInput): Promise<TimeLog> {
    const row = { id: uuid(), created_at: now(), ...toTimeLogRow(input) };
    const { data, error } = await supabase.from("time_logs").insert(row).select().single();
    if (error) fail(error, "createTimeLog");
    return fromTimeLogRow(data as TimeLogRow);
  }
  async updateTimeLog(id: string, input: Partial<TimeLogInput>): Promise<TimeLog> {
    const { data, error } = await supabase.from("time_logs").update(toTimeLogRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateTimeLog");
    return fromTimeLogRow(data as TimeLogRow);
  }
  async deleteTimeLog(id: string): Promise<void> {
    const { error } = await supabase.from("time_logs").delete().eq("id", id);
    if (error) fail(error, "deleteTimeLog");
  }

  // ── Deliverables ─────────────────────────────────────────────
  async listDeliverables(opts?: { clientId?: string; projectId?: string }): Promise<Deliverable[]> {
    let q = supabase.from("deliverables").select("*").order("delivered_at", { ascending: false });
    if (opts?.clientId)       q = q.eq("client_id", opts.clientId);
    else if (opts?.projectId) q = q.eq("project_id", opts.projectId);
    const { data, error } = await q;
    if (error) fail(error, "listDeliverables");
    return (data as DeliverableRow[]).map(fromDeliverableRow);
  }
  async createDeliverable(input: DeliverableInput): Promise<Deliverable> {
    const row = { id: uuid(), created_at: now(), ...toDeliverableRow(input) };
    const { data, error } = await supabase.from("deliverables").insert(row).select().single();
    if (error) fail(error, "createDeliverable");
    return fromDeliverableRow(data as DeliverableRow);
  }
  async updateDeliverable(id: string, input: Partial<DeliverableInput>): Promise<Deliverable> {
    const { data, error } = await supabase.from("deliverables").update(toDeliverableRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateDeliverable");
    return fromDeliverableRow(data as DeliverableRow);
  }
  async deleteDeliverable(id: string): Promise<void> {
    const { error } = await supabase.from("deliverables").delete().eq("id", id);
    if (error) fail(error, "deleteDeliverable");
  }

  // ── Books ────────────────────────────────────────────────────
  async listBooks(opts?: { status?: Book["status"] }): Promise<Book[]> {
    let q = supabase.from("books").select("*").order("created_at", { ascending: false });
    if (opts?.status) q = q.eq("status", opts.status);
    const { data, error } = await q;
    if (error) fail(error, "listBooks");
    return (data as BookRow[]).map(fromBookRow);
  }
  async getBook(id: string): Promise<Book | undefined> {
    const { data, error } = await supabase.from("books").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getBook");
    return data ? fromBookRow(data as BookRow) : undefined;
  }
  async createBook(input: BookInput): Promise<Book> {
    const row = { id: uuid(), created_at: now(), ...toBookRow(input) };
    const { data, error } = await supabase.from("books").insert(row).select().single();
    if (error) fail(error, "createBook");
    return fromBookRow(data as BookRow);
  }
  async updateBook(id: string, input: Partial<BookInput>): Promise<Book> {
    const { data, error } = await supabase.from("books").update(toBookRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateBook");
    return fromBookRow(data as BookRow);
  }
  async deleteBook(id: string): Promise<void> {
    const { error } = await supabase.from("books").delete().eq("id", id);
    if (error) fail(error, "deleteBook");
  }

  // ── Movies ───────────────────────────────────────────────────
  async listMovies(opts?: { status?: Movie["status"] }): Promise<Movie[]> {
    let q = supabase.from("movies").select("*").order("created_at", { ascending: false });
    if (opts?.status) q = q.eq("status", opts.status);
    const { data, error } = await q;
    if (error) fail(error, "listMovies");
    return (data as MovieRow[]).map(fromMovieRow);
  }
  async getMovie(id: string): Promise<Movie | undefined> {
    const { data, error } = await supabase.from("movies").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getMovie");
    return data ? fromMovieRow(data as MovieRow) : undefined;
  }
  async createMovie(input: MovieInput): Promise<Movie> {
    const row = { id: uuid(), created_at: now(), ...toMovieRow(input) };
    const { data, error } = await supabase.from("movies").insert(row).select().single();
    if (error) fail(error, "createMovie");
    return fromMovieRow(data as MovieRow);
  }
  async updateMovie(id: string, input: Partial<MovieInput>): Promise<Movie> {
    const { data, error } = await supabase.from("movies").update(toMovieRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateMovie");
    return fromMovieRow(data as MovieRow);
  }
  async deleteMovie(id: string): Promise<void> {
    const { error } = await supabase.from("movies").delete().eq("id", id);
    if (error) fail(error, "deleteMovie");
  }

  // ── TV Shows ─────────────────────────────────────────────────
  async listTvShows(opts?: { status?: TvShow["status"] }): Promise<TvShow[]> {
    let q = supabase.from("tv_shows").select("*").order("created_at", { ascending: false });
    if (opts?.status) q = q.eq("status", opts.status) as typeof q;
    const { data, error } = await q;
    if (error) fail(error, "listTvShows");
    return (data as TvShowRow[]).map(fromTvShowRow);
  }

  async getTvShow(id: string): Promise<TvShow | undefined> {
    const { data, error } = await supabase.from("tv_shows").select("*").eq("id", id).single();
    if (error) return undefined;
    return fromTvShowRow(data as TvShowRow);
  }

  async createTvShow(data: TvShowInput): Promise<TvShow> {
    const row = toTvShowRow({ ...data, id: uuid(), createdAt: now() });
    const { data: d, error } = await supabase.from("tv_shows").insert(row).select().single();
    if (error) fail(error, "createTvShow");
    return fromTvShowRow(d as TvShowRow);
  }

  async updateTvShow(id: string, data: Partial<TvShowInput>): Promise<TvShow> {
    const row = toTvShowRow(data as TvShow);
    const { data: d, error } = await supabase.from("tv_shows").update(row).eq("id", id).select().single();
    if (error) fail(error, "updateTvShow");
    return fromTvShowRow(d as TvShowRow);
  }

  async deleteTvShow(id: string): Promise<void> {
    const { error } = await supabase.from("tv_shows").delete().eq("id", id);
    if (error) fail(error, "deleteTvShow");
  }

  // ── Journal Entries ──────────────────────────────────────────
  async listJournalEntries(opts?: { since?: string; until?: string }): Promise<JournalEntry[]> {
    let q = supabase.from("journal_entries").select("*").order("date", { ascending: false });
    if (opts?.since) q = q.gte("date", opts.since);
    if (opts?.until) q = q.lte("date", opts.until);
    const { data, error } = await q;
    if (error) fail(error, "listJournalEntries");
    return (data as JournalEntryRow[]).map(fromJournalEntryRow);
  }
  async getJournalEntry(date: string): Promise<JournalEntry | undefined> {
    const { data, error } = await supabase.from("journal_entries").select("*").eq("date", date).maybeSingle();
    if (error) fail(error, "getJournalEntry");
    return data ? fromJournalEntryRow(data as JournalEntryRow) : undefined;
  }
  async upsertJournalEntry(data: JournalEntryInput & { id?: string }): Promise<JournalEntry> {
    const row = {
      id: data.id ?? uuid(),
      date: data.date,
      mood: data.mood ?? null,
      energy: data.energy ?? null,
      free_write: data.freeWrite ?? null,
      wins: data.wins ?? [],
      ideas: data.ideas ?? [],
      tomorrow_focus: data.tomorrowFocus ?? null,
      habits: data.habits ?? {},
      updated_at: now(),
    };
    const { data: out, error } = await supabase
      .from("journal_entries").upsert(row, { onConflict: "date" }).select().single();
    if (error) fail(error, "upsertJournalEntry");
    return fromJournalEntryRow(out as JournalEntryRow);
  }
  async deleteJournalEntry(id: string): Promise<void> {
    const { error } = await supabase.from("journal_entries").delete().eq("id", id);
    if (error) fail(error, "deleteJournalEntry");
  }

  // ── Problem Logs ─────────────────────────────────────────────
  async listProblemLogs(opts?: { entryDate?: string; tag?: string; search?: string }): Promise<ProblemLog[]> {
    let q = supabase.from("problem_logs").select("*").order("created_at", { ascending: false });
    if (opts?.entryDate) q = q.eq("entry_date", opts.entryDate);
    if (opts?.tag)       q = q.contains("tags", [opts.tag]);
    const { data, error } = await q;
    if (error) fail(error, "listProblemLogs");
    let results = (data as ProblemLogRow[]).map(fromProblemLogRow);
    if (opts?.search) {
      const s = opts.search.toLowerCase();
      results = results.filter((p) =>
        p.title.toLowerCase().includes(s) ||
        p.whatTheProblemWas?.toLowerCase().includes(s) ||
        p.context?.toLowerCase().includes(s) ||
        p.whatSolvedIt?.toLowerCase().includes(s)
      );
    }
    return results;
  }
  async getProblemLog(id: string): Promise<ProblemLog | undefined> {
    const { data, error } = await supabase.from("problem_logs").select("*").eq("id", id).maybeSingle();
    if (error) fail(error, "getProblemLog");
    return data ? fromProblemLogRow(data as ProblemLogRow) : undefined;
  }
  async createProblemLog(input: ProblemLogInput): Promise<ProblemLog> {
    const row = { id: uuid(), created_at: now(), updated_at: now(), ...toProblemLogRow(input) };
    const { data, error } = await supabase.from("problem_logs").insert(row).select().single();
    if (error) fail(error, "createProblemLog");
    return fromProblemLogRow(data as ProblemLogRow);
  }
  async updateProblemLog(id: string, input: Partial<ProblemLogInput>): Promise<ProblemLog> {
    const { data, error } = await supabase.from("problem_logs")
      .update({ ...toProblemLogRow(input), updated_at: now() }).eq("id", id).select().single();
    if (error) fail(error, "updateProblemLog");
    return fromProblemLogRow(data as ProblemLogRow);
  }
  async deleteProblemLog(id: string): Promise<void> {
    const { error } = await supabase.from("problem_logs").delete().eq("id", id);
    if (error) fail(error, "deleteProblemLog");
  }

  // ── Journal Habits ───────────────────────────────────────────
  async listJournalHabits(): Promise<JournalHabit[]> {
    const { data, error } = await supabase.from("journal_habits").select("*").order("order");
    if (error) fail(error, "listJournalHabits");
    return (data as JournalHabitRow[]).map(fromJournalHabitRow);
  }
  async createJournalHabit(input: JournalHabitInput): Promise<JournalHabit> {
    const row = { id: uuid(), created_at: now(), name: input.name, order: input.order ?? 0, active: input.active ?? true };
    const { data, error } = await supabase.from("journal_habits").insert(row).select().single();
    if (error) fail(error, "createJournalHabit");
    return fromJournalHabitRow(data as JournalHabitRow);
  }
  async updateJournalHabit(id: string, input: Partial<JournalHabitInput>): Promise<JournalHabit> {
    const { data, error } = await supabase.from("journal_habits").update(input).eq("id", id).select().single();
    if (error) fail(error, "updateJournalHabit");
    return fromJournalHabitRow(data as JournalHabitRow);
  }
  async deleteJournalHabit(id: string): Promise<void> {
    const { error } = await supabase.from("journal_habits").delete().eq("id", id);
    if (error) fail(error, "deleteJournalHabit");
  }
  async reorderJournalHabits(orderedIds: string[]): Promise<void> {
    const results = await Promise.all(
      orderedIds.map((id, i) => supabase.from("journal_habits").update({ order: i }).eq("id", id))
    );
    const failed = results.find(r => r.error);
    if (failed?.error) fail(failed.error, "reorderJournalHabits");
  }

  // ── ONE Project ──────────────────────────────────────────────
  async getActiveOneProject(): Promise<OneProject | undefined> {
    const { data, error } = await supabase.from("one_project").select("*").eq("active", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) fail(error, "getActiveOneProject");
    return data ? fromOneProjectRow(data as OneProjectRow) : undefined;
  }
  async listOneProjects(): Promise<OneProject[]> {
    const { data, error } = await supabase.from("one_project").select("*").order("created_at", { ascending: false });
    if (error) fail(error, "listOneProjects");
    return (data as OneProjectRow[]).map(fromOneProjectRow);
  }
  async createOneProject(input: OneProjectInput): Promise<OneProject> {
    // Deactivate others first
    if (input.active) await supabase.from("one_project").update({ active: false }).eq("active", true);
    const row = { id: uuid(), created_at: now(), ...toOneProjectRow(input) };
    const { data, error } = await supabase.from("one_project").insert(row).select().single();
    if (error) fail(error, "createOneProject");
    return fromOneProjectRow(data as OneProjectRow);
  }
  async updateOneProject(id: string, input: Partial<OneProjectInput>): Promise<OneProject> {
    if (input.active) await supabase.from("one_project").update({ active: false }).eq("active", true).neq("id", id);
    const { data, error } = await supabase.from("one_project").update(toOneProjectRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateOneProject");
    return fromOneProjectRow(data as OneProjectRow);
  }
  async deleteOneProject(id: string): Promise<void> {
    const { error } = await supabase.from("one_project").delete().eq("id", id);
    if (error) fail(error, "deleteOneProject");
  }

  // ── Deep Work Logs ──────────────────────────────────────────
  async listDeepWorkLogs(opts?: { entryDate?: string }): Promise<DeepWorkLog[]> {
    let q = supabase.from("deep_work_logs").select("*").order("created_at", { ascending: false });
    if (opts?.entryDate) q = q.eq("entry_date", opts.entryDate);
    const { data, error } = await q;
    if (error) fail(error, "listDeepWorkLogs");
    return (data as DeepWorkLogRow[]).map(fromDeepWorkLogRow);
  }
  async createDeepWorkLog(input: DeepWorkLogInput): Promise<DeepWorkLog> {
    const row = { id: uuid(), created_at: now(), ...toDeepWorkLogRow(input) };
    const { data, error } = await supabase.from("deep_work_logs").insert(row).select().single();
    if (error) fail(error, "createDeepWorkLog");
    return fromDeepWorkLogRow(data as DeepWorkLogRow);
  }
  async updateDeepWorkLog(id: string, input: Partial<DeepWorkLogInput>): Promise<DeepWorkLog> {
    const { data, error } = await supabase.from("deep_work_logs").update(toDeepWorkLogRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateDeepWorkLog");
    return fromDeepWorkLogRow(data as DeepWorkLogRow);
  }
  async deleteDeepWorkLog(id: string): Promise<void> {
    const { error } = await supabase.from("deep_work_logs").delete().eq("id", id);
    if (error) fail(error, "deleteDeepWorkLog");
  }

  // ── Urge Logs ───────────────────────────────────────────────
  async listUrgeLogs(opts?: { entryDate?: string }): Promise<UrgeLog[]> {
    let q = supabase.from("urge_logs").select("*").order("logged_at", { ascending: false });
    if (opts?.entryDate) q = q.eq("entry_date", opts.entryDate);
    const { data, error } = await q;
    if (error) fail(error, "listUrgeLogs");
    return (data as UrgeLogRow[]).map(fromUrgeLogRow);
  }
  async createUrgeLog(input: UrgeLogInput): Promise<UrgeLog> {
    const row = { id: uuid(), created_at: now(), entry_date: input.entryDate, urge: input.urge, avoiding: input.avoiding ?? null, logged_at: input.loggedAt };
    const { data, error } = await supabase.from("urge_logs").insert(row).select().single();
    if (error) fail(error, "createUrgeLog");
    return fromUrgeLogRow(data as UrgeLogRow);
  }
  async deleteUrgeLog(id: string): Promise<void> {
    const { error } = await supabase.from("urge_logs").delete().eq("id", id);
    if (error) fail(error, "deleteUrgeLog");
  }

  // ── Weekly Scorecards ───────────────────────────────────────
  async getWeeklyScorecard(weekStart: string): Promise<WeeklyScorecard | undefined> {
    const { data, error } = await supabase.from("weekly_scorecards").select("*").eq("week_start", weekStart).maybeSingle();
    if (error) fail(error, "getWeeklyScorecard");
    return data ? fromWeeklyScorecardRow(data as WeeklyScorecardRow) : undefined;
  }
  async listWeeklyScorecards(): Promise<WeeklyScorecard[]> {
    const { data, error } = await supabase.from("weekly_scorecards").select("*").order("week_start", { ascending: false });
    if (error) fail(error, "listWeeklyScorecards");
    return (data as WeeklyScorecardRow[]).map(fromWeeklyScorecardRow);
  }
  async upsertWeeklyScorecard(input: WeeklyScorecardInput & { id?: string }): Promise<WeeklyScorecard> {
    const row = {
      id: input.id ?? uuid(),
      week_start: input.weekStart,
      deep_work_score: input.deepWorkScore ?? null,
      shipped_score: input.shippedScore ?? null,
      one_project_score: input.oneProjectScore ?? null,
      notes: input.notes ?? null,
      updated_at: now(),
    };
    const { data, error } = await supabase.from("weekly_scorecards").upsert(row, { onConflict: "week_start" }).select().single();
    if (error) fail(error, "upsertWeeklyScorecard");
    return fromWeeklyScorecardRow(data as WeeklyScorecardRow);
  }

  // ── Ship Logs ───────────────────────────────────────────────
  async listShipLogs(opts?: { entryDate?: string; type?: ShipLog["type"] }): Promise<ShipLog[]> {
    let q = supabase.from("ship_logs").select("*").order("created_at", { ascending: false });
    if (opts?.entryDate) q = q.eq("entry_date", opts.entryDate);
    if (opts?.type)      q = q.eq("type", opts.type);
    const { data, error } = await q;
    if (error) fail(error, "listShipLogs");
    return (data as ShipLogRow[]).map(fromShipLogRow);
  }
  async createShipLog(input: ShipLogInput): Promise<ShipLog> {
    const row = { id: uuid(), created_at: now(), ...toShipLogRow(input) };
    const { data, error } = await supabase.from("ship_logs").insert(row).select().single();
    if (error) fail(error, "createShipLog");
    return fromShipLogRow(data as ShipLogRow);
  }
  async updateShipLog(id: string, input: Partial<ShipLogInput>): Promise<ShipLog> {
    const { data, error } = await supabase.from("ship_logs").update(toShipLogRow(input)).eq("id", id).select().single();
    if (error) fail(error, "updateShipLog");
    return fromShipLogRow(data as ShipLogRow);
  }
  async deleteShipLog(id: string): Promise<void> {
    const { error } = await supabase.from("ship_logs").delete().eq("id", id);
    if (error) fail(error, "deleteShipLog");
  }

  // ── Export / Import ──────────────────────────────────────────
  async exportAll(): Promise<ExportSnapshot> {
    const [c, p, t, l, d, b, m, tv, je, pl, jh, op, dw, ul, ws, sl] = await Promise.all([
      allRows("clients"),
      allRows("projects"),
      allRows("tasks"),
      allRows("time_logs"),
      allRows("deliverables"),
      allRows("books"),
      allRows("movies"),
      allRows("tv_shows"),
      allRows("journal_entries"),
      allRows("problem_logs"),
      allRows("journal_habits"),
      allRows("one_project"),
      allRows("deep_work_logs"),
      allRows("urge_logs"),
      allRows("weekly_scorecards"),
      allRows("ship_logs"),
    ]);
    return {
      version: 4 as const, exportedAt: now(),
      clients:       (c as ClientRow[]).map(fromClientRow),
      projects:      (p as ProjectRow[]).map(fromProjectRow),
      tasks:         (t as TaskRow[]).map(fromTaskRow),
      timeLogs:      (l as TimeLogRow[]).map(fromTimeLogRow),
      deliverables:  (d as DeliverableRow[]).map(fromDeliverableRow),
      books:         (b as BookRow[]).map(fromBookRow),
      movies:        (m as MovieRow[]).map(fromMovieRow),
      tvShows:       (tv as TvShowRow[]).map(fromTvShowRow),
      journalEntries: (je as JournalEntryRow[]).map(fromJournalEntryRow),
      problemLogs:   (pl as ProblemLogRow[]).map(fromProblemLogRow),
      journalHabits: (jh as JournalHabitRow[]).map(fromJournalHabitRow),
      oneProjects:      (op as OneProjectRow[]).map(fromOneProjectRow),
      deepWorkLogs:     (dw as DeepWorkLogRow[]).map(fromDeepWorkLogRow),
      urgeLogs:         (ul as UrgeLogRow[]).map(fromUrgeLogRow),
      weeklyScorecards: (ws as WeeklyScorecardRow[]).map(fromWeeklyScorecardRow),
      shipLogs:         (sl as ShipLogRow[]).map(fromShipLogRow),
    };
  }

  async importAll(snapshot: ExportSnapshot, merge = false): Promise<void> {
    if (!merge) await this.clearAll();
    await Promise.all([
      putRows("clients", snapshot.clients.map(e => ({ ...toClientRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("books", snapshot.books.map(e => ({ ...toBookRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("movies", snapshot.movies.map(e => ({ ...toMovieRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("tv_shows", (snapshot.tvShows ?? []).map(e => ({ ...toTvShowRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("journal_entries", (snapshot.journalEntries ?? []).map(e => ({
        id: e.id, date: e.date, mood: e.mood ?? null, energy: e.energy ?? null,
        free_write: e.freeWrite ?? null, wins: e.wins, ideas: e.ideas,
        tomorrow_focus: e.tomorrowFocus ?? null, habits: e.habits,
        updated_at: e.updatedAt, created_at: e.createdAt,
      })), "date"),
      putRows("problem_logs", (snapshot.problemLogs ?? []).map(e => ({
        ...toProblemLogRow(e), id: e.id, created_at: e.createdAt, updated_at: e.updatedAt,
      }))),
      putRows("journal_habits", (snapshot.journalHabits ?? []).map(e => ({
        id: e.id, name: e.name, order: e.order, active: e.active, created_at: e.createdAt,
      }))),
      putRows("one_project", (snapshot.oneProjects ?? []).map(e => ({ ...toOneProjectRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("deep_work_logs", (snapshot.deepWorkLogs ?? []).map(e => ({ ...toDeepWorkLogRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("urge_logs", (snapshot.urgeLogs ?? []).map(e => ({
        id: e.id, entry_date: e.entryDate, urge: e.urge, avoiding: e.avoiding ?? null, logged_at: e.loggedAt, created_at: e.createdAt,
      }))),
      putRows("weekly_scorecards", (snapshot.weeklyScorecards ?? []).map(e => ({
        id: e.id, week_start: e.weekStart, deep_work_score: e.deepWorkScore ?? null, shipped_score: e.shippedScore ?? null,
        one_project_score: e.oneProjectScore ?? null, notes: e.notes ?? null, created_at: e.createdAt, updated_at: e.updatedAt,
      })), "week_start"),
      putRows("ship_logs", (snapshot.shipLogs ?? []).map(e => ({ ...toShipLogRow(e), id: e.id, created_at: e.createdAt }))),
    ]);
    await Promise.all([
      putRows("projects", snapshot.projects.map(e => ({ ...toProjectRow(e), id: e.id, created_at: e.createdAt }))),
    ]);
    await Promise.all([
      putRows("tasks", snapshot.tasks.map(e => ({ ...toTaskRow(e), id: e.id, order: e.order, created_at: e.createdAt }))),
      putRows("time_logs", snapshot.timeLogs.map(e => ({ ...toTimeLogRow(e), id: e.id, created_at: e.createdAt }))),
      putRows("deliverables", snapshot.deliverables.map(e => ({ ...toDeliverableRow(e), id: e.id, created_at: e.createdAt }))),
    ]);
  }

  async clearAll(): Promise<void> {
    for (const table of [
      "tasks", "time_logs", "deliverables", "projects", "clients", "books", "movies", "tv_shows",
      "journal_entries", "problem_logs", "journal_habits", "one_project", "deep_work_logs", "urge_logs", "weekly_scorecards", "ship_logs",
    ]) {
      const { error } = await supabase.from(table).delete().not("id", "is", null);
      if (error && !neverCreated(error)) fail(error, `clearAll ${table}`);
    }
  }
}

export const supabaseRepo: DataRepository = new SupabaseRepository();
