-- =====================================================================
-- 5) Seguridad a nivel de fila (RLS)
--    · Catálogo (rutas publicadas, puntos, consejos aprobados, equipamiento): lectura pública.
--    · Datos personales: solo su dueño (y miembros del grupo cuando toca).
--    · clima_cache y consultas_agente: solo service role (que se salta RLS).
-- =====================================================================

-- Funciones auxiliares SECURITY DEFINER en un esquema no expuesto por la API,
-- para evitar recursión de políticas entre grupos y miembros.
create schema if not exists private;
grant usage on schema private to authenticated, anon;

create or replace function private.es_miembro_grupo(p_grupo uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupo_miembros
    where grupo_id = p_grupo and usuario_id = (select auth.uid())
  );
$$;

create or replace function private.es_admin_grupo(p_grupo uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupo_miembros
    where grupo_id = p_grupo and usuario_id = (select auth.uid()) and rol = 'admin'
  );
$$;

create or replace function private.comparte_grupo(p_usuario uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.grupo_miembros yo
    join public.grupo_miembros otro on otro.grupo_id = yo.grupo_id
    where yo.usuario_id = (select auth.uid()) and otro.usuario_id = p_usuario
  );
$$;

create or replace function private.puede_ver_salida(p_salida uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.salidas s
    where s.id = p_salida
      and (
        s.organizador_id = (select auth.uid())
        or exists (select 1 from public.salida_participantes p
                   where p.salida_id = s.id and p.usuario_id = (select auth.uid()))
        or (s.grupo_id is not null and exists (
              select 1 from public.grupo_miembros m
              where m.grupo_id = s.grupo_id and m.usuario_id = (select auth.uid())))
      )
  );
$$;

create or replace function private.ruta_publicada(p_ruta uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rutas where id = p_ruta and estado = 'publicada');
$$;

revoke all on function private.es_miembro_grupo(uuid), private.es_admin_grupo(uuid),
  private.comparte_grupo(uuid), private.puede_ver_salida(uuid), private.ruta_publicada(uuid) from public;
grant execute on function private.es_miembro_grupo(uuid), private.es_admin_grupo(uuid),
  private.comparte_grupo(uuid), private.puede_ver_salida(uuid) to authenticated;
grant execute on function private.ruta_publicada(uuid) to anon, authenticated;

-- Activar RLS en todas las tablas
alter table public.rutas                 enable row level security;
alter table public.ruta_puntos           enable row level security;
alter table public.puntos_interes        enable row level security;
alter table public.consejos              enable row level security;
alter table public.consejo_votos         enable row level security;
alter table public.perfil_usuario        enable row level security;
alter table public.grupos                enable row level security;
alter table public.grupo_miembros        enable row level security;
alter table public.disponibilidad        enable row level security;
alter table public.salidas               enable row level security;
alter table public.salida_participantes  enable row level security;
alter table public.ejecuciones           enable row level security;
alter table public.catalogo_equipamiento enable row level security;
alter table public.reglas_equipamiento   enable row level security;
alter table public.clima_cache           enable row level security;
alter table public.consultas_agente      enable row level security;

-- ---------------------------------------------------------------------
-- Catálogo público (solo lectura; la escritura la hace la ingesta con service role)
-- ---------------------------------------------------------------------
create policy "rutas publicadas visibles" on public.rutas
  for select to anon, authenticated using (estado = 'publicada');

create policy "perfil de ruta visible" on public.ruta_puntos
  for select to anon, authenticated using (private.ruta_publicada(ruta_id));

create policy "puntos de interés visibles" on public.puntos_interes
  for select to anon, authenticated using (private.ruta_publicada(ruta_id));

create policy "catálogo de equipamiento visible" on public.catalogo_equipamiento
  for select to anon, authenticated using (activo);

create policy "reglas de equipamiento visibles" on public.reglas_equipamiento
  for select to anon, authenticated using (activa);

-- ---------------------------------------------------------------------
-- Consejos: aprobados para todos; los propios (aunque estén pendientes) para su autor.
-- La comunidad propone como 'pendiente'; moderar es cosa del equipo (service role).
-- ---------------------------------------------------------------------
create policy "consejos aprobados visibles" on public.consejos
  for select to anon, authenticated
  using (estado_moderacion = 'aprobado' and private.ruta_publicada(ruta_id));

