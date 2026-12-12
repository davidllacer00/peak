# API del asesor de rutas

Base URL: `https://<proyecto>.vercel.app` (en local, `http://localhost:3000`).

Estos endpoints serán las **tools del agente de ElevenLabs**. Por eso:

- Todos los endpoints son `GET`, con CORS abierto (`Access-Control-Allow-Origin: *`) y soporte de
  `OPTIONS`.
- Las respuestas son JSON estable: `{ "ok": true, ... }` o `{ "ok": false, "error": { "codigo", "mensaje", "detalles?" } }`.
- Las unidades van explícitas en los nombres de los campos (`_km`, `_m`, `_min`, `_pct`, `_kmh`,
  `_c`) y en el bloque `unidades`.
- Cada respuesta trae un `resumen` o unas `banderas` pensados para que el agente razone, y la
  atribución obligatoria en `meta.fuentes` o `fuente`.
- Cabeceras opcionales para analítica: `X-Canal: elevenlabs|web|api|test` y `X-Session-Id`. Cada
  llamada queda registrada en `consultas_agente`, después de responder.

| Código de error | HTTP | Cuándo |
|---|---|---|
| `parametros_invalidos` | 400 | Un parámetro falta o no es válido (en `detalles`, la lista de problemas) |
| `fuera_de_rango` | 400 | Fecha pasada o a más de 16 días |
| `no_encontrado` | 404 | La ruta no existe o no está publicada |
| `servicio_externo` | 502 | Falla Open-Meteo o la base de datos |
| `interno` | 500 | Error inesperado |

---

## `GET /api/weather`

Previsión para la **franja de la salida**, con un resumen orientado a decisión.

| Parámetro | Obligatorio | Descripción |
|---|---|---|
| `lat`, `lon` | uno de los dos bloques | Coordenadas del punto |
| `ruta_id` (uuid) o `slug` | uno de los dos bloques | Usa el inicio de la ruta y su altitud máxima (para estimar el frío arriba) |
| `fecha` | no | `YYYY-MM-DD`. Por defecto, hoy (Europe/Madrid). Va de hoy a hoy+15 días |
| `hora_inicio` | no | `HH:MM`. Por defecto, `09:00` |
| `duracion_h` | no | 0,5–14. Por defecto, la duración MIDE de la ruta + 20 % de paradas; sin ruta, 4 h |

Umbrales de las banderas (`lib/weather-summary.ts`):

| Bandera | Se activa si… |
|---|---|
| `riesgo_lluvia` | probabilidad máxima ≥ 50 % o ≥ 1 mm acumulados en la franja |
| `viento_fuerte` | rachas ≥ 50 km/h o viento medio ≥ 30 km/h |
| `calor` | sensación térmica máxima ≥ 30 °C |
| `frio` | sensación mínima ≤ 5 °C, en el punto o en la cima estimada (−0,65 °C/100 m) |
| `poca_luz` | se acaba a menos de 60 min del atardecer o se empieza antes de amanecer |
| `uv_alto` | UV máximo ≥ 6 |

Las ventanas de lluvia agrupan las horas consecutivas con probabilidad ≥ 40 % o ≥ 0,3 mm.

```bash
curl "$BASE/api/weather?slug=<slug>&fecha=2026-12-13&hora_inicio=09:30"
curl "$BASE/api/weather?lat=40.2225&lon=-0.3505&duracion_h=5"
```

Forma de la respuesta:

```jsonc
{
  "ok": true,
  "consulta": { "fecha", "hora_inicio", "duracion_h", "duracion_por_defecto", "punto": { "lat", "lon", "elevacion_modelo_m" }, "ruta": { "id", "slug", "nombre", "altitud_max_m" } | null },
  "unidades": { "temperatura": "°C", "viento": "km/h", ... },
  "franja": { "inicio": "09:30", "fin": "15:00", "duracion_h": 5.5, "recortada_a_medianoche": false },
  "resumen": {
    "cielo_dominante": "nubes y claros",
    "lluvia": { "prob_max_pct", "mm_total", "ventanas": [{ "desde": "14:00", "hasta": "16:00", "prob_max_pct": 70, "mm": 2.4 }] },
    "viento": { "max_kmh", "rachas_max_kmh", "hora_rachas_max", "direccion_dominante": "NO" },
    "temperatura": { "min_c", "max_c", "sensacion_min_c", "sensacion_max_c", "cumbre_min_estimada_c" },
    "uv": { "max", "hora_max", "nivel": "moderado" },
    "luz": { "amanecer", "atardecer", "horas_luz", "fin_estimado", "margen_atardecer_min", "empieza_antes_de_amanecer" },
    "banderas": { "riesgo_lluvia", "viento_fuerte", "calor", "frio", "poca_luz", "uv_alto" },
    "avisos": ["Lluvia probable de 14:00 a 16:00 (hasta 70 %, ~2.4 mm).", "..."]
  },
  "horas": [{ "hora": "09:00", "temp_c", "sensacion_c", "precip_mm", "prob_lluvia_pct", "viento_kmh", "rachas_kmh", "uv", "nubes_pct", "cielo" }],
  "cache": { "hit": false, "obtenido_en": "..." },
  "meta": { "generado_en", "fuentes": ["Tiempo y elevación: Open-Meteo.com (CC BY 4.0, uso no comercial)"] }
}
```

