# PEAK · avance

## Decisiones
- Sin cambios de base de datos: preferencias, planificaciones y estados demo se guardan en el navegador (`localStorage`). `perfil_usuario` existe en las migraciones del motor, sin aplicar en el proyecto compartido: es el camino a real.
- No se envían las preferencias a ElevenLabs ni a otros terceros; las usa el asesor escrito (reglas propias).
- Navegación en 5 áreas: Para ti `/` · Explorar `/rutas` · Actividad `/actividad` · Comunidad `/comunidad` · Mi perfil `/perfil`. Las direcciones anteriores se mantienen.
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
- Publicada en https://peak-gold-omega.vercel.app desde `davidllacer00/peak`. Las portadas propias están activas y sus permisos sin comprobar.
- Base de datos nueva (cuenta propia, `guwndvanljhuqxffopdi`): tablas de viajes, perfil, favoritas y rutas hechas; direcciones de los correos apuntando a la web publicada.
- Perfil, favoritas y «La he hecho» se copian a la cuenta (`lib/peak/cuenta.ts`). Probado con base de datos de mentira; falta probarlo con una cuenta real. Logros y «Mi actividad» siguen con datos de ejemplo.
- Perfil, «Mi actividad», Logros y Mis rutas cuentan solo las rutas marcadas como hechas (sin ellas, cero).
- Voz del asesor: sin créditos de ElevenLabs (10.000 de 10.000; se renuevan el 11-01-2027). La web avisa y sigue por escrito.
- Registro abierto sin confirmar correo (la recuperación de contraseña no llega a terceros).
- Rutas ordenadas por cercanía; consejos de Tío Pepe por ruta, día y equipo (`lib/consejos.ts`). «Resumen» resume y «Consejos» detalla.
- Aplicar en Supabase las migraciones del catálogo de rutas y cargarlas.
- Sin probar: correo de recuperación real, registro real, voz con micrófono, GPS andando, móvil físico, lector de pantalla.

Informe: `docs/informe-mvp.md`.