create policy "mis consejos visibles" on public.consejos
  for select to authenticated using (autor_id = (select auth.uid()));

create policy "proponer consejo" on public.consejos
  for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and estado_moderacion = 'pendiente'
    and origen = 'comunidad'
    and votos_utiles = 0
  );

create policy "editar mi consejo pendiente" on public.consejos
  for update to authenticated
  using (autor_id = (select auth.uid()) and estado_moderacion = 'pendiente')
  with check (autor_id = (select auth.uid()) and estado_moderacion = 'pendiente' and origen = 'comunidad');

create policy "borrar mi consejo" on public.consejos
  for delete to authenticated using (autor_id = (select auth.uid()));

create policy "mis votos" on public.consejo_votos
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "votar" on public.consejo_votos
  for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "quitar voto" on public.consejo_votos
  for delete to authenticated using (usuario_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Perfil: solo el propio
-- ---------------------------------------------------------------------
create policy "mi perfil" on public.perfil_usuario
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Grupos y miembros
-- ---------------------------------------------------------------------
create policy "ver mis grupos" on public.grupos
  for select to authenticated
  using (creado_por = (select auth.uid()) or private.es_miembro_grupo(id));
create policy "crear grupo" on public.grupos
  for insert to authenticated with check (creado_por = (select auth.uid()));
create policy "admin edita grupo" on public.grupos
  for update to authenticated using (private.es_admin_grupo(id)) with check (private.es_admin_grupo(id));
create policy "admin borra grupo" on public.grupos
  for delete to authenticated using (private.es_admin_grupo(id));

create policy "ver miembros de mis grupos" on public.grupo_miembros
  for select to authenticated using (private.es_miembro_grupo(grupo_id));
create policy "admin añade miembros" on public.grupo_miembros
  for insert to authenticated with check (private.es_admin_grupo(grupo_id));
create policy "admin cambia roles" on public.grupo_miembros
  for update to authenticated using (private.es_admin_grupo(grupo_id)) with check (private.es_admin_grupo(grupo_id));
create policy "salir o expulsar" on public.grupo_miembros
  for delete to authenticated
  using (usuario_id = (select auth.uid()) or private.es_admin_grupo(grupo_id));

-- ---------------------------------------------------------------------
-- Disponibilidad: la mía (lectura/escritura) y la de quien comparte grupo conmigo (lectura)
-- ---------------------------------------------------------------------
create policy "gestionar mi disponibilidad" on public.disponibilidad
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
create policy "ver disponibilidad de mi grupo" on public.disponibilidad
  for select to authenticated using (private.comparte_grupo(usuario_id));

-- ---------------------------------------------------------------------
-- Salidas y participantes
-- ---------------------------------------------------------------------
create policy "ver salidas en las que participo" on public.salidas
  for select to authenticated using (private.puede_ver_salida(id));
create policy "organizar salida" on public.salidas
  for insert to authenticated
  with check (
    organizador_id = (select auth.uid())
    and (grupo_id is null or private.es_miembro_grupo(grupo_id))
  );
create policy "organizador edita salida" on public.salidas
  for update to authenticated
  using (organizador_id = (select auth.uid()))
  with check (organizador_id = (select auth.uid()));
create policy "organizador borra salida" on public.salidas
  for delete to authenticated using (organizador_id = (select auth.uid()));

create policy "ver participantes" on public.salida_participantes
  for select to authenticated using (private.puede_ver_salida(salida_id));
create policy "organizador invita" on public.salida_participantes
  for insert to authenticated
  with check (exists (select 1 from public.salidas s
                      where s.id = salida_id and s.organizador_id = (select auth.uid())));
create policy "respondo a mi invitación" on public.salida_participantes
  for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
create policy "organizador o yo quitamos participante" on public.salida_participantes
  for delete to authenticated
  using (
    usuario_id = (select auth.uid())
    or exists (select 1 from public.salidas s where s.id = salida_id and s.organizador_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------
-- Ejecuciones: privadas de cada usuario (las estadísticas públicas salen agregadas)
-- ---------------------------------------------------------------------
create policy "mis ejecuciones" on public.ejecuciones
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

-- clima_cache y consultas_agente: sin políticas → solo service role.
