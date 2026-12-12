# Cómo enseñar PEAK

Arranque: `npm run dev` y abrir http://localhost:3000. Para empezar limpio: `/ajustes` → «Borrar lo guardado en este navegador».

## Recorrido recomendado (unos 10 minutos)
1. **Bienvenida** (`/bienvenida`): elige ritmo «Tranquilo» y «Serra Calderona».
2. **Para ti** (`/`): las recomendaciones ya salen según lo anterior. Escribe al Tío Pepe: zona, día y hora; el ritmo y el transporte los coge del perfil.
3. **Ficha**: foto, mapa, perfil, «Preparar la salida», «Preguntar a Tío Pepe».
4. **Planificar**: añade puntos en el mapa, guarda, exporta GPX.
5. **Comparar** las tres rutas que propone el asesor.
6. **Actividad**: resumen, grabar (pulsa Iniciar y Finalizar), navegar (prueba «Simular desvío»), descargas.
7. **Comunidad**: publica, comenta, únete a un grupo y manda un mensaje.
8. **Logros** y **Ajustes** (millas, menos transparencia).

## Datos de ejemplo
- `lib/demo/datos.ts`: 15 actividades repartidas en un año (referencia 12-12-2026) sobre rutas reales, y 5 personas inventadas.
- `lib/demo/social.ts`, `lib/demo/logros.ts`: publicaciones, grupos, chats y reglas de insignias.

## Qué es distinto de lo real
- Toda pantalla simulada lleva la marca **DEMO**.
- La navegación y la grabación simulan la posición; nunca piden el GPS. El GPS real está en «Empezar ruta» de cada ficha.
- Nada de las demos se escribe en Supabase ni se envía a nadie.

## Reiniciar
`/demo` → «Reiniciar las demos». Borra publicaciones, mensajes, grabaciones simuladas y descargas; no toca preferencias, favoritas, planificaciones ni la cuenta. El interruptor de la misma pantalla las apaga todas.
