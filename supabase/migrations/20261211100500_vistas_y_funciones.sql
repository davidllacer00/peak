-- =====================================================================
-- 6) Vistas para el agente, vistas analíticas y funciones RPC
-- =====================================================================

-- Estadísticas agregadas y anónimas por ruta. SECURITY DEFINER para poder
-- contar ejecuciones (que son privadas) sin exponer ninguna fila personal.
create or replace function private.estadisticas_rutas()
returns table (
  ruta_id uuid,
  n_ejecuciones bigint,
  valoracion_media numeric,
  tiempo_real_medio_min numeric
)
language sql stable security definer set search_path = '' as $$
  select e.ruta_id,
         count(*)                         as n_ejecuciones,
         round(avg(e.valoracion), 2)      as valoracion_media,
         round(avg(e.tiempo_real_min), 0) as tiempo_real_medio_min
  from public.ejecuciones e
  where e.compartir_anonimo
  group by e.ruta_id;
$$;
revoke all on function private.estadisticas_rutas() from public;
grant execute on function private.estadisticas_rutas() to anon, authenticated;

-- ---------------------------------------------------------------------
-- v_rutas_resumen: ficha compacta para listados y para el agente
-- ---------------------------------------------------------------------
create or replace view public.v_rutas_resumen
with (security_invoker = true) as
select
  r.id,
  r.slug,
  r.nombre,
  r.codigo_oficial,
  r.provincia,
  r.comarca,
  r.municipio_inicio,
  r.espacio_natural,
  round(extensions.st_y(r.punto_inicio::extensions.geometry)::numeric, 5) as inicio_lat,
  round(extensions.st_x(r.punto_inicio::extensions.geometry)::numeric, 5) as inicio_lon,
  r.distancia_km,
  r.desnivel_pos_m,
  r.desnivel_neg_m,
  r.altitud_max_m,
  r.duracion_estimada_min,
  r.dificultad,
  r.circular,
  r.tipo_terreno,
  r.exposicion_sol,
  r.agua_disponible,
  r.apta_perros,
  r.apta_ninos,
  r.mejor_epoca,
  r.riesgos,
  r.verificada,
  coalesce(s.n_ejecuciones, 0)  as n_ejecuciones,
  s.valoracion_media,
  (select count(*) from public.consejos c
    where c.ruta_id = r.id and c.estado_moderacion = 'aprobado') as n_consejos,
  r.atribucion
from public.rutas r
left join private.estadisticas_rutas() s on s.ruta_id = r.id
where r.estado = 'publicada';

comment on view public.v_rutas_resumen is 'Ficha compacta de rutas publicadas (la que consume el agente en listados).';

-- ---------------------------------------------------------------------
-- v_rutas_ficha: todos los datos de una ruta + geometría en GeoJSON
-- ---------------------------------------------------------------------
create or replace view public.v_rutas_ficha
with (security_invoker = true) as
select
  r.id, r.slug, r.nombre, r.descripcion, r.codigo_oficial, r.osm_relation_id,
  r.provincia, r.comarca, r.municipio_inicio, r.espacio_natural,
  round(extensions.st_y(r.punto_inicio::extensions.geometry)::numeric, 5) as inicio_lat,
  round(extensions.st_x(r.punto_inicio::extensions.geometry)::numeric, 5) as inicio_lon,
  round(extensions.st_y(r.punto_fin::extensions.geometry)::numeric, 5)    as fin_lat,
  round(extensions.st_x(r.punto_fin::extensions.geometry)::numeric, 5)    as fin_lon,
  r.circular, r.distancia_km, r.desnivel_pos_m, r.desnivel_neg_m, r.altitud_min_m, r.altitud_max_m,
  r.pendiente_media_pct, r.pendiente_max_pct, r.duracion_estimada_min, r.duracion_metodo, r.elevacion_fuente,
  r.dificultad, r.dificultad_tecnica, r.esfuerzo_fisico, r.tipo_terreno, r.superficie_dominante,
  r.exposicion_sol, r.sombra_pct, r.agua_disponible, r.agua_notas, r.cobertura_movil,
  r.mejor_epoca, r.meses_a_evitar, r.riesgos, r.apta_perros, r.apta_ninos, r.orientacion_predominante,
  r.aparcamiento_desc, r.aparcamiento_coste_eur, r.aparcamiento_plazas_aprox, r.transporte_publico,
  r.gpx_url, r.fuente, r.fuente_url, r.licencia, r.atribucion,
  r.verificada, r.campos_pendientes, r.updated_at,
  coalesce(s.n_ejecuciones, 0) as n_ejecuciones,
  s.valoracion_media,
  s.tiempo_real_medio_min,
  extensions.st_asgeojson(r.track, 5)::jsonb as track_geojson
