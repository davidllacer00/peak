# Informe final · Product MVP (rama `producto/mvp`)

## Qué hay
- Cinco áreas: Para ti, Explorar, Actividad, Comunidad, Mi PEAK. Las direcciones anteriores siguen funcionando.
- Real: asesor (ahora usa el perfil), recomendaciones, bienvenida, perfil, ajustes, planificador con GPX, comparador, tiempo y equipo por ruta, «cerca de mí», recuperar contraseña.
- Demo marcada: actividad, grabación, navegación, descargas, logros, comunidad y mensajes.
- Sin cambios de base de datos, sin dependencias nuevas, sin costes, sin publicar.

## Comprobaciones
- `npm run check`: 45 pruebas, sin errores de tipos ni de estilo. `npm run build` correcto.
- 22 pantallas en 10 anchuras (320 a 2560): sin desbordes, sin errores de página; 125 enlaces internos, ninguno roto.
- Flujos y demos ejercitados en Chrome sin ventana; las peticiones a Supabase estaban interceptadas y no hubo ninguna escritura.
- Revisión independiente (Codex): 14 fallos, corregidos. El de «mapa de un GPX privado» queda avisado en pantalla, no eliminado.

## Rendimiento (móvil 375 px, procesador 4 veces más lento, sin caché)
Comparación intercalada con la versión anterior, mediana de 9 cargas, en milisegundos hasta ver el contenido principal (LCP):

| Página | Antes | Ahora |
|---|---|---|
| Inicio | 116 | 152 |
| ¿Qué es PEAK? | 116 | 128 |
| Rutas | 428 | 400 |
| Ficha | 680 | 644 |

Código descargado (JavaScript, comprimido): inicio 261 → 258 KB · rutas 306 → 303 · ficha 311 → 326 (preparación y preguntas sobre la ruta).
La ficha tiene ahora un pequeño salto de contenido al cargar (CLS 0,044; se considera bueno por debajo de 0,1). Medido en un ordenador en uso: las décimas de una sola tanda varían.

## Sin probar
Correo de recuperación real (hay que permitir `/cuenta/recuperar` en Supabase), registro y entrada reales, voz con micrófono, GPS andando, móvil físico, lector de pantalla.

## Antes y después
Capturas en `docs/capturas/mvp/` (no se suben al repositorio).
