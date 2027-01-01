-- ============================================================================
-- Our Little Countdown 2027 — Supabase Schema & Migrations
-- Real-time 2-Player Multiplayer Winter Wonderland for Couples
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Rooms Table (Strictly 2 players max per room)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) between 4 and 12),
  sign_text text not null default 'Our Little World ♥' check (char_length(sign_text) <= 60),
  celebration_title text not null default 'HAPPY NEW YEAR 2027!' check (char_length(celebration_title) <= 80),
  celebration_subtitle text not null default 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥' check (char_length(celebration_subtitle) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure columns exist if upgrading an existing rooms table
alter table public.rooms add column if not exists celebration_title text not null default 'HAPPY NEW YEAR 2027!';
alter table public.rooms add column if not exists celebration_subtitle text not null default 'อีกหนึ่งปีที่เราได้อยู่ด้วยกัน ♥';

create index if not exists idx_rooms_code on public.rooms (code);

-- 2. Room Players Table (Tracks the two players and preserves reconnect state)
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  player_token text not null,
  display_name text not null check (char_length(display_name) between 1 and 32),
  character_type text not null check (character_type in ('bunny', 'cat', 'pig')),
  pos_x double precision not null default 0,
  pos_z double precision not null default 2.5,
  rotation_y double precision not null default 0,
  current_activity text not null default 'none',
  current_emote text not null default 'idle',
  marshmallow_stage text not null default 'none',
  is_online boolean not null default true,
  last_seen_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  unique (room_code, player_token)
);

create index if not exists idx_room_players_room_code on public.room_players (room_code);

-- 3. Trigger enforcing strictly AT MOST 2 active players per room
create or replace function public.enforce_two_players_per_room()
returns trigger
language plpgsql
security definer
as $$
declare
  existing_count integer;
begin
  -- Allow updates to an already-registered player_token in the room
  if exists (
    select 1 from public.room_players
    where room_code = new.room_code and player_token = new.player_token
  ) then
    return new;
  end if;

  -- Free slots left behind by players who went offline or closed the browser
  delete from public.room_players
  where room_code = new.room_code
    and player_token <> new.player_token
    and (is_online = false or last_seen_at < now() - interval '20 seconds');

  select count(*) into existing_count
  from public.room_players
  where room_code = new.room_code;

  if existing_count >= 2 then
    raise exception 'ROOM_FULL: This private countdown room already has 2 players.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_two_players on public.room_players;
create trigger trg_enforce_two_players
before insert on public.room_players
for each row
execute function public.enforce_two_players_per_room();

