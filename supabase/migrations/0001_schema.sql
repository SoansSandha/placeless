-- Placeless — canonical schema (idempotent).
-- The production project's four base tables were made in the dashboard; this file documents
-- them, adds the columns the game logic needs, and adds player_presence. Safe to re-run.

create extension if not exists pgcrypto; -- gen_random_uuid()

-- rooms -----------------------------------------------------------------------
create table if not exists public.rooms (
  id               uuid primary key default gen_random_uuid(),
  room_code        text not null unique,
  status           text not null default 'lobby'
                     check (status in ('lobby', 'playing', 'voting', 'ended')),
  location         text,                       -- null until a round starts; never exposed to anon
  timer_duration   int  not null default 8 check (timer_duration between 3 and 15),
  round_count      int  not null default 5 check (round_count between 1 and 10),
  current_round    int  not null default 1,    -- which round of round_count we are on
  winner           text check (winner in ('spy', 'players')),
  started_at       timestamptz,                -- set when the main game clock starts
  voting_started_at timestamptz,               -- set when a vote is called; anchors the vote timer
  created_at       timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);

-- columns added for game logic (no-ops if they already exist)
alter table public.rooms add column if not exists current_round int not null default 1;
alter table public.rooms add column if not exists winner text;
alter table public.rooms add column if not exists voting_started_at timestamptz;
alter table public.rooms add column if not exists round_count int not null default 5;

-- players ---------------------------------------------------------------------
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  player_uuid uuid not null,                   -- anonymous identity (bearer secret); never exposed
  room_code   text not null references public.rooms(room_code) on delete cascade,
  username    text not null,
  is_host     boolean not null default false,
  is_spy      boolean not null default false,  -- never exposed to anon (column grant below)
  is_ready    boolean not null default false,
  wants_vote  boolean not null default false,  -- has this player called for a vote this round
  score       int not null default 0,          -- points accumulated across the game's rounds
  joined_at   timestamptz not null default now(),
  unique (player_uuid, room_code)              -- one row per human per room
);

-- columns added for game logic (no-ops if they already exist). They must come after
-- the create table above: on a fresh database, altering players before it exists
-- fails with "relation public.players does not exist".
alter table public.players add column if not exists score int not null default 0;
alter table public.players add column if not exists wants_vote boolean not null default false;

-- no two players share a display name within the same room (case-insensitive)
create unique index if not exists players_room_username_uidx
  on public.players (room_code, lower(username));

create index if not exists players_room_idx on public.players (room_code);

-- votes -----------------------------------------------------------------------
create table if not exists public.votes (
  id         uuid primary key default gen_random_uuid(),
  room_code  text not null references public.rooms(room_code) on delete cascade,
  round      int  not null,
  voter_id   uuid not null references public.players(id) on delete cascade,
  accused_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (room_code, round, voter_id)          -- one vote per player per round
);

create index if not exists votes_room_round_idx on public.votes (room_code, round);

-- player_presence --------------------------------------------------------------
-- When each player's browser last sent a heartbeat (see heartbeat in 0003). Private: the
-- browser can't read it (0002), and it stays out of the realtime feed (0004), so heartbeats
-- never make every player refetch.
create table if not exists public.player_presence (
  player_id    uuid primary key references public.players(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

-- events (debug / replay) -----------------------------------------------------
create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  room_code  text not null references public.rooms(room_code) on delete cascade,
  type       text not null,
  payload    jsonb,
  created_at timestamptz not null default now()
);
