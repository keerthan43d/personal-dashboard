-- ─── Vision Board 2027 ──────────────────────────────────────────
-- One row per goal per day, plus the stage of each sub goal.
-- Single-user app: RLS disabled like the rest. Safe to run twice.

create table if not exists vision_logs (
  log_date   text not null,                      -- yyyy-MM-dd
  goal       text not null,                      -- metametics | subbi | fitness | lodge | solanki | books
  amount     numeric not null default 0,         -- rupees, kg or pages
  minutes    integer not null default 0,         -- time spent that day
  note       text not null default '',           -- what I worked on / what I read
  classes    jsonb not null default '[]'::jsonb, -- fitness: grappling | mma | lifting
  rest       boolean not null default false,     -- fitness: chosen rest day of that week
  updated_at timestamptz not null default now(),
  primary key (log_date, goal)
);

create table if not exists vision_subgoals (
  key          text primary key,                 -- thailand | japan | be6 | wako
  stage        integer not null default 0,       -- 0..3
  target_month text not null default '',         -- yyyy-MM
  updated_at   timestamptz not null default now()
);

alter table vision_logs     disable row level security;
alter table vision_subgoals disable row level security;

notify pgrst, 'reload schema';
