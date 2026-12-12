# PEAK · funcionalidades

Tipos: **REAL** funciona con datos reales · **HYBRID** parte real y parte estimada o simulada · **DEMO** interactiva con datos de ejemplo · **EXISTING** ya estaba y se conserva.

| Función | Tipo | Dónde | Archivos | Depende de | Límites | Siguiente paso |
|---|---|---|---|---|---|---|
| Asesor escrito Tío Pepe | EXISTING/REAL | `/` | `components/Advisor.tsx`, `lib/asesor.ts`, `lib/peak/entender.ts` | Open-Meteo, OSM | Reglas propias, sin IA. Usa ritmo, transporte y zona del perfil | Más preferencias en las reglas |
| Voz y chat con Tío Pepe | EXISTING | `/`, `/que-es`, viaje, ficha | `Advisor.tsx`, `AgentPanel.tsx` | ElevenLabs | La voz no recibe tu perfil | Decidir qué datos enviarle |
| Preguntar sobre una ruta | REAL | `/rutas/[id]` | `explorar/PreguntarPepe.tsx` | ElevenLabs | El agente solo sabe lo que dice la pregunta | Darle la ficha como contexto |
| Para ti (recomendaciones, buscador, atajos, zonas) | REAL | `/` | `ParaTi.tsx`, `lib/para-ti.ts` | medidas de rutas | Reglas sencillas | Aprender del historial |
| Bienvenida | REAL | `/bienvenida` | `perfil/Bienvenida.tsx` | navegador | No sincroniza entre dispositivos | `perfil_usuario` en Supabase |
| Perfil y preferencias | HYBRID | `/perfil` | `perfil/Perfil.tsx`, `lib/preferencias.ts` | navegador | Las cifras de actividad son de ejemplo | Igual |
| Ajustes (unidades, apariencia, comentarios, borrado) | REAL | `/ajustes` | `perfil/Ajustes.tsx` | navegador | Solo español; sin notificaciones; las millas no afectan a lo que dice Tío Pepe | — |
| Entrar, registrarse, salir | EXISTING | `/cuenta` | `AuthForm.tsx`, `AccountShell.tsx` | Supabase Auth | Correo de pruebas limitado | Servidor de correo propio |
| Recuperar contraseña | REAL (sin probar de punta a punta) | `/cuenta`, `/cuenta/recuperar` | `AuthForm.tsx`, `perfil/NuevaClave.tsx` | Supabase Auth | Hay que permitir la dirección `/cuenta/recuperar` en Supabase | Probar con un correo real |
| Viajes y maletas | EXISTING | `/cuenta`, `/cuenta/viaje` | `TripList.tsx`, `TripView.tsx` | Supabase | — | — |
| Listado, filtros y favoritas | EXISTING/REAL | `/rutas` | `RoutesSection.tsx` | OSM / catálogo | Sin dificultad en las rutas en directo | Cargar el catálogo revisado |
| Mapa con salidas y «cerca de mí» | REAL | `/rutas` | `RoutesMap.tsx` | OpenStreetMap | Distancia en línea recta a la salida; solo rutas medidas | — |
| Ficha de ruta | HYBRID | `/rutas/[id]` | `FichaRuta.tsx` | OSM, Wikimedia | Medidas aproximadas; dificultad «no disponible» si falta | Revisión del equipo |
| Tiempo y qué llevar | REAL | ficha y planificador | `explorar/Preparacion.tsx`, `app/api/preparar` | Open-Meteo | Solo rutas medidas y 16 días vista | — |
| Planificador | HYBRID | `/planificar` | `explorar/Planificador.tsx`, `lib/planes.ts` | navegador / Supabase | No calcula caminos entre puntos; planes solo en este navegador | Motor de rutas |
| Importar y exportar GPX | REAL | `/planificar`, ficha | `lib/gpx-importar.ts`, `lib/peak/gpx.ts` | — | Importado no se guarda; desnivel solo si trae altitud | Guardarlo en la cuenta |
| Comparar rutas | REAL | `/comparar` | `explorar/Comparador.tsx` | medidas de rutas | Hasta tres | — |
| Seguimiento con GPS | EXISTING | `/rutas/[id]/seguir` | `SeguirRuta.tsx` | GPS del móvil | Sin probar andando; no funciona en segundo plano | Prueba en monte, PWA |
| Navegación | DEMO | `/actividad/navegar` | `actividad/Simulador.tsx` | mapa OSM | Posición simulada, **no sirve para orientarse** | Ver ROADMAP |
| Grabar salida | DEMO | `/actividad/grabar` | `actividad/Simulador.tsx` | mapa OSM | Acelerada ×120; no entra en datos reales | Ver ROADMAP |
| Estadísticas e historial | DEMO | `/actividad` | `actividad/Resumen.tsx` | datos de ejemplo | Fecha de referencia fija | Ver ROADMAP |
| Descargas sin conexión | DEMO | `/actividad/descargas` | `actividad/Descargas.tsx` | — | No se descarga nada | Ver ROADMAP |
| Logros | DEMO | `/logros` | `logros/Logros.tsx`, `lib/demo/logros.ts` | datos de ejemplo | — | Ver ROADMAP |
| Comunidad, senderistas, grupos | DEMO | `/comunidad…` | `components/comunidad/` | datos de ejemplo | Personas inventadas; todo se queda en el navegador | Ver ROADMAP |
| Mensajes | DEMO | `/comunidad/mensajes` | `comunidad/Mensajes.tsx` | datos de ejemplo | No se envía nada | Ver ROADMAP |
| Modo demostración | REAL | `/demo` | `perfil/ModoDemo.tsx`, `lib/demo/estado.ts` | navegador | Apagar/encender y reiniciar, todas a la vez | — |
