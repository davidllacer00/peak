# PEAK · avance del Product MVP (rama `producto/mvp`)

## Decisiones
- Sin cambios de base de datos: preferencias, planificaciones y estados demo se guardan en el navegador (`localStorage`). `perfil_usuario` existe en las migraciones del motor, sin aplicar en el proyecto compartido: es el camino a real.
- No se envían las preferencias a ElevenLabs ni a otros terceros; las usa el asesor escrito (reglas propias).
- Navegación en 5 áreas: Para ti `/` · Explorar `/rutas` · Actividad `/actividad` · Comunidad `/comunidad` · Mi PEAK `/cuenta`. Las direcciones anteriores se mantienen.
- Demos bajo el prefijo `peak:demo:`; se reinician desde `/demo`. Nunca escriben en Supabase.

## Módulos (tipo → estado)
| Módulo | Tipo | Ruta | Estado |
|---|---|---|---|
| M01 Onboarding | REAL | /bienvenida | pendiente |
| M02 Acceso | EXISTING | /cuenta | pendiente (recuperar contraseña) |
| M03 Para ti | REAL | / | pendiente |
| M04 Fichas | REAL/HYBRID | /rutas/[id] | pendiente |
| M05 Mapas | REAL | /rutas | pendiente (cerca de mí) |
| M06 Navegación | DEMO | /actividad/navegar | pendiente |
| M07 Seguimiento | DEMO (+ GPS real existente en /rutas/[id]/seguir) | /actividad/grabar | pendiente |
| M08 Planificador | HYBRID | /planificar | pendiente |
| M09 Tío Pepe | EXISTING/REAL | / | pendiente (contexto de ruta, perfil) |
| M10 Guardados | REAL | /rutas?favoritas=1 | pendiente |
| M11 Offline | DEMO | /actividad/descargas | pendiente |
| M12 Estadísticas | DEMO | /actividad | pendiente |
| M13 Logros | DEMO | /logros | pendiente |
| M14 Comunidad | DEMO | /comunidad | pendiente |
| M15 Mensajes | DEMO | /comunidad/mensajes, /comunidad/grupos | pendiente |
| M16 Perfil | REAL/HYBRID | /perfil | pendiente |
| M17 Ajustes | REAL/HYBRID | /ajustes, /demo | pendiente |

## Hecho
- Auditoría, línea base de rendimiento (`perf-base`), rama creada.
