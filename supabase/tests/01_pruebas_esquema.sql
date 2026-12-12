-- Pruebas de comportamiento del esquema (RLS, búsqueda, disponibilidad de grupo).
-- Se ejecuta dentro de una transacción y se deshace al final. Datos FICTICIOS de prueba.
\set ON_ERROR_STOP on
begin;

-- Usuarios de prueba
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test');

-- Dos rutas ficticias (una publicada, una en borrador)
insert into public.rutas (slug, nombre, provincia, punto_inicio, track, distancia_km, desnivel_pos_m, dificultad,
                          tipo_terreno, fuente, licencia, atribucion, estado, meses_a_evitar)
values
  ('prueba-publicada', 'Ruta de prueba', 'Castellón', 'SRID=4326;POINT(-0.36 40.25)',
   'SRID=4326;LINESTRING(-0.36 40.25,-0.35 40.26)', 10.5, 600, 'moderada', '{sendero,pedregoso}',
   'test', 'test', 'test', 'publicada', '{7,8}'),
  ('prueba-borrador', 'Borrador oculto', 'Valencia', 'SRID=4326;POINT(-0.6 39.6)',
   'SRID=4326;LINESTRING(-0.6 39.6,-0.59 39.61)', 5, 100, 'facil', '{pista}',
   'test', 'test', 'test', 'borrador', '{}');

insert into public.consejos (ruta_id, texto, tipo, estado_moderacion, origen)
select id, 'Consejo aprobado de prueba', 'agua'::public.tipo_consejo, 'aprobado'::public.estado_moderacion, 'equipo'::public.origen_consejo from public.rutas where slug = 'prueba-publicada'
union all
select id, 'Consejo pendiente de prueba', 'agua'::public.tipo_consejo, 'pendiente'::public.estado_moderacion, 'equipo'::public.origen_consejo from public.rutas where slug = 'prueba-publicada';

-- ---------- Como anónimo ----------
set local role anon;
do $$
begin
  assert (select count(*) from public.rutas) = 1, 'anon debe ver solo rutas publicadas';
  assert (select count(*) from public.consejos) = 1, 'anon debe ver solo consejos aprobados';
  assert (select count(*) from public.v_rutas_resumen) = 1, 'vista resumen respeta RLS';
  assert (select n_consejos from public.v_rutas_resumen) = 1, 'n_consejos cuenta aprobados';
  assert (select count(*) from public.catalogo_equipamiento) >= 20, 'catálogo visible';
  assert (select count(*) from public.clima_cache) = 0, 'clima_cache no visible para anon';
  -- búsqueda: cerca de Vistabella (≈ 40.29,-0.30) en 20 km
  assert (select count(*) from public.buscar_rutas(p_cerca_lat => 40.29, p_cerca_lon => -0.30, p_radio_km => 20)) = 1,
    'buscar_rutas por cercanía';
  assert (select count(*) from public.buscar_rutas(p_cerca_lat => 38.5, p_cerca_lon => -0.2, p_radio_km => 20)) = 0,
    'buscar_rutas fuera de radio';
  assert (select count(*) from public.buscar_rutas(p_tipo_terreno => '{pedregoso}')) = 1, 'filtro terreno';
  assert (select count(*) from public.buscar_rutas(p_evitar_terreno => '{pedregoso}')) = 0, 'evitar terreno';
  assert (select count(*) from public.buscar_rutas(p_mes => 8::smallint)) = 0, 'mes a evitar';
  assert (select count(*) from public.buscar_rutas(p_texto => 'prueba')) = 1, 'texto libre';
  assert (select total_resultados from public.buscar_rutas() limit 1) = 1, 'total_resultados';
end $$;
-- anon no puede escribir
do $$
begin
  begin
    insert into public.rutas (slug, nombre, fuente, licencia, atribucion) values ('x', 'x', 'x', 'x', 'x');
    raise exception 'anon NO debería poder insertar rutas';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------- Grupo y disponibilidad (como usuario A) ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.grupos (id, nombre, creado_por)
values ('10000000-0000-0000-0000-000000000001', 'Los del sábado', '00000000-0000-0000-0000-00000000000a');
insert into public.grupo_miembros (grupo_id, usuario_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
insert into public.disponibilidad (usuario_id, fecha, franja, disponible) values
  ('00000000-0000-0000-0000-00000000000a', '2026-12-19', 'todo_el_dia', true),
  ('00000000-0000-0000-0000-00000000000a', '2026-12-20', 'manana', true);

set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into public.disponibilidad (usuario_id, fecha, franja, disponible) values
  ('00000000-0000-0000-0000-00000000000b', '2026-12-19', 'manana', true),
  ('00000000-0000-0000-0000-00000000000b', '2026-12-19', 'tarde', true),
  ('00000000-0000-0000-0000-00000000000b', '2026-12-20', 'todo_el_dia', false);

do $$
begin
  assert (select count(*) from public.grupo_miembros) = 2, 'B ve a los 2 miembros de su grupo';
  assert (select count(*) from public.disponibilidad) = 5, 'B ve la disponibilidad de su grupo';
  assert (select todos_disponibles from public.disponibilidad_grupo('10000000-0000-0000-0000-000000000001', '2026-12-19', '2026-12-20')
          where fecha = '2026-12-19' and franja = 'todo_el_dia'), 'el sábado 19 podéis salir todos';
  assert not (select todos_disponibles from public.disponibilidad_grupo('10000000-0000-0000-0000-000000000001', '2026-12-19', '2026-12-20')
          where fecha = '2026-12-20' and franja = 'manana'), 'el domingo 20 B no puede';
end $$;

-- Un tercero (C) no ve nada del grupo
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$
begin
  assert (select count(*) from public.grupos) = 0, 'C no ve grupos ajenos';
  assert (select count(*) from public.disponibilidad) = 0, 'C no ve disponibilidad ajena';
  assert (select count(*) from public.disponibilidad_grupo('10000000-0000-0000-0000-000000000001', '2026-12-19', '2026-12-20')) = 0,
    'C no puede consultar la disponibilidad de un grupo ajeno';
end $$;

-- Ejecuciones: privadas, pero cuentan en las estadísticas agregadas
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.ejecuciones (usuario_id, ruta_id, fecha, tiempo_real_min, valoracion, equipo_faltante)
select '00000000-0000-0000-0000-00000000000a', id, '2026-12-01', 240, 4, '{chubasquero}'
from public.rutas where slug = 'prueba-publicada';
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$
begin
  assert (select count(*) from public.ejecuciones) = 0, 'B no ve ejecuciones de A';
  assert (select n_ejecuciones from public.v_rutas_resumen where slug = 'prueba-publicada') = 1, 'pero cuentan en el agregado';
end $$;

-- Votos de consejos actualizan el contador
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into public.consejo_votos (consejo_id, usuario_id)
select id, '00000000-0000-0000-0000-00000000000b' from public.consejos;  -- solo ve el aprobado
reset role;
do $$
begin
  assert (select votos_utiles from public.consejos where texto = 'Consejo aprobado de prueba') = 1, 'contador de votos';
end $$;

\echo 'TODAS LAS PRUEBAS DEL ESQUEMA PASAN'
rollback;
