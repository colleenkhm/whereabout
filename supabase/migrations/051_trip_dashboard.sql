-- Whereabout: trip dashboard (#11), added 2026-12-16.
--
-- get_trip: one trip with its stops, for anyone who can see the owner's
-- profile (same can_view_profile check as get_profile_trips).
-- checklist_items: pre-trip checklist, owner only. Not exposed to profile
-- viewers: tasks like "renew passport" are personal.
-- Per-stop arrival dates use the existing trip_countries.arrival_date.

-- ---------------------------------------------------------------- checklist

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  is_done boolean not null default false,
  due_date date,
  source text not null default 'user' check (source in ('template', 'user', 'country_prep')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists checklist_items_trip_idx on public.checklist_items (trip_id, created_at);

create or replace trigger trg_set_updated_at
  before update on public.checklist_items
  for each row execute function public.set_updated_at();

alter table public.checklist_items enable row level security;

drop policy if exists "checklist_items_all_own" on public.checklist_items;
create policy "checklist_items_all_own" on public.checklist_items
  for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select auth.uid())));

revoke all on public.checklist_items from anon;

-- ---------------------------------------------------------------- get_trip

-- Zero rows when missing or not visible; the client can't tell which.
create or replace function public.get_trip(p_id uuid)
returns table (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_theme text,
  name text,
  start_date date,
  end_date date,
  photo_path text,
  stops jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.owner_id, p.display_name, p.theme, t.name, t.start_date, t.end_date, t.photo_path,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('country_id', tc.country_id, 'arrival_date', tc.arrival_date)
        order by tc.sort_order, tc.country_id
      )
      from public.trip_countries tc
      where tc.trip_id = t.id
    ), '[]'::jsonb)
  from public.trips t
  join public.profiles p on p.id = t.owner_id
  where t.id = p_id and public.can_view_profile(t.owner_id);
$$;

revoke execute on function public.get_trip(uuid) from public;
grant execute on function public.get_trip(uuid) to anon, authenticated;