from public.rutas r
left join private.estadisticas_rutas() s on s.ruta_id = r.id
where r.estado = 'publicada';

-- Puntos de interés con lat/lon planos
create or replace view public.v_puntos_interes
with (security_invoker = true) as
select
  p.id, p.ruta_id, p.tipo, p.nombre, p.notas,
  round(extensions.st_y(p.ubicacion::extensions.geometry)::numeric, 5) as lat,
  round(extensions.st_x(p.ubicacion::extensions.geometry)::numeric, 5) as lon,
  p.distancia_desde_inicio_km, p.distancia_al_track_m, p.elevacion_m, p.fuente, p.osm_id, p.verificado
from public.puntos_interes p;

-- ---------------------------------------------------------------------
-- RPC buscar_rutas: filtros + cercanía + orden + paginación en una llamada
-- ---------------------------------------------------------------------
create or replace function public.buscar_rutas(
  p_km_min          numeric default null,
  p_km_max          numeric default null,
  p_desnivel_min    integer default null,
  p_desnivel_max    integer default null,
  p_dificultades    public.dificultad_nivel[] default null,
  p_provincia       text default null,
  p_circular        boolean default null,
  p_apta_perros     boolean default null,
  p_apta_ninos      boolean default null,
  p_tipo_terreno    public.tipo_terreno[] default null,   -- contiene alguno
  p_evitar_terreno  public.tipo_terreno[] default null,   -- no contiene ninguno
  p_mes             smallint default null,                -- recomendable en este mes
  p_texto           text default null,
  p_cerca_lat       double precision default null,
  p_cerca_lon       double precision default null,
  p_radio_km        numeric default null,
  p_orden           text default 'nombre',                -- nombre|distancia|desnivel|dificultad|duracion|cercania|valoracion
  p_descendente     boolean default false,
  p_limite          integer default 20,
  p_desplazamiento  integer default 0
)
returns table (
  id uuid, slug text, nombre text, codigo_oficial text, provincia text, comarca text,
  municipio_inicio text, espacio_natural text, inicio_lat numeric, inicio_lon numeric,
  distancia_km numeric, desnivel_pos_m integer, desnivel_neg_m integer, altitud_max_m integer,
  duracion_estimada_min integer, dificultad public.dificultad_nivel, circular boolean,
  tipo_terreno public.tipo_terreno[], exposicion_sol public.nivel_exposicion, agua_disponible boolean,
  apta_perros boolean, apta_ninos boolean, mejor_epoca smallint[], riesgos public.riesgo[],
  verificada boolean, n_ejecuciones bigint, valoracion_media numeric, n_consejos bigint, atribucion text,
  distancia_origen_km numeric, total_resultados bigint
)
language sql stable
set search_path = public, extensions
as $$
  with origen as (
    select case when p_cerca_lat is not null and p_cerca_lon is not null
                then st_setsrid(st_makepoint(p_cerca_lon, p_cerca_lat), 4326)::geography end as g
  ),
  base as (
    select v.*,
           case when o.g is not null
                then round((st_distance(r.punto_inicio, o.g) / 1000)::numeric, 1) end as distancia_origen_km
    from public.v_rutas_resumen v
    join public.rutas r on r.id = v.id
    cross join origen o
    where (p_km_min is null or v.distancia_km >= p_km_min)
      and (p_km_max is null or v.distancia_km <= p_km_max)
      and (p_desnivel_min is null or v.desnivel_pos_m >= p_desnivel_min)
      and (p_desnivel_max is null or v.desnivel_pos_m <= p_desnivel_max)
      and (p_dificultades is null or v.dificultad = any (p_dificultades))
      and (p_provincia is null or v.provincia = p_provincia)
      and (p_circular is null or v.circular = p_circular)
      and (p_apta_perros is null or v.apta_perros = p_apta_perros)
      and (p_apta_ninos is null or v.apta_ninos = p_apta_ninos)
      and (p_tipo_terreno is null or v.tipo_terreno && p_tipo_terreno)
      and (p_evitar_terreno is null or not (v.tipo_terreno && p_evitar_terreno))
      and (p_mes is null or not (p_mes = any (r.meses_a_evitar)))
      and (p_texto is null or r.busqueda @@ websearch_to_tsquery('spanish', p_texto)
           or v.nombre ilike '%' || p_texto || '%')
      and (o.g is null or p_radio_km is null or st_dwithin(r.punto_inicio, o.g, p_radio_km * 1000))
  )
  select b.id, b.slug, b.nombre, b.codigo_oficial, b.provincia, b.comarca, b.municipio_inicio,
         b.espacio_natural, b.inicio_lat, b.inicio_lon, b.distancia_km, b.desnivel_pos_m,
         b.desnivel_neg_m, b.altitud_max_m, b.duracion_estimada_min, b.dificultad, b.circular,
         b.tipo_terreno, b.exposicion_sol, b.agua_disponible, b.apta_perros, b.apta_ninos,
         b.mejor_epoca, b.riesgos, b.verificada, b.n_ejecuciones, b.valoracion_media, b.n_consejos,
         b.atribucion, b.distancia_origen_km,
         count(*) over () as total_resultados
  from base b
  order by
    case when not p_descendente then
      case p_orden
        when 'distancia'  then b.distancia_km
        when 'desnivel'   then b.desnivel_pos_m::numeric
        when 'duracion'   then b.duracion_estimada_min::numeric
        when 'cercania'   then b.distancia_origen_km
        when 'valoracion' then b.valoracion_media
      end
    end asc nulls last,
    case when p_descendente then
      case p_orden
        when 'distancia'  then b.distancia_km
        when 'desnivel'   then b.desnivel_pos_m::numeric
        when 'duracion'   then b.duracion_estimada_min::numeric
        when 'cercania'   then b.distancia_origen_km
        when 'valoracion' then b.valoracion_media
      end
    end desc nulls last,
    case when p_orden = 'dificultad' and not p_descendente then b.dificultad end asc nulls last,
    case when p_orden = 'dificultad' and p_descendente then b.dificultad end desc nulls last,
    b.nombre asc
  limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_desplazamiento, 0), 0);
