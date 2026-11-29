-- Hojra reservations
--
-- Everything lives in the private `hojra` schema, which the Supabase Data API
-- does not expose. The website reaches it only through the `public.hojra_*`
-- functions below, and every one of them requires the server-side secret
-- (HOJRA_DB_SECRET). The secret's SHA-256 hash is stored in hojra.settings;
-- it is inserted separately so it never lands in the repository.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists hojra;
revoke all on schema hojra from public, anon, authenticated;

-- ── Settings (single row) ────────────────────────────────────────────
create table if not exists hojra.settings (
  id                  boolean primary key default true check (id),
  api_secret_hash     bytea   not null,
  slot_capacity       int     not null default 40 check (slot_capacity > 0),   -- covers per 30-min slot
  max_party           int     not null default 10 check (max_party > 0),       -- largest online booking
  booking_window_days int     not null default 90 check (booking_window_days > 0)
);
alter table hojra.settings enable row level security;

-- ── Reservations ─────────────────────────────────────────────────────
create table if not exists hojra.reservations (
  id           uuid primary key default gen_random_uuid(),
  reference    text not null unique,
  booking_date date not null,
  booking_time time not null,
  covers       int  not null check (covers between 1 and 60),
  first_name   text not null check (char_length(first_name) between 1 and 80),
  last_name    text not null check (char_length(last_name) between 1 and 80),
  email        text check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), -- optional for staff phone bookings
  phone        text not null check (char_length(phone) between 5 and 40),
  occasion     text check (char_length(occasion) <= 80),
  dietary      text check (char_length(dietary) <= 500),
  notes        text check (char_length(notes) <= 1000),
  status       text not null default 'confirmed'
               check (status in ('confirmed', 'seated', 'completed', 'no_show', 'cancelled')),
  source       text not null default 'website' check (source in ('website', 'staff')),
  staff_note   text check (char_length(staff_note) <= 1000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists reservations_slot_idx on hojra.reservations (booking_date, booking_time);
alter table hojra.reservations enable row level security;

-- ── Helpers ──────────────────────────────────────────────────────────
create or replace function hojra.assert_secret(p_secret text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or not exists (
    select 1 from hojra.settings s
    where s.api_secret_hash = extensions.digest(p_secret, 'sha256')
  ) then
    raise exception 'unauthorised' using errcode = '28000';
  end if;
end $$;

-- covers that still occupy a table (cancelled and no-shows free the slot)
create or replace function hojra.slot_covers(p_date date, p_time time)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce(sum(r.covers), 0)::int from hojra.reservations r
  where r.booking_date = p_date and r.booking_time = p_time
    and r.status not in ('cancelled', 'no_show');
$$;

create or replace function hojra.to_json(r hojra.reservations)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'reference', r.reference,
    'date', r.booking_date, 'time', to_char(r.booking_time, 'HH24:MI'),
    'covers', r.covers, 'firstName', r.first_name, 'lastName', r.last_name,
    'email', r.email, 'phone', r.phone, 'occasion', r.occasion,
    'dietary', r.dietary, 'notes', r.notes, 'status', r.status,
    'source', r.source, 'staffNote', r.staff_note,
    'createdAt', r.created_at, 'updatedAt', r.updated_at
  );
$$;

-- ── API: availability for one date ───────────────────────────────────
-- p_times: the bookable slots for that date (computed by the app from opening hours)
create or replace function public.hojra_availability(p_secret text, p_date date, p_times time[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  cfg hojra.settings;
begin
  perform hojra.assert_secret(p_secret);
  select * into cfg from hojra.settings;
  return jsonb_build_object(
    'capacity', cfg.slot_capacity,
    'maxParty', cfg.max_party,
    'slots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'time', to_char(t, 'HH24:MI'),
        'booked', hojra.slot_covers(p_date, t)
      ) order by t)
      from unnest(p_times) as t
    ), '[]'::jsonb)
  );
end $$;

-- ── API: create a reservation ────────────────────────────────────────
-- Guest bookings respect capacity, party size and the booking window.
-- Staff bookings (p_source = 'staff') may override capacity and party size.
create or replace function public.hojra_create_reservation(p_secret text, p_booking jsonb, p_source text default 'website')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cfg      hojra.settings;
  v_date   date := (p_booking->>'date')::date;
  v_time   time := (p_booking->>'time')::time;
  v_covers int  := (p_booking->>'covers')::int;
  v_email  text := lower(trim(p_booking->>'email'));
  v_today  date := (now() at time zone 'Europe/London')::date;
  v_ref    text;
  v_row    hojra.reservations;
  v_staff  boolean := p_source = 'staff';
