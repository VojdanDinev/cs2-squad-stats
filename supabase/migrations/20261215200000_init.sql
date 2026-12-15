create table public.players (
  id text primary key,              -- FACEIT player ID
  nickname text not null,
  elo integer,
  level integer,
  last_synced_at timestamptz
);

create table public.matches (
  id text primary key,              -- FACEIT match ID, so a match is only stored once
  map text not null,
  finished_at timestamptz not null,
  rounds integer not null,
  team1_name text not null,
  team1_score integer not null,
  team2_name text not null,
  team2_score integer not null
);

-- One row per player per match. Includes all ten players, so player_id
-- is deliberately not a foreign key to our squad in public.players.
create table public.match_players (
  match_id text not null references public.matches (id) on delete cascade,
  player_id text not null,
  nickname text not null,
  team smallint not null check (team in (1, 2)),
  won boolean not null,
  kills integer not null,
  deaths integer not null,
  assists integer not null,
  headshots integer not null,
  adr numeric,
  primary key (match_id, player_id)
);
create index match_players_player_idx on public.match_players (player_id);

-- FACEIT has no ELO per match, so each sync records the current value.
create table public.elo_snapshots (
  id bigint generated always as identity primary key,
  player_id text not null references public.players (id) on delete cascade,
  elo integer not null,
  recorded_at timestamptz not null default now()
);

-- The browser may read everything and write nothing. Only the Edge Function writes.
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.elo_snapshots enable row level security;

create policy "public read" on public.players for select using (true);
create policy "public read" on public.matches for select using (true);
create policy "public read" on public.match_players for select using (true);
create policy "public read" on public.elo_snapshots for select using (true);

revoke all on public.players, public.matches, public.match_players, public.elo_snapshots from anon, authenticated;
grant select on public.players, public.matches, public.match_players, public.elo_snapshots to anon, authenticated;
grant all on public.players, public.matches, public.match_players, public.elo_snapshots to service_role;
