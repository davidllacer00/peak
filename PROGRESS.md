# PEAK · avance del Product MVP (rama `producto/mvp`)

## Decisiones
- Sin cambios de base de datos: preferencias, planificaciones y estados demo se guardan en el navegador (`localStorage`). `perfil_usuario` existe en las migraciones del motor, sin aplicar en el proyecto compartido: es el camino a real.
- No se envían las preferencias a ElevenLabs ni a otros terceros; las usa el asesor escrito (reglas propias).
- Navegación en 5 áreas: Para ti `/` · Explorar `/rutas` · Actividad `/actividad` · Comunidad `/comunidad` · Mi PEAK `/cuenta`. Las direcciones anteriores se mantienen.
- Demos bajo el prefijo `peak:demo:`; se reinician desde `/demo`. Nunca escriben en Supabase.

## Estado
Todos los módulos M01–M17 están implementados y navegables. El detalle por función está en `FUNCTIONALITIES.md`.

## Hecho
- Auditoría, línea base de rendimiento, rama `producto/mvp`.
- Base común, cinco áreas, lo real (M01–M05, M08–M10, M16, M17) y las demos (M06, M07, M11–M15).
- Revisión visual y de interacciones en navegador; 10 anchuras.
- Documentos: FUNCTIONALITIES, DEMO, ROADMAP, DESIGN, informe.
- Revisión independiente (14 fallos corregidos) y rendimiento comparado.

## Pendiente
- Revisión en http://localhost:3000. Con OK: fusionar `producto/mvp` en `main`.
- Sin probar: correo de recuperación real, registro real, voz con micrófono, GPS andando, móvil físico, lector de pantalla.
- No se ha subido, fusionado ni publicado nada.

Informe: `docs/informe-mvp.md`.