begin
  perform hojra.assert_secret(p_secret);
  select * into cfg from hojra.settings;

  if p_source not in ('website', 'staff') then raise exception 'invalid_source'; end if;
  if v_date < v_today then raise exception 'date_in_past'; end if;
  if not v_staff and v_date > v_today + cfg.booking_window_days then raise exception 'date_too_far'; end if;
  if not v_staff and v_covers > cfg.max_party then raise exception 'party_too_large'; end if;

  -- serialise bookings for the same slot so capacity can't be oversold
  perform pg_advisory_xact_lock(hashtext('hojra:' || v_date || ':' || v_time));

  if not v_staff and hojra.slot_covers(v_date, v_time) + v_covers > cfg.slot_capacity then
    raise exception 'slot_full';
  end if;

  if exists (
    select 1 from hojra.reservations r
    where r.email = v_email and r.booking_date = v_date and r.booking_time = v_time
      and r.status <> 'cancelled'
  ) then
    raise exception 'duplicate_booking';
  end if;

  loop
    v_ref := 'HJ-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
    exit when not exists (select 1 from hojra.reservations r where r.reference = v_ref);
  end loop;

  insert into hojra.reservations (
    reference, booking_date, booking_time, covers, first_name, last_name, email, phone,
    occasion, dietary, notes, source, staff_note
  ) values (
    v_ref, v_date, v_time, v_covers,
    trim(p_booking->>'firstName'), trim(p_booking->>'lastName'), v_email, trim(p_booking->>'phone'),
    nullif(trim(p_booking->>'occasion'), ''), nullif(trim(p_booking->>'dietary'), ''),
    nullif(trim(p_booking->>'notes'), ''), p_source, nullif(trim(p_booking->>'staffNote'), '')
  ) returning * into v_row;

  return hojra.to_json(v_row);
end $$;

-- ── API: staff list (inclusive date range) ───────────────────────────
create or replace function public.hojra_list_reservations(p_secret text, p_from date, p_to date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform hojra.assert_secret(p_secret);
  if p_to - p_from > 62 then raise exception 'range_too_large'; end if;
  return coalesce((
    select jsonb_agg(hojra.to_json(r) order by r.booking_date, r.booking_time, r.created_at)
    from hojra.reservations r
    where r.booking_date between p_from and p_to
  ), '[]'::jsonb);
end $$;

-- ── API: staff update status / note ──────────────────────────────────
create or replace function public.hojra_update_reservation(p_secret text, p_id uuid, p_status text, p_staff_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_row hojra.reservations;
begin
  perform hojra.assert_secret(p_secret);
  update hojra.reservations r set
    status     = coalesce(p_status, r.status),
    staff_note = case when p_staff_note is null then r.staff_note else nullif(trim(p_staff_note), '') end,
    updated_at = now()
  where r.id = p_id
  returning * into v_row;
  if v_row.id is null then raise exception 'not_found'; end if;
  return hojra.to_json(v_row);
end $$;

-- Only the secret-gated API functions are callable through the Data API.
revoke all on all functions in schema hojra from public, anon, authenticated;
revoke all on function public.hojra_availability(text, date, time[]) from public;
revoke all on function public.hojra_create_reservation(text, jsonb, text) from public;
revoke all on function public.hojra_list_reservations(text, date, date) from public;
revoke all on function public.hojra_update_reservation(text, uuid, text, text) from public;
grant execute on function public.hojra_availability(text, date, time[]) to anon;
grant execute on function public.hojra_create_reservation(text, jsonb, text) to anon;
grant execute on function public.hojra_list_reservations(text, date, date) to anon;
grant execute on function public.hojra_update_reservation(text, uuid, text, text) to anon;
-- Supabase grants new public functions to `authenticated` by default; signed-in
-- users of the shared project have no business calling these.
revoke execute on function public.hojra_availability(text, date, time[]) from authenticated;
revoke execute on function public.hojra_create_reservation(text, jsonb, text) from authenticated;
revoke execute on function public.hojra_list_reservations(text, date, date) from authenticated;
revoke execute on function public.hojra_update_reservation(text, uuid, text, text) from authenticated;

-- After applying, store the hash of HOJRA_DB_SECRET (run once, never commit the secret):
--   insert into hojra.settings (id, api_secret_hash)
--   values (true, extensions.digest('<HOJRA_DB_SECRET>', 'sha256'))
--   on conflict (id) do update set api_secret_hash = excluded.api_secret_hash;
