# Modelo de datos y decisiones

El esquema está en `supabase/migrations`, en 6 migraciones que se aplican en orden. Las pruebas de
comportamiento están en `supabase/tests/01_pruebas_esquema.sql`.

## Mapa de tablas

```
rutas ─┬─< ruta_puntos          perfil de elevación (≈100 m, máx. 400 puntos)
       ├─< puntos_interes       fuentes, miradores, refugios, cimas, aparcamientos, paradas
       ├─< consejos ─< consejo_votos
       ├─< salidas ─< salida_participantes
       └─< ejecuciones          rutas realizadas (aprendizaje)

auth.users ─┬─ perfil_usuario (1:1)
            ├─< grupo_miembros >─ grupos
            ├─< disponibilidad
            └─< ejecuciones

catalogo_equipamiento ─< reglas_equipamiento
clima_cache          (caché + histórico de Open-Meteo)
consultas_agente     (log de cada llamada a la API / agente)
```

Todas las tablas tienen `id uuid`, `created_at` y `updated_at`; un trigger mantiene `updated_at`.
`perfil_usuario.id` es directamente el id de `auth.users`.

## Decisiones (y por qué)

| Decisión | Motivo |
|---|---|
| **ENUM** para valores controlados (dificultad, terreno, riesgos…) en lugar de tablas de referencia | Las listas son cortas y estables, se validan solas, admiten arrays con índice GIN y el agente recibe siempre las mismas etiquetas. Ampliar una lista es `alter type … add value`. |
| `tipo_terreno`, `riesgos`, `mejor_epoca`, `meses_a_evitar` como **arrays** | Una ruta tiene varios valores. Con arrays se filtra con `&&` usando índice GIN, sin tablas puente. |
| **Geografía PostGIS** (`geography`, SRID 4326) para inicio, fin, track y POIs | Las distancias salen en metros reales y `ST_DWithin` aprovecha el índice GIST para buscar «a menos de X km». |
| Columnas de métricas **calculadas** separadas de las de **criterio** | Las métricas (distancia, desnivel…) son reproducibles desde el GPX. El criterio (dificultad, exposición…) lo revisa una persona. `campos_pendientes` dice qué falta. |
| `verificada = false` por defecto y `estado = 'publicada'` en la ingesta | Las rutas reales se ven en la API desde el primer día, pero el agente sabe que los campos de criterio están sin revisar y puede matizar. |
| `aparcamiento_*` como columnas en vez de un JSON `acceso_coche` | Se puede filtrar y agregar (coste medio, plazas). |
| `apta_ninos` (sin ñ) y `otono` | Los identificadores y etiquetas van en ASCII para no tener problemas con clientes, URLs ni el agente. |
| `busqueda tsvector` generado (configuración `spanish`) | Búsqueda de texto libre (`q=`) sin servicio externo. |
| `consejos.basado_en` | Cada consejo guarda el hecho que lo justifica. Así es trazable y el agente puede explicar el porqué. |
| `consejo_votos` con trigger | Un voto por persona. `votos_utiles` está desnormalizado para poder ordenar rápido. |
| `ejecuciones` con campos planos (`temp_c`, `llovio`…) además de `clima_real jsonb` | Los campos planos sirven para estadística y el JSON guarda el detalle completo. |
| `ejecuciones.compartir_anonimo` | Permite usar la ejecución en las estadísticas públicas agregadas, que se exponen sin datos personales mediante `private.estadisticas_rutas()`. |
| `salidas.clima_previsto jsonb` | Guarda una foto de la previsión al confirmar la salida, para compararla luego con lo que pasó de verdad (en `ejecuciones`). |
| `clima_cache` con clave `(lat_r, lon_r, fecha)` redondeada a 0,01° (~1 km) y TTL de 1 h | Evita abusar de Open-Meteo y deja histórico de previsiones para analizar. |
| Funciones de RLS en el esquema `private` y como `SECURITY DEFINER` | Evitan la recursión de políticas entre grupos y miembros, y no quedan expuestas como RPC. |

## Seguridad (RLS)

| Tabla | anon | authenticated | service role |
|---|---|---|---|
| rutas, ruta_puntos, puntos_interes | lee las publicadas | lee las publicadas | todo |
| consejos | lee los aprobados | lee los aprobados y los suyos; propone (`pendiente`); edita o borra los suyos pendientes | modera |
| catalogo_equipamiento, reglas_equipamiento | lee los activos | lee los activos | todo |
| perfil_usuario, ejecuciones | — | solo los propios | todo |
| grupos, grupo_miembros | — | los grupos de los que es miembro; el admin gestiona | todo |
| disponibilidad | — | la suya (lectura y escritura) y la de quien comparte grupo con él (lectura) | todo |
| salidas, salida_participantes | — | las suyas, aquellas en las que participa y las de su grupo | todo |
| clima_cache, consultas_agente | — | — | todo |

## Vistas y funciones

- `v_rutas_resumen`: ficha compacta (listados y agente).
- `v_rutas_ficha`: ficha completa, con el track en GeoJSON.
- `v_puntos_interes`: POIs con lat/lon planos.
- `buscar_rutas(...)` (RPC): filtros, cercanía, orden y paginación en una sola llamada.
- `disponibilidad_grupo(grupo, desde, hasta)` (RPC): por día y franja (mañana, tarde, todo el
  día), quién puede, quién no y de quién no hay dato. Un «no» explícito gana a un «sí».
