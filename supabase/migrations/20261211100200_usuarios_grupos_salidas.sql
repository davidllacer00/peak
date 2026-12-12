-- =====================================================================
-- 3) Personas: perfil, grupos, disponibilidad, salidas y rutas realizadas
-- =====================================================================

-- Perfil 1:1 con auth.users (el id ES el del usuario de Supabase Auth).
create table public.perfil_usuario (
  id                       uuid primary key references auth.users (id) on delete cascade,
  nombre_mostrar           text,
  nivel                    public.nivel_usuario not null default 'medio',
  transporte_habitual      public.transporte not null default 'coche',
  litros_mochila           smallint check (litros_mochila between 5 and 120),
  ritmo_kmh                numeric(3, 1) check (ritmo_kmh between 1 and 8),
  desnivel_max_tolerado_m  integer check (desnivel_max_tolerado_m >= 0),
  distancia_max_km         numeric(5, 1) check (distancia_max_km > 0),
  sensibilidades           public.sensibilidad[] not null default '{}',
  preferencias_terreno     public.tipo_terreno[] not null default '{}',
  terrenos_a_evitar        public.tipo_terreno[] not null default '{}',
  provincia                text check (provincia in ('Alicante', 'Castellón', 'Valencia')),
  origen_nombre            text,                                   -- "Valencia ciudad", "Castelló"...
  origen                   extensions.geography(Point, 4326),      -- para "a menos de X km de casa"
  radio_max_km             integer check (radio_max_km > 0),
  va_con_perro             boolean not null default false,
  va_con_ninos             boolean not null default false,
  idioma                   text not null default 'es' check (idioma in ('es', 'ca', 'en')),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create trigger perfil_usuario_updated_at before update on public.perfil_usuario
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Grupos para salidas colectivas
-- ---------------------------------------------------------------------
create table public.grupos (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null,
  descripcion        text,
  creado_por         uuid not null references auth.users (id) on delete cascade,
  codigo_invitacion  text not null unique default substr(md5(gen_random_uuid()::text), 1, 10),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger grupos_updated_at before update on public.grupos
  for each row execute function public.set_updated_at();

create table public.grupo_miembros (
  id          uuid primary key default gen_random_uuid(),
  grupo_id    uuid not null references public.grupos (id) on delete cascade,
  usuario_id  uuid not null references auth.users (id) on delete cascade,
  rol         public.rol_grupo not null default 'miembro',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (grupo_id, usuario_id)
);
create trigger grupo_miembros_updated_at before update on public.grupo_miembros
  for each row execute function public.set_updated_at();
create index grupo_miembros_usuario_idx on public.grupo_miembros (usuario_id);

-- Quien crea el grupo entra automáticamente como admin.
create or replace function public.alta_creador_grupo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.grupo_miembros (grupo_id, usuario_id, rol)
  values (new.id, new.creado_por, 'admin')
  on conflict (grupo_id, usuario_id) do nothing;
  return new;
end;
$$;
create trigger grupos_alta_creador after insert on public.grupos
  for each row execute function public.alta_creador_grupo();

-- ---------------------------------------------------------------------
-- Disponibilidad por persona, día y franja
-- ---------------------------------------------------------------------
create table public.disponibilidad (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references auth.users (id) on delete cascade,
  fecha       date not null,
  franja      public.franja_dia not null,
  disponible  boolean not null,
  nota        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (usuario_id, fecha, franja)
);
create trigger disponibilidad_updated_at before update on public.disponibilidad
  for each row execute function public.set_updated_at();
create index disponibilidad_fecha_idx on public.disponibilidad (fecha);

-- ---------------------------------------------------------------------
-- Salidas planificadas y participantes
-- ---------------------------------------------------------------------
create table public.salidas (
  id                      uuid primary key default gen_random_uuid(),
  grupo_id                uuid references public.grupos (id) on delete set null,
  ruta_id                 uuid not null references public.rutas (id) on delete restrict,
  organizador_id          uuid not null references auth.users (id) on delete cascade,
  fecha                   date not null,
  hora_inicio             time,
  duracion_prevista_min   integer check (duracion_prevista_min > 0),
  transporte              public.transporte,
  punto_encuentro         text,
  estado                  public.estado_salida not null default 'propuesta',
  clima_previsto          jsonb,     -- foto del /api/weather cuando se confirmó (para comparar luego)
  notas                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create trigger salidas_updated_at before update on public.salidas
  for each row execute function public.set_updated_at();
create index salidas_fecha_idx on public.salidas (fecha);
create index salidas_grupo_idx on public.salidas (grupo_id);
create index salidas_ruta_idx on public.salidas (ruta_id);

create table public.salida_participantes (
  id                 uuid primary key default gen_random_uuid(),
  salida_id          uuid not null references public.salidas (id) on delete cascade,
  usuario_id         uuid not null references auth.users (id) on delete cascade,
  estado_asistencia  public.estado_asistencia not null default 'invitado',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (salida_id, usuario_id)
);
create trigger salida_participantes_updated_at before update on public.salida_participantes
  for each row execute function public.set_updated_at();
create index salida_participantes_usuario_idx on public.salida_participantes (usuario_id);

-- ---------------------------------------------------------------------
-- Ejecuciones: rutas realizadas. La fuente de aprendizaje del producto.
-- ---------------------------------------------------------------------
create table public.ejecuciones (
  id                    uuid primary key default gen_random_uuid(),
  usuario_id            uuid not null references auth.users (id) on delete cascade,
  ruta_id               uuid not null references public.rutas (id) on delete cascade,
  salida_id             uuid references public.salidas (id) on delete set null,
  fecha                 date not null,
  hora_inicio           time,
  tiempo_real_min       integer check (tiempo_real_min > 0),
  valoracion            smallint check (valoracion between 1 and 5),
  dificultad_percibida  public.dificultad_nivel,
  -- Condiciones reales: campos planos para estadística + jsonb para el detalle
  temp_c                numeric(4, 1),
  viento_kmh            numeric(5, 1),
  llovio                boolean,
  clima_real            jsonb,
  transporte            public.transporte,
  litros_mochila        smallint check (litros_mochila between 5 and 120),
  -- Códigos de catalogo_equipamiento
  equipo_llevado        text[] not null default '{}',
  equipo_faltante       text[] not null default '{}',
  equipo_sobrante       text[] not null default '{}',
  comentario            text,
  compartir_anonimo     boolean not null default true,   -- permite usarla en estadísticas agregadas
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger ejecuciones_updated_at before update on public.ejecuciones
  for each row execute function public.set_updated_at();
create index ejecuciones_ruta_idx on public.ejecuciones (ruta_id);
create index ejecuciones_usuario_idx on public.ejecuciones (usuario_id, fecha desc);
