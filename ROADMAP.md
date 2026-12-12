# De demo a real

Orden recomendado. Sin estimaciones de plazo: dependen del equipo.

## 1. Guardar el perfil y las planificaciones en la cuenta
- Necesita: aplicar la migración del motor (`perfil_usuario`) y una tabla de planificaciones. Servicios: Supabase (ya está).
- Modelos: perfil, plan (ruta, fecha, hora, transporte, puntos).
- Riesgos: la base es compartida; migraciones no destructivas y con OK previo. Complejidad: baja.
- Hecho cuando: entras en otro dispositivo y ves lo mismo, y nadie ve lo de otro (RLS probada).

## 2. Historial y estadísticas
- Necesita: tabla de actividades (la migración del motor ya trae `ejecuciones`) y guardar el seguimiento GPS real.
- Riesgos: la ubicación es dato sensible; pedir consentimiento y permitir borrar. Complejidad: media.
- Hecho cuando: una salida grabada aparece en el historial y las cifras cuadran con el recorrido.

## 3. Logros
- Depende de 2. Reglas ya escritas en `lib/demo/logros.ts`. Complejidad: baja.
- Hecho cuando: se calculan con actividades reales.

## 4. Grabación en segundo plano y navegación
- Necesita: app instalable (PWA) o nativa, ubicación en segundo plano, detección de desvío (`lib/peak/seguimiento.ts` ya proyecta sobre la ruta).
- Riesgos: batería, precisión, **seguridad de las personas**. Complejidad: alta.
- Hecho cuando: probada andando en varias rutas, con pantalla apagada, sin falsos avisos.

## 5. Mapas sin conexión
- Necesita: proveedor de teselas que permita descarga (la política de OpenStreetMap no permite descargas masivas), almacenamiento local y Service Worker.
- Riesgos: coste y licencia. Complejidad: alta.
- Hecho cuando: en modo avión se ve el mapa y el trazado de una ruta descargada.

## 6. Planificador con trazado entre puntos
- Necesita: motor de rutas para senderos (servicio de pago o propio) y altitud.
- Riesgos: proponer caminos que no existen o están prohibidos. Complejidad: alta.

## 7. Comunidad
- Necesita: perfiles públicos, publicaciones, seguimientos, reportes y moderación; almacenamiento de fotos.
- Riesgos: privacidad, contenido ofensivo, obligaciones legales. Complejidad: alta.
- Hecho cuando: se puede denunciar y borrar, y cada cual controla qué se ve.

## 8. Grupos y mensajes
- Depende de 7. Tablas `grupos` y `grupo_miembros` ya en la migración. Tiempo real de Supabase y notificaciones.
- Riesgos: acoso, coste por conexiones. Complejidad: alta.

## Dependencias externas a decidir
Servidor de correo propio, proveedor de mapas, motor de rutas, publicación (Vercel) y la variable `NEXT_PUBLIC_ELEVENLABS_ASESOR_ID`.
