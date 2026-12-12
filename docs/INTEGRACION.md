# Cómo juntar el trabajo (para el equipo de PEAK)

## Qué hay en el zip
El proyecto completo de la landing, sin `node_modules` ni secretos, y `peak-landing.bundle` con el historial de commits (rama `feat/landing`).

Para recuperarlo con historial:

```bash
git clone -b feat/landing peak-landing.bundle peak
```

## 1. Agente (quien lo esté haciendo en ElevenLabs)
1. Crea el agente como **público** (sin autenticación).
2. En **Security**: añade a la *allowlist* el dominio de la web y `localhost:3000`; permite el override **Text only** (lo usan el chat escrito y las preguntas sugeridas).
3. Copia el *Agent ID* en `NEXT_PUBLIC_ELEVENLABS_AGENT_ID`.
4. Prueba: voz, texto, una pregunta sugerida, denegar el micrófono y colgar.

La web usa el SDK `@elevenlabs/client` (no el widget `<elevenlabs-convai>`) para poder tener diseño propio, chat escrito y preguntas sugeridas. Código: `src/components/AgentPanel.tsx`.

Si el agente necesita *dynamic variables* o *client tools*, hay que añadirlas en `startSession`.

## 2. API de rutas (quien haga el backend)
Esta es la forma que **espera la landing**. Es una propuesta: si la vuestra es distinta, cambiad `src/lib/types.ts` y `src/lib/api.ts`.

`GET /api/routes`

```json
[
  { "id": "abc", "name": "Nombre", "km": 11.2, "elevationGain": 520, "difficulty": "moderada", "province": "Castellón" }
]
```

`GET /api/route?id=abc`

```json
{
  "id": "abc", "name": "Nombre", "km": 11.2, "elevationGain": 520, "difficulty": "moderada", "province": "Castellón",
  "track": [[40.12, -0.33], [40.121, -0.329]],
  "tips": ["Consejo de la comunidad"]
}
```

- `difficulty`: `facil`, `moderada` o `dificil`.
- `track`: pares `[latitud, longitud]` (ojo: GeoJSON usa el orden contrario).
- Si la API vive en otro dominio, tiene que permitir **CORS** desde el de la web.
- Si va en este mismo proyecto Next.js, crea `src/app/api/...` y pon en `NEXT_PUBLIC_API_BASE_URL` la URL de la propia web.

Al conectarla: define `NEXT_PUBLIC_API_BASE_URL`, borra `src/lib/demo-data.ts` y sus dos usos en `src/lib/api.ts`. El aviso DEMO desaparece solo.

## Pendiente
Ver **PEAK-TRASPASO.md**, que es la guía principal y actualizada. Si algo se contradice, manda esa.

## 3. Cuentas y viajes (Supabase)
Proyecto `peak` (región UE). Valores para tu `.env.local` y para Vercel (son públicos; la clave *secret* no se usa):

```
NEXT_PUBLIC_SUPABASE_URL=https://luutvbckrelxjywyilyz.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tW2FQADD9UZTOUKxZI_uqw_6GVYXoYM
```

Las tablas (`trips`, `trip_items`) y sus reglas de privacidad están en `supabase/migrations/` y ya están aplicadas.

En el panel de Supabase, **Authentication**:
- El correo de pruebas de Supabase solo escribe a miembros de vuestra organización y con un límite muy bajo. Para la demo, desactivad *Confirm email* o configurad un SMTP propio.
- En **URL Configuration**, añadid la URL de la web y `http://localhost:3000/cuenta` como *redirect URLs*.

## 4. Que Tío Pepe guarde viajes
En ElevenLabs, cread una **client tool** llamada `crear_viaje` (nombre exacto), marcando que espere respuesta:

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `destino` | string | sí | Pueblo o ciudad |
| `fecha_inicio` | string | no | AAAA-MM-DD |
| `fecha_fin` | string | no | AAAA-MM-DD |
| `transporte` | string | no | `coche` o `transporte_publico` |
| `litros` | number | no | Capacidad de la mochila |

En las instrucciones del agente: «Te llamas Tío Pepe. Cuando te cuenten un viaje, usa crear_viaje». Solo funciona desde «Mi PEAK», con la sesión iniciada.

## Agente conectado
`NEXT_PUBLIC_ELEVENLABS_AGENT_ID=agent_2401m9jzbrxdee293e0gp8frzmxy` (público; ponlo en `.env.local` y en Vercel).
Probado por escrito en local. Sin probar: voz y `crear_viaje`. El producto se centra en la Comunitat Valenciana: la web solo admite destinos de allí.