---

## `GET /api/route`

Ficha completa de una ruta.

| Parámetro | Descripción |
|---|---|
| `id` (uuid) o `slug` | Obligatorio uno de los dos |
| `incluir` | Opcional, separado por comas: `perfil` (perfil de elevación) y/o `track` (GeoJSON) |

```bash
curl "$BASE/api/route?slug=<slug>"
curl "$BASE/api/route?id=<uuid>&incluir=perfil,track"
```

La respuesta agrupa los campos para que el agente los encuentre rápido: `ruta.resumen` (frase
factual), `ubicacion`, `metricas`, `dificultad`, `terreno`, `condiciones`, `epoca`, `riesgos`,
`aptitud`, `acceso`, `comunidad` y `calidad` (`verificada` y `campos_pendientes`). Además trae
`puntos_interes[]` (tipo, nombre, km, distancia al track), `consejos[]` (texto, tipo, temporadas,
`basado_en`), `gpx.url` y `fuente` (licencia y atribución).

> Si `calidad.verificada` es `false`, el agente debe matizar: los datos de criterio aún no los ha
> revisado una persona.

---

## `GET /api/routes`

Listado filtrado, ordenado y paginado (`v_rutas_resumen` mediante el RPC `buscar_rutas`).

| Parámetro | Ejemplo | Notas |
|---|---|---|
| `km_min`, `km_max` | `km_max=12` | |
| `desnivel_min`, `desnivel_max` | `desnivel_max=600` | metros de subida |
| `dificultad` | `facil,moderada` | `facil`, `moderada`, `dificil`, `muy_dificil` |
| `provincia` | `Castellón` | `Alicante`, `Castellón`, `Valencia` |
| `circular`, `apta_perros`, `apta_ninos` | `true` | |
| `tipo_terreno` | `sendero,pista` | contiene alguno |
| `evitar_terreno` | `roca,trepada` | no contiene ninguno |
| `mes` | `8` | excluye las rutas con ese mes en `meses_a_evitar` |
| `q` | `Penyagolosa` | texto libre (español) |
| `cerca_de` + `radio_km` | `cerca_de=39.47,-0.38&radio_km=60` | también vale `lat`+`lon` |
| `orden` | `cercania` | `nombre`, `distancia`, `desnivel`, `dificultad`, `duracion`, `cercania`, `valoracion`. Por defecto, `cercania` si hay origen y `nombre` si no |
| `dir` | `desc` | |
| `pagina`, `por_pagina` | `1`, `20` | `por_pagina` ≤ 50 |

```bash
curl "$BASE/api/routes?cerca_de=39.47,-0.38&radio_km=80&dificultad=facil,moderada&km_max=14"
curl "$BASE/api/routes?provincia=Alicante&orden=desnivel&dir=desc&por_pagina=5"
```

Cada elemento de `rutas[]` trae: id, slug, nombre, código, inicio, distancia, desnivel, altitud
máxima, duración, dificultad, circular, terreno, agua, perros/niños, riesgos, valoración, número
de consejos, `verificada`, `distancia_desde_origen_km` (si se pasa un origen) y `resumen`.

---

## `GET /api/tips`

| Parámetro | Descripción |
|---|---|
| `ruta_id` (uuid) o `slug` | Obligatorio uno de los dos |
| `tipo` | `calzado`, `agua`, `clima`, `peligro`, `aparcamiento`, `epoca`, `fauna`, `orientacion`, `transporte`, `otros` |
| `temporada` | `primavera`, `verano`, `otono`, `invierno`, `todo_el_ano` |
| `fecha` | `YYYY-MM-DD`: deduce la temporada si no se pasa |

Devuelve los consejos aprobados, ordenados por votos útiles. Incluye los de `todo_el_ano`.

```bash
curl "$BASE/api/tips?slug=<slug>&fecha=2026-12-13"
```

---

## `GET /api/health`

Estado de la configuración y de la conexión con la base de datos, y número de rutas publicadas.

---

## Respuestas reales

Ver `docs/respuestas-reales.md`. Se genera al probar contra el despliegue con datos reales.