-- 4. Room Messages Table (Persists chat & floating speech bubble messages)
create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  sender_token text not null,
  sender_name text not null check (char_length(sender_name) between 1 and 32),
  sender_character text not null check (sender_character in ('bunny', 'cat', 'pig')),
  content text not null check (char_length(content) between 1 and 300),
  message_kind text not null default 'chat' check (message_kind in ('chat', 'bubble', 'gift', 'system')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_room_messages_room_created
  on public.room_messages (room_code, created_at asc);

-- 5. Atomic RPC to Create or Join a Room safely with 2-player validation
create or replace function public.join_or_reconnect_room(
  p_room_code text,
  p_player_token text,
  p_display_name text,
  p_character_type text,
  p_create_if_missing boolean default false
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_room public.rooms;
  v_player public.room_players;
  v_count integer;
begin
  -- Normalize code
  p_room_code := upper(trim(p_room_code));

  select * into v_room from public.rooms where code = p_room_code;

  if v_room.id is null then
    if not p_create_if_missing then
      raise exception 'ROOM_NOT_FOUND: Room % does not exist.', p_room_code;
    end if;

    insert into public.rooms (code)
    values (p_room_code)
    returning * into v_room;
  else
    -- Refresh room activity timestamp so active rooms are never expired
    update public.rooms
    set updated_at = now()
    where id = v_room.id
    returning * into v_room;
  end if;

  -- Opportunistically remove rooms abandoned for > 7 days (fast indexed delete)
  delete from public.rooms r
  where r.code <> p_room_code
    and r.updated_at < now() - interval '7 days'
    and not exists (
      select 1 from public.room_players p
      where p.room_code = r.code
        and p.is_online = true
        and p.last_seen_at >= now() - interval '1 minute'
    );

  -- Clean up any offline or stale player slots so returning players can rejoin smoothly
  delete from public.room_players
  where room_code = p_room_code
    and player_token <> p_player_token
    and (is_online = false or last_seen_at < now() - interval '20 seconds');

  -- Check if returning player
  select * into v_player
  from public.room_players
  where room_code = p_room_code and player_token = p_player_token;

  if v_player.id is not null then
    update public.room_players
    set display_name = p_display_name,
        character_type = p_character_type,
        is_online = true,
        last_seen_at = now()
    where id = v_player.id
    returning * into v_player;
  else
    select count(*) into v_count
    from public.room_players
    where room_code = p_room_code;

    if v_count >= 2 then
      raise exception 'ROOM_FULL: Room % already has 2 players.', p_room_code;
    end if;

    insert into public.room_players (
      room_code,
      player_token,
      display_name,
      character_type,
      pos_x,
      pos_z
    )
    values (
      p_room_code,
      p_player_token,
      p_display_name,
      p_character_type,
      case when v_count = 0 then -1.4 else 1.4 end,
      2.8
    )
    returning * into v_player;
  end if;

  return jsonb_build_object(
    'room', to_jsonb(v_room),
    'player', to_jsonb(v_player)
  );
end;
$$;

-- 6. Row Level Security (RLS)
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.room_messages enable row level security;

-- Couple rooms use secret room codes shared via private invite URL.
-- Policies restrict payloads to valid structure and non-empty room codes.
drop policy if exists "Allow public read rooms by code" on public.rooms;
create policy "Allow public read rooms by code"
  on public.rooms for select
  using (true);

drop policy if exists "Allow public insert rooms" on public.rooms;
create policy "Allow public insert rooms"
  on public.rooms for insert
  with check (char_length(code) between 4 and 12);

drop policy if exists "Allow public update room sign" on public.rooms;
create policy "Allow public update room sign"
  on public.rooms for update
  using (true)
  with check (char_length(sign_text) <= 60);

drop policy if exists "Allow read room players" on public.room_players;
create policy "Allow read room players"
  on public.room_players for select
  using (true);

drop policy if exists "Allow insert room players under limit" on public.room_players;
create policy "Allow insert room players under limit"
  on public.room_players for insert
  with check (char_length(display_name) between 1 and 32);

drop policy if exists "Allow update own player state" on public.room_players;
create policy "Allow update own player state"
  on public.room_players for update
  using (true);

drop policy if exists "Allow delete room players" on public.room_players;
create policy "Allow delete room players"
  on public.room_players for delete
  using (true);

drop policy if exists "Allow read room messages" on public.room_messages;
create policy "Allow read room messages"
  on public.room_messages for select
  using (true);

drop policy if exists "Allow insert room messages" on public.room_messages;
create policy "Allow insert room messages"
  on public.room_messages for insert
  with check (char_length(content) between 1 and 300);

-- Ensure existing tables accept the new 'pig' character option as well
alter table public.room_players drop constraint if exists room_players_character_type_check;
alter table public.room_players add constraint room_players_character_type_check
  check (character_type in ('bunny', 'cat', 'pig'));

alter table public.room_messages drop constraint if exists room_messages_sender_character_check;
alter table public.room_messages add constraint room_messages_sender_character_check
  check (sender_character in ('bunny', 'cat', 'pig'));

-- 7. Enable Supabase Realtime on tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'room_players'
  ) then
    alter publication supabase_realtime add table public.room_players;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'room_messages'
  ) then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;

-- 8. Automatic 7-Day Inactive Room Cleanup (TTL)
create index if not exists idx_rooms_updated_at on public.rooms (updated_at);

create or replace function public.touch_room_updated_at()
returns trigger
language plpgsql
security definer
as $$
begin
  update public.rooms
  set updated_at = now()
  where code = new.room_code;
  return new;
end;
$$;

drop trigger if exists trg_touch_room_on_message on public.room_messages;
create trigger trg_touch_room_on_message
after insert on public.room_messages
for each row
execute function public.touch_room_updated_at();

create or replace function public.cleanup_inactive_rooms()
returns integer
language plpgsql
security definer
as $$
declare
  deleted_count integer;
begin
  delete from public.rooms r
  where r.updated_at < now() - interval '7 days'
    and not exists (
      select 1 from public.room_players p
      where p.room_code = r.code
        and p.is_online = true
        and p.last_seen_at >= now() - interval '1 minute'
    );
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

-- Optional daily scheduled cleanup via pg_cron (if pg_cron extension is enabled in Supabase)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('cleanup-inactive-countdown-rooms')
    where exists (
      select 1 from cron.job where jobname = 'cleanup-inactive-countdown-rooms'
    );
    perform cron.schedule(
      'cleanup-inactive-countdown-rooms',
      '0 3 * * *',
      'select public.cleanup_inactive_rooms();'
    );
  end if;
exception when others then
  -- Safe fallback: lazy cleanup inside join_or_reconnect_room still runs automatically
  null;
end $$;
