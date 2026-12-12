-- =====================================================================
-- 2) Catálogo de rutas: rutas, perfil de elevación, puntos de interés y consejos
-- =====================================================================

create table public.rutas (
  id                         uuid primary key default gen_random_uuid(),
  slug                       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre                     text not null,
  descripcion                text,
  codigo_oficial             text,            -- p. ej. "PR-CV 59", "GR 7", "SL-CV 12"
  osm_relation_id            bigint unique,   -- relación de OpenStreetMap de la que sale el track
  provincia                  text check (provincia in ('Alicante', 'Castellón', 'Valencia')),
  comarca                    text,
  municipio_inicio           text,
  espacio_natural            text,            -- parque natural / paraje (útil para filtrar y para normativa)

  -- Geometría y métricas calculadas (scripts/ingest-routes.ts)
  punto_inicio               extensions.geography(Point, 4326),
  punto_fin                  extensions.geography(Point, 4326),
  track                      extensions.geography(LineString, 4326),
  circular                   boolean,
  distancia_km               numeric(6, 2) check (distancia_km > 0),
  desnivel_pos_m             integer check (desnivel_pos_m >= 0),
  desnivel_neg_m             integer check (desnivel_neg_m >= 0),
  altitud_min_m              integer,
  altitud_max_m              integer,
  pendiente_media_pct        numeric(4, 1),
  pendiente_max_pct          numeric(4, 1),
  duracion_estimada_min      integer check (duracion_estimada_min > 0),
  duracion_metodo            text not null default 'MIDE',  -- cómo se ha estimado (sin paradas)
  elevacion_fuente           text check (elevacion_fuente in ('gpx', 'open-meteo-dem')),

  -- Campos de criterio (rellenados y verificados por el equipo)
  dificultad                 public.dificultad_nivel,
  dificultad_tecnica         smallint check (dificultad_tecnica between 1 and 5),
  esfuerzo_fisico            smallint check (esfuerzo_fisico between 1 and 5),
  tipo_terreno               public.tipo_terreno[] not null default '{}',
  superficie_dominante       public.tipo_terreno,
  exposicion_sol             public.nivel_exposicion,
  sombra_pct                 smallint check (sombra_pct between 0 and 100),
  agua_disponible            boolean,
  agua_notas                 text,
  cobertura_movil            public.cobertura_movil,
  mejor_epoca                smallint[] not null default '{}'
                               check (mejor_epoca <@ '{1,2,3,4,5,6,7,8,9,10,11,12}'::smallint[]),
  meses_a_evitar             smallint[] not null default '{}'
                               check (meses_a_evitar <@ '{1,2,3,4,5,6,7,8,9,10,11,12}'::smallint[]),
  riesgos                    public.riesgo[] not null default '{}',
  apta_perros                boolean,
  apta_ninos                 boolean,
  orientacion_predominante   public.orientacion,

  -- Acceso
  aparcamiento_desc          text,
  aparcamiento_coste_eur     numeric(6, 2) check (aparcamiento_coste_eur >= 0),
  aparcamiento_plazas_aprox  integer check (aparcamiento_plazas_aprox >= 0),
  transporte_publico         text,

  -- Procedencia y licencia (OSM exige atribución ODbL)
  gpx_url                    text,
  fuente                     text not null,
  fuente_url                 text,
  licencia                   text not null,
  atribucion                 text not null,

  -- Calidad del dato
  verificada                 boolean not null default false,
  campos_pendientes          text[] not null default '{}',   -- qué falta revisar a mano
  estado                     public.estado_ruta not null default 'borrador',

  -- Búsqueda de texto libre en español
  busqueda                   tsvector generated always as (
                               to_tsvector('spanish'::regconfig,
                                 coalesce(nombre, '') || ' ' || coalesce(codigo_oficial, '') || ' ' ||
                                 coalesce(descripcion, '') || ' ' || coalesce(municipio_inicio, '') || ' ' ||
                                 coalesce(comarca, '') || ' ' || coalesce(espacio_natural, ''))
                             ) stored,

  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),

  constraint altitudes_coherentes check (altitud_min_m is null or altitud_max_m is null or altitud_min_m <= altitud_max_m)
);

comment on table public.rutas is 'Catálogo de rutas. Métricas calculadas desde el GPX; campos de criterio revisados por el equipo (verificada).';
comment on column public.rutas.duracion_estimada_min is 'Tiempo en movimiento según MIDE (4 km/h, +400 m/h, −600 m/h), sin paradas.';
comment on column public.rutas.campos_pendientes is 'Campos manuales aún vacíos o por revisar; lo rellena la ingesta.';

create trigger rutas_updated_at before update on public.rutas
  for each row execute function public.set_updated_at();