- Vistas analíticas: `v_rutas_mas_consultadas`, `v_valoracion_por_ruta` (incluye la ratio entre
  tiempo real y estimado), `v_ejecuciones_por_dificultad` (incluye el % que se hace más dura de lo
  esperado) y `v_equipo_que_falta`.

## Cómo se calculan las métricas (`lib/geo.ts`, `lib/route-metrics.ts`)

1. **Geometría**: los segmentos del GPX se encadenan por el extremo más cercano. Si quedan saltos
   de más de 50 m, se avisa. Luego se eliminan los puntos duplicados.
2. **Distancia**: suma de distancias haversine sobre los puntos reales.
3. **Elevación**: si el GPX la trae (≥ 90 % de los puntos), se usa la del GPS, remuestreada cada
   20 m. Si no la trae (pasa con los GPX de OSM), se pide a Open-Meteo, que usa el modelo de
   elevación Copernicus de 90 m, con un punto cada 50 m.
4. **Desnivel ±**: primero se suaviza la elevación con una media móvil (5 muestras con GPS, 3 con
   el modelo) y después se aplica **histéresis**. Un cambio solo cuenta cuando supera 5 m (GPS) o
   2 m (modelo) respecto al último punto de referencia. Así el ruido del GPS no infla el desnivel.
   Prueba con un bucle sintético de 600 m reales y ruido de ±3 m: resultado, 599 m.
5. **Circular**: el inicio y el fin están a menos de max(250 m, 2 % de la longitud), con un tope
   de 600 m.
6. **Pendiente máxima**: la mayor en ventanas de 200 m del perfil suavizado.
7. **Duración**: criterio **MIDE**, a 4 km/h en horizontal, 400 m/h subiendo y 600 m/h bajando.
   Es el mayor de los dos tiempos más la mitad del menor, sin contar paradas.
8. **Track guardado**: simplificado con Douglas–Peucker (tolerancia de 8 m).
9. **Perfil** (`ruta_puntos`): un punto cada ≥ 100 m (máximo 400), con la pendiente hasta el
   siguiente punto.

### Lo que se deduce (y se marca como pendiente de revisar)

- **Municipio y provincia**: con Overpass `is_in` sobre el punto de inicio.
- **Tipo de terreno y superficie dominante**: a partir de las etiquetas `highway`, `surface` y
  `sac_scale` de los tramos de la relación OSM, ponderadas por longitud. Solo entran las clases
  que suman al menos el 5 % del recorrido.
- **Dificultad técnica**: a partir del `sac_scale` máximo, si existe.
- **Agua**: `true` solo si OSM marca fuentes a menos de 150 m. Que no aparezcan fuentes **no**
  significa que no las haya, así que en ese caso se deja `null`.
- **Dificultad y esfuerzo**, si el equipo no los ha puesto: se calculan con los km-esfuerzo
  (km + subida/100). Dificultad: < 10 fácil, < 18 moderada, < 28 difícil, el resto muy difícil
  (sube un nivel si la dificultad técnica es ≥ 4). Quedan anotados en `campos_pendientes` como
  «sugerida».
- **Consejos**: si el meta no trae ninguno, `lib/route-advice.ts` genera 2 o 3 a partir de hechos
  medidos: sin fuentes, ruta lineal, bajada larga, tramo muy empinado, frío arriba o jornada
  larga. Cada uno guarda su `basado_en` y se escribe en el meta para que el equipo pueda editarlo.

No se inventa nada: exposición al sol, cobertura, aparcamiento, transporte, riesgos, aptitud para
perros o niños y mejor época quedan en `null` hasta que alguien los revise.

## Reglas de equipamiento (`reglas_equipamiento.condiciones`)

```json
{
  "todas":  [ { "campo": "clima.banderas.riesgo_lluvia", "op": "=", "valor": true } ],
  "alguna": [ { "campo": "ruta.tipo_terreno", "op": "contiene_alguno", "valor": ["pedregoso","roca"] } ]
}
```

- `todas`: se tienen que cumplir todas las condiciones. `alguna`: basta con una. Si las dos están
  vacías, la regla se aplica siempre.
- Operadores: `=`, `!=`, `>`, `>=`, `<`, `<=`, `en`, `contiene_alguno`, `no_contiene_ninguno`.
- Campos:
  - `clima.*`: el `resumen` de `/api/weather`, por ejemplo `clima.banderas.viento_fuerte`,
    `clima.temperatura.cumbre_min_estimada_c` o `clima.uv.max`.
  - `ruta.*`: las columnas de `v_rutas_ficha`.
  - `viaje.transporte` (`coche` o `transporte_publico`), `viaje.duracion_h` y
    `viaje.litros_mochila`.
- Cuando varias reglas recomiendan el mismo ítem, gana la de mayor prioridad
  (imprescindible > recomendado > opcional) y, si empatan, la de mayor `peso`.

El motor que evalúa estas reglas (el endpoint `/api/gear`) es el siguiente paso. Las reglas ya
están en la base de datos y se pueden afinar con `v_equipo_que_falta`.
