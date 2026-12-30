-- GardenLens: Trail Games table
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again: everything uses "if not exists".
--
-- One row per game played. The server picks the 3 plants, records the start
-- time, and finishes the game when the 3rd plant is found, so the leaderboard
-- time is measured by the server (not the browser).
-- Row level security is on with no policies: all access goes through the
-- Express backend (service role key), same as the other tables.

create table if not exists public.trail_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    trail_id text not null check (trail_id in ('ginger', 'symphony')),
    targets text[] not null,
    found text[] not null default '{}',
    status text not null default 'in_progress'
        check (status in ('in_progress', 'completed')),
    started_at timestamptz not null default now(),
    finished_at timestamptz,
    duration_ms integer check (duration_ms >= 0)
);

create index if not exists trail_sessions_leaderboard_idx
    on public.trail_sessions (trail_id, duration_ms)
    where status = 'completed';

create index if not exists trail_sessions_user_idx
    on public.trail_sessions (user_id, started_at desc);

alter table public.trail_sessions enable row level security;
