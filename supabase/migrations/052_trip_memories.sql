-- Whereabout: past-trip memories (#11), added 2026-12-16.
--
-- trips.notes: free-text notes from the trip. trip_photos: a gallery per
-- trip, separate from trips.photo_path (the postcard cover). Both are
-- readable by anyone who can see the owner's profile, through get_trip;
-- files live in the existing trip-photos bucket under the owner's folder,
-- so the 050 storage policies already cover them.

alter table public.trips
  add column if not exists notes text check (char_length(notes) <= 5000);

create table if not exists public.trip_photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  path text not null unique check (char_length(path) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists trip_photos_trip_idx on public.trip_photos (trip_id, created_at);

alter table public.trip_photos enable row level security;

drop policy if exists "trip_photos_all_own" on public.trip_photos;
create policy "trip_photos_all_own" on public.trip_photos
  for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = (select auth.uid())));

revoke all on public.trip_photos from anon;

-- get_trip gains notes and photos; the return type changes, so drop first.
drop function if exists public.get_trip(uuid);

create function public.get_trip(p_id uuid)
returns table (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_theme text,
  name text,
  start_date date,
  end_date date,
  photo_path text,
  notes text,
  stops jsonb,
  photos jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.owner_id, p.display_name, p.theme, t.name, t.start_date, t.end_date, t.photo_path, t.notes,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('country_id', tc.country_id, 'arrival_date', tc.arrival_date)
        order by tc.sort_order, tc.country_id
      )
      from public.trip_countries tc
      where tc.trip_id = t.id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object('id', ph.id, 'path', ph.path) order by ph.created_at)
      from public.trip_photos ph
      where ph.trip_id = t.id
    ), '[]'::jsonb)
  from public.trips t
  join public.profiles p on p.id = t.owner_id
  where t.id = p_id and public.can_view_profile(t.owner_id);
$$;

revoke execute on function public.get_trip(uuid) from public;
grant execute on function public.get_trip(uuid) to anon, authenticated;