$$;

comment on function public.buscar_rutas is 'Listado filtrado de rutas publicadas (lo usa GET /api/routes).';
grant execute on function public.buscar_rutas to anon, authenticated;

-- ---------------------------------------------------------------------
-- RPC disponibilidad_grupo: "este sábado podéis salir todos"
-- Por día y franja dice quién puede, quién no y de quién no hay dato.
-- Un "no" explícito gana a un "sí"; 'todo_el_dia' cuenta para mañana y tarde.
-- ---------------------------------------------------------------------
create or replace function public.disponibilidad_grupo(p_grupo uuid, p_desde date, p_hasta date)
returns table (
  fecha date,
  franja public.franja_dia,
  n_miembros integer,
  disponibles uuid[],
  no_disponibles uuid[],
  sin_dato uuid[],
  todos_disponibles boolean
)
language sql stable
set search_path = public
as $$
  with miembros as (
    select m.usuario_id from public.grupo_miembros m
    where m.grupo_id = p_grupo and private.es_miembro_grupo(p_grupo)
  ),
  dias as (
    select d::date as fecha
    from generate_series(p_desde, least(p_hasta, p_desde + 62), interval '1 day') d
  ),
  medias as (
    select unnest(array['manana', 'tarde']::public.franja_dia[]) as franja
  ),
  estado as (
    select dd.fecha, md.franja, mi.usuario_id,
      case
        when bool_or(not d.disponible) then 'no'
        when bool_or(d.disponible) then 'si'
        else 'sin_dato'
      end as e
    from dias dd
    cross join medias md
    cross join miembros mi
    left join public.disponibilidad d
      on d.usuario_id = mi.usuario_id and d.fecha = dd.fecha
     and (d.franja = md.franja or d.franja = 'todo_el_dia')
    group by dd.fecha, md.franja, mi.usuario_id
  ),
  por_franja as (
    select fecha, franja,
           count(*)::int as n_miembros,
           coalesce(array_agg(usuario_id) filter (where e = 'si'), '{}') as disponibles,
           coalesce(array_agg(usuario_id) filter (where e = 'no'), '{}') as no_disponibles,
           coalesce(array_agg(usuario_id) filter (where e = 'sin_dato'), '{}') as sin_dato,
           bool_and(e = 'si') as todos_disponibles
    from estado
    group by fecha, franja
  ),
  dia_entero as (
    select e.fecha, 'todo_el_dia'::public.franja_dia as franja,
           count(distinct e.usuario_id)::int as n_miembros,
           coalesce(array_agg(distinct e.usuario_id) filter (where e.ok), '{}') as disponibles,
           coalesce(array_agg(distinct e.usuario_id) filter (where e.algun_no), '{}') as no_disponibles,
           coalesce(array_agg(distinct e.usuario_id) filter (where not e.ok and not e.algun_no), '{}') as sin_dato,
           bool_and(e.ok) as todos_disponibles
    from (
      select fecha, usuario_id, bool_and(e = 'si') as ok, bool_or(e = 'no') as algun_no
      from estado group by fecha, usuario_id
    ) e
    group by e.fecha
  )
  select * from por_franja
  union all
  select * from dia_entero
  order by 1, 2;
