-- Viajes de cada persona y sus listas. Cada cual solo ve y toca lo suyo (RLS).
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination text not null check (char_length(destination) between 1 and 80),
  start_date date,
  end_date date,
  transport text not null default 'coche' check (transport in ('coche', 'transporte_publico')),
  backpack_liters int not null default 20 check (backpack_liters between 5 and 100),
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  unique (id, user_id)
);

create table public.trip_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null,
  user_id uuid not null default auth.uid(),
  kind text not null check (kind in ('ruta', 'maleta', 'nota')),
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  -- la clave compuesta impide colgar elementos de un viaje ajeno
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);

create index trips_user_idx on public.trips (user_id, created_at desc);
create index trip_items_trip_idx on public.trip_items (trip_id, user_id);

alter table public.trips enable row level security;
alter table public.trip_items enable row level security;

revoke all on public.trips, public.trip_items from anon;
grant select, insert, update, delete on public.trips, public.trip_items to authenticated;

create policy "viajes propios" on public.trips for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "elementos propios" on public.trip_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
