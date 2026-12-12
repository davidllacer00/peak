-- =====================================================================
-- 4) Equipamiento (catálogo + reglas declarativas), caché de clima y log del agente
-- =====================================================================

create table public.catalogo_equipamiento (
  id           uuid primary key default gen_random_uuid(),
  codigo       text not null unique check (codigo ~ '^[a-z0-9_]+$'),
  nombre       text not null,
  categoria    text not null check (categoria in ('calzado', 'ropa', 'proteccion', 'hidratacion', 'alimentacion', 'seguridad', 'navegacion', 'transporte', 'otros')),
  descripcion  text,
  activo       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger catalogo_equipamiento_updated_at before update on public.catalogo_equipamiento
  for each row execute function public.set_updated_at();

-- Reglas declarativas: si se cumplen las condiciones (JSON) → recomendar el ítem
-- con una prioridad y una "frase de tío" con su porqué. Formato en docs/datos.md.
create table public.reglas_equipamiento (
  id                   uuid primary key default gen_random_uuid(),
  codigo               text not null unique check (codigo ~ '^[a-z0-9_]+$'),
  equipamiento_codigo  text not null references public.catalogo_equipamiento (codigo) on update cascade,
  condiciones          jsonb not null check (jsonb_typeof(condiciones) = 'object'),
  prioridad            public.prioridad_equipo not null,
  frase                text not null,         -- lo que diría el familiar que "lo sabe todo"
  porque               text not null,         -- el motivo, en una línea
  peso                 smallint not null default 50 check (peso between 0 and 100),  -- desempate entre reglas del mismo ítem
  activa               boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger reglas_equipamiento_updated_at before update on public.reglas_equipamiento
  for each row execute function public.set_updated_at();
create index reglas_equipamiento_item_idx on public.reglas_equipamiento (equipamiento_codigo);

-- ---------------------------------------------------------------------
-- Caché de Open-Meteo: evita repetir llamadas y deja histórico para análisis.
-- Clave: coordenadas redondeadas a 2 decimales (~1 km) + fecha.
-- ---------------------------------------------------------------------
create table public.clima_cache (
  id           uuid primary key default gen_random_uuid(),
  lat_r        numeric(5, 2) not null,
  lon_r        numeric(6, 2) not null,
  fecha        date not null,
  fuente       text not null default 'open-meteo',
  payload      jsonb not null,
  fetched_at   timestamptz not null default now(),
  ttl_seconds  integer not null default 3600 check (ttl_seconds > 0),
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (lat_r, lon_r, fecha, fuente)
);
create trigger clima_cache_updated_at before update on public.clima_cache
  for each row execute function public.set_updated_at();
create index clima_cache_expires_idx on public.clima_cache (expires_at);

-- ---------------------------------------------------------------------
-- Log de consultas (API hoy, agente de ElevenLabs mañana) para analítica de producto.
-- ---------------------------------------------------------------------
create table public.consultas_agente (
  id                     uuid primary key default gen_random_uuid(),
  usuario_id             uuid references auth.users (id) on delete set null,
  sesion_id              text,
  canal                  text not null default 'api' check (canal in ('api', 'elevenlabs', 'web', 'test')),
  endpoint               text,
  intencion              text,       -- "recomendar_ruta", "clima", "que_llevar", "planificar_grupo"...
  ruta_id                uuid references public.rutas (id) on delete set null,
  parametros             jsonb not null default '{}',
  herramientas_llamadas  jsonb not null default '[]',
  recomendacion          text,
  respuesta_resumen      jsonb,
  estado_http            smallint,
  latencia_ms            integer check (latencia_ms >= 0),
  util                   smallint check (util in (-1, 0, 1)),   -- feedback del usuario
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger consultas_agente_updated_at before update on public.consultas_agente
  for each row execute function public.set_updated_at();
create index consultas_agente_ruta_idx on public.consultas_agente (ruta_id, created_at desc);
create index consultas_agente_fecha_idx on public.consultas_agente (created_at desc);
