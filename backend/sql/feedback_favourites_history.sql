-- GardenLens: Feedback, Favourites and Recognition History tables
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again: everything uses "if not exists".
--
-- The Express backend uses the service role key, so it can read and write
-- these tables. Row level security is turned on with no policies, which
-- blocks direct access from the browser (anon key). All access goes through
-- the backend, the same way as the contributions table.


-- 1. Feedback --------------------------------------------------------------
-- Users submit comments; the Platform Manager views them.
create table if not exists public.feedback (
    id bigint generated always as identity primary key,
    user_id uuid references public.profiles(id) on delete set null,
    comments text not null check (char_length(comments) between 1 and 2000),
    status text not null default 'new' check (status in ('new', 'reviewed')),
    created_at timestamptz not null default now()
);

create index if not exists feedback_created_at_idx
    on public.feedback (created_at desc);

alter table public.feedback enable row level security;


-- 2. Favourites (bookmarks) -----------------------------------------------
-- One row per user per saved storycard.
create table if not exists public.favourites (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles(id) on delete cascade,
    storycard_id bigint not null references public.storycards(id) on delete cascade,
    created_at timestamptz not null default now(),
    unique (user_id, storycard_id)
);

create index if not exists favourites_user_idx
    on public.favourites (user_id, created_at desc);

alter table public.favourites enable row level security;


-- 3. Recognition history ---------------------------------------------------
-- Saved straight after each successful recognition (right or wrong).
-- image_data holds a small JPEG thumbnail of the user's photo.
create table if not exists public.recognition_history (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles(id) on delete cascade,
    class_code text,
    class_name text not null,
    display_name text not null,
    confidence numeric(5, 4) check (confidence between 0 and 1),
    storycard_id bigint references public.storycards(id) on delete set null,
    image_data text,
    recognised_at timestamptz not null default now()
);

create index if not exists recognition_history_user_idx
    on public.recognition_history (user_id, recognised_at desc);

alter table public.recognition_history enable row level security;