create index rutas_punto_inicio_gix on public.rutas using gist (punto_inicio);
create index rutas_track_gix on public.rutas using gist (track);
create index rutas_dificultad_idx on public.rutas (dificultad);
create index rutas_distancia_idx on public.rutas (distancia_km);
create index rutas_desnivel_idx on public.rutas (desnivel_pos_m);
create index rutas_provincia_idx on public.rutas (provincia);
create index rutas_estado_idx on public.rutas (estado);
create index rutas_tipo_terreno_gin on public.rutas using gin (tipo_terreno);
create index rutas_riesgos_gin on public.rutas using gin (riesgos);
create index rutas_busqueda_gin on public.rutas using gin (busqueda);

-- ---------------------------------------------------------------------
-- Perfil de elevación muestreado (≈ cada 100 m, máx. 400 puntos por ruta)
-- ---------------------------------------------------------------------
create table public.ruta_puntos (
  id                      uuid primary key default gen_random_uuid(),
  ruta_id                 uuid not null references public.rutas (id) on delete cascade,
  orden                   integer not null check (orden >= 0),
  lat                     double precision not null check (lat between -90 and 90),
  lon                     double precision not null check (lon between -180 and 180),
  elevacion_m             numeric(6, 1) not null,
  distancia_acumulada_km  numeric(7, 3) not null check (distancia_acumulada_km >= 0),
  pendiente_pct           numeric(5, 1),   -- hasta el punto siguiente
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (ruta_id, orden)
);
create trigger ruta_puntos_updated_at before update on public.ruta_puntos
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Puntos de interés (fuentes, miradores, refugios, peligros...)
-- ---------------------------------------------------------------------
create table public.puntos_interes (
  id                         uuid primary key default gen_random_uuid(),
  ruta_id                    uuid not null references public.rutas (id) on delete cascade,
  tipo                       public.tipo_poi not null,
  nombre                     text,
  notas                      text,
  ubicacion                  extensions.geography(Point, 4326) not null,
  distancia_desde_inicio_km  numeric(7, 3),
  distancia_al_track_m       numeric(7, 1),
  elevacion_m                numeric(6, 1),
  fuente                     text not null check (fuente in ('osm', 'gpx', 'equipo', 'comunidad')),
  osm_id                     text,          -- "node/123", "way/456"
  verificado                 boolean not null default false,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  unique (ruta_id, osm_id)
);
create trigger puntos_interes_updated_at before update on public.puntos_interes
  for each row execute function public.set_updated_at();
create index puntos_interes_ruta_idx on public.puntos_interes (ruta_id, tipo);
create index puntos_interes_ubicacion_gix on public.puntos_interes using gist (ubicacion);

-- ---------------------------------------------------------------------
-- Consejos (equipo, comunidad o fuente enlazada) con moderación
-- ---------------------------------------------------------------------
create table public.consejos (
  id                 uuid primary key default gen_random_uuid(),
  ruta_id            uuid not null references public.rutas (id) on delete cascade,
  autor_id           uuid references auth.users (id) on delete set null,
  autor_nombre       text not null default 'equipo',
  texto              text not null check (char_length(texto) between 10 and 1000),
  tipo               public.tipo_consejo not null,
  temporadas         public.estacion[] not null default '{todo_el_ano}',
  basado_en          text,       -- el hecho de la ruta que justifica el consejo (trazabilidad)
  votos_utiles       integer not null default 0 check (votos_utiles >= 0),
  estado_moderacion  public.estado_moderacion not null default 'pendiente',
  origen             public.origen_consejo not null default 'comunidad',
  url_fuente         text,
  moderado_por       uuid references auth.users (id) on delete set null,
  moderado_en        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint fuente_enlazada_con_url check (origen <> 'fuente_enlazada' or url_fuente is not null)
);
create trigger consejos_updated_at before update on public.consejos
  for each row execute function public.set_updated_at();
create index consejos_ruta_idx on public.consejos (ruta_id, estado_moderacion, tipo);
create index consejos_temporadas_gin on public.consejos using gin (temporadas);

-- Votos "útil" (uno por usuario y consejo); un trigger mantiene consejos.votos_utiles.
create table public.consejo_votos (
  id          uuid primary key default gen_random_uuid(),
  consejo_id  uuid not null references public.consejos (id) on delete cascade,
  usuario_id  uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (consejo_id, usuario_id)
);

create or replace function public.actualizar_votos_consejo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.consejos set votos_utiles = votos_utiles + 1 where id = new.consejo_id;
  elsif tg_op = 'DELETE' then
    update public.consejos set votos_utiles = greatest(0, votos_utiles - 1) where id = old.consejo_id;
  end if;
  return null;
end;
$$;
create trigger consejo_votos_contador after insert or delete on public.consejo_votos
  for each row execute function public.actualizar_votos_consejo();