$$;
grant execute on function public.disponibilidad_grupo(uuid, date, date) to authenticated;

-- ---------------------------------------------------------------------
-- Vistas analíticas (para el equipo; con RLS solo devuelven datos completos
-- cuando se consultan con service role o desde el panel de Supabase)
-- ---------------------------------------------------------------------
create or replace view public.v_rutas_mas_consultadas
with (security_invoker = true) as
select r.id as ruta_id, r.slug, r.nombre,
       count(c.id) as n_consultas,
       count(c.id) filter (where c.created_at > now() - interval '30 days') as n_consultas_30d,
       max(c.created_at) as ultima_consulta
from public.rutas r
left join public.consultas_agente c on c.ruta_id = r.id
group by r.id, r.slug, r.nombre
order by n_consultas desc;

create or replace view public.v_valoracion_por_ruta
with (security_invoker = true) as
select r.id as ruta_id, r.slug, r.nombre, r.dificultad as dificultad_oficial,
       count(e.id) as n_ejecuciones,
       round(avg(e.valoracion), 2) as valoracion_media,
       mode() within group (order by e.dificultad_percibida) as dificultad_percibida_moda,
       r.duracion_estimada_min,
       round(avg(e.tiempo_real_min), 0) as tiempo_real_medio_min,
       round(avg(e.tiempo_real_min)::numeric / nullif(r.duracion_estimada_min, 0), 2) as ratio_tiempo_real_vs_estimado
from public.rutas r
left join public.ejecuciones e on e.ruta_id = r.id
group by r.id, r.slug, r.nombre, r.dificultad, r.duracion_estimada_min;

create or replace view public.v_ejecuciones_por_dificultad
with (security_invoker = true) as
select r.dificultad,
       count(distinct r.id) as n_rutas,
       count(e.id) as n_ejecuciones,
       round(count(e.id)::numeric / nullif(count(distinct r.id), 0), 2) as ejecuciones_por_ruta,
       round(avg(e.valoracion), 2) as valoracion_media,
       round(100.0 * count(e.id) filter (where e.dificultad_percibida > r.dificultad)
             / nullif(count(e.id), 0), 1) as pct_mas_dura_de_lo_esperado
from public.rutas r
left join public.ejecuciones e on e.ruta_id = r.id
where r.estado = 'publicada'
group by r.dificultad
order by r.dificultad;

-- Qué equipo echa en falta la gente (oro para afinar reglas_equipamiento)
create or replace view public.v_equipo_que_falta
with (security_invoker = true) as
select item as equipamiento_codigo,
       count(*) as veces_falto,
       count(*) filter (where e.llovio) as con_lluvia,
       round(avg(e.temp_c), 1) as temp_media_c
from public.ejecuciones e, unnest(e.equipo_faltante) as item
group by item
order by veces_falto desc;

-- ---------------------------------------------------------------------
-- Bucket público de Storage para los GPX (solo existe en Supabase real)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage')
     and exists (select 1 from pg_tables where schemaname = 'storage' and tablename = 'buckets') then
    insert into storage.buckets (id, name, public, allowed_mime_types)
    values ('gpx', 'gpx', true, array['application/gpx+xml', 'application/xml', 'text/xml'])
    on conflict (id) do nothing;
  end if;
end;
$$;
