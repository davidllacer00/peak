-- Fase 1: perfil y preferencias, rutas favoritas y rutas hechas.
-- Solo crea tres tablas nuevas. No modifica ni borra nada (trips, trip_items y las cuentas quedan igual).
-- Se aplica entera o no se aplica. Cada persona solo ve y cambia sus propias filas (RLS).
--
-- route_id es el identificador que usa la web (p. ej. 'osm-17870802'): no depende de que el
-- catálogo de rutas esté cargado. Las tablas perfil_usuario y ejecuciones del motor no se usan aquí.

begin;

create table public.perfiles (
  user_id              uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nombre               text not null default '' check (char_length(nombre) <= 40),
  avatar               smallint not null default 0 check (avatar between 0 and 20),
  experiencia          text not null default '' check (experiencia in ('', 'nueva', 'ocasional', 'habitual', 'experta')),
  forma                text not null default '' check (forma in ('', 'baja', 'media', 'buena', 'muy_buena')),
  nivel                text not null default '' check (nivel in ('', 'tranquilo', 'normal', 'fuerte')),
  transporte           text not null default '' check (transporte in ('', 'coche', 'transporte_publico')),
  zonas                text[] not null default '{}',
  tipos                text[] not null default '{}',
  objetivos            text[] not null default '{}',
  comentarios          boolean not null default true,
  unidades             text not null default 'km' check (unidades in ('km', 'mi')),
  menos_transparencia  boolean not null default false,
  menos_movimiento     boolean not null default false,
  completado           boolean not null default false,
  updated_at           timestamptz not null default now()
);

create table public.favoritas (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  route_id    text not null check (char_length(route_id) between 1 and 60),
  created_at  timestamptz not null default now(),
  primary key (user_id, route_id)
);

create table public.rutas_hechas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  route_id    text not null check (char_length(route_id) between 1 and 60),
  fecha       date not null default current_date,
  -- copia de los datos de la ruta en ese momento, para estadísticas y logros
  nombre      text not null check (char_length(nombre) between 1 and 200),
  zona        text not null default '',
  km          numeric(6, 2) not null check (km >= 0),
  desnivel_m  integer not null default 0 check (desnivel_m >= 0),
  minutos     integer check (minutos > 0),
  created_at  timestamptz not null default now()
);
create index rutas_hechas_usuario_idx on public.rutas_hechas (user_id, fecha desc);

alter table public.perfiles     enable row level security;
alter table public.favoritas    enable row level security;
alter table public.rutas_hechas enable row level security;

revoke all on public.perfiles, public.favoritas, public.rutas_hechas from anon, authenticated;
grant select, insert, update, delete on public.perfiles, public.favoritas, public.rutas_hechas to authenticated;

create policy "perfil propio" on public.perfiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "favoritas propias" on public.favoritas for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "rutas hechas propias" on public.rutas_hechas for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
