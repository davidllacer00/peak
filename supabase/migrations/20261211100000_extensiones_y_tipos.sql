-- =====================================================================
-- 1) Extensiones, tipos enumerados y utilidades comunes
-- =====================================================================
-- PostGIS va en el esquema "extensions" (convención de Supabase).
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
-- En Supabase ya está concedido; se repite por si se aplica en otro Postgres.
grant usage on schema extensions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Valores controlados. Usamos ENUM (y no tablas de referencia) cuando la
-- lista es corta y estable: son compactos, validan solos, se pueden usar en
-- arrays con índice GIN y el agente recibe siempre las mismas etiquetas.
-- Ampliarlos es un "alter type ... add value" en una migración nueva.
-- ---------------------------------------------------------------------
create type public.dificultad_nivel as enum ('facil', 'moderada', 'dificil', 'muy_dificil');
create type public.nivel_exposicion as enum ('baja', 'media', 'alta');
create type public.cobertura_movil as enum ('buena', 'parcial', 'nula');
create type public.estado_ruta as enum ('borrador', 'publicada', 'archivada');
create type public.orientacion as enum ('N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO', 'variada');
create type public.estacion as enum ('primavera', 'verano', 'otono', 'invierno', 'todo_el_ano');

create type public.tipo_terreno as enum (
  'pista', 'sendero', 'senda_estrecha', 'pedregoso', 'roca', 'trepada',
  'barro', 'asfalto', 'arena', 'escaleras', 'via_ferrata'
);

create type public.riesgo as enum (
  'caidas', 'calor', 'viento', 'crecida', 'niebla', 'desorientacion',
  'desprendimientos', 'vertigo', 'hielo_nieve', 'tormenta', 'incendio',
  'fauna', 'caza', 'trafico', 'sin_agua', 'sin_cobertura'
);

create type public.tipo_poi as enum (
  'fuente', 'mirador', 'refugio', 'peligro', 'cruce', 'aparcamiento', 'bar', 'cima', 'parada_bus', 'otro'
);

create type public.tipo_consejo as enum (
  'calzado', 'agua', 'clima', 'peligro', 'aparcamiento', 'epoca', 'fauna', 'orientacion', 'transporte', 'otros'
);
create type public.estado_moderacion as enum ('pendiente', 'aprobado', 'rechazado');
create type public.origen_consejo as enum ('equipo', 'comunidad', 'fuente_enlazada');

create type public.nivel_usuario as enum ('principiante', 'medio', 'experto');
create type public.transporte as enum ('coche', 'transporte_publico', 'ambos');
create type public.sensibilidad as enum ('frio', 'calor', 'altura');
create type public.franja_dia as enum ('manana', 'tarde', 'todo_el_dia');
create type public.rol_grupo as enum ('admin', 'miembro');
create type public.estado_salida as enum ('propuesta', 'confirmada', 'realizada', 'cancelada');
create type public.estado_asistencia as enum ('invitado', 'confirmado', 'rechazado', 'asistio', 'no_asistio');
create type public.prioridad_equipo as enum ('imprescindible', 'recomendado', 'opcional');

-- ---------------------------------------------------------------------
-- Trigger genérico para mantener updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
