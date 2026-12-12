# Plan: PEAK con formato de app (rama design/app)

> Histórico: el aspecto visual vigente está en `DESIGN.md`.

Referencia: un concepto de app de senderismo de 3 pantallas (inicio, ficha de ruta, seguimiento en vivo).
Se copia su ESTRUCTURA y funciones, con los colores y el branding de PEAK que ya existen
(`app/globals.css`: ticket, btn, btn-primary, btn-outline, field, eyebrow, badge, font-title, font-poster, font-hand,
bg-accent, bg-house, bg-mint, bg-gold). Nada de cristal, degradados lilas, azul ni marca ajena.

## Reglas
- Lee `node_modules/next/dist/docs/` antes de usar APIs de Next (es Next 16).
- No instales dependencias. No toques `.env*`. No hagas commit, push ni deploy. No ejecutes `npm run dev`.
- NO elimines nada de la web actual (textos, secciones, filtros, avisos, atribuciones, chat).
- Solo datos reales: sin estrellas ni valoraciones, sin personas, sin datos inventados. Si falta un dato, no se muestra.
- Textos en español, tono Tío Pepe. Iconos SVG propios (un único archivo `components/iconos.tsx`).
- Móvil primero; 375/768/1440 sin desbordes; botones de 44px mínimo; contraste AA; foco visible; respeta reduced motion.
- Código compacto y claro, componentes pequeños. TypeScript estricto.

## 1. Menú
- En < md: barra inferior fija (respeta safe-area) con Ruta para ti `/`, Rutas `/rutas`, Favoritas `/rutas?favoritas=1`,
  ¿Qué es PEAK? `/que-es`, Mi PEAK `/cuenta`, con icono + etiqueta corta (aria-label con el nombre completo).
  Arriba solo queda el logo. Deja hueco al final de la página para que la barra no tape el pie.
- En >= md: el menú de arriba como ahora, añadiendo "Favoritas".

## 2. Inicio `/`
- Antes del asesor (el asesor sigue siendo lo principal y no cambia de funcionamiento): saludo "¡Buenas!" y
  "Tío Pepe te busca la ruta". Debajo, tres chips (Dificultad, Distancia, Subida) que enlazan a `/rutas`.
- El cuadro de texto y el botón de micrófono del asesor con aspecto de barra de búsqueda con IA: campo en píldora
  con icono de destello y botón redondo de micrófono (mantén el texto "Hablar con voz" visible o como aria-label + texto).
- Debajo del asesor: "Para ir abriendo boca" (NO "populares", no tenemos datos de popularidad): carrusel horizontal
  con scroll-snap de 6 tarjetas de ruta reales + enlace "Ver todas".
- La recomendación del asesor enlaza a la ficha de la ruta ("Ver ficha").

## 3. Tarjeta de ruta `components/RouteCard.tsx`
Foto (o ilustración propia `Topo` si no hay), botón corazón (favorita, `aria-pressed`), botón flecha a la ficha,
placa inferior con nombre, zona, chips (km, subida o dificultad solo si existen) y mini mapa: SVG con la forma
del recorrido (sin cargar teselas). El detalle/track se pide solo cuando la tarjeta se acerca a la pantalla
(IntersectionObserver), con `getRoute`.

## 4. `/rutas`
Los filtros pasan a chips tocables (grupos con aria-pressed): distancia, tipo (día / varios días), dificultad
(solo si la fuente la tiene, como ahora), favoritas. Se mantiene el buscador, el aviso de datos en directo, el
contador y el mapa con la ruta seleccionada. La lista usa RouteCard en rejilla. `?favoritas=1` activa el filtro
(usa useSearchParams dentro de Suspense). Los consejos de la ruta seleccionada pasan a la ficha y también se quedan aquí.

## 5. Ficha `/rutas/[id]` (ids `osm-N` o uuid; usar `getRoute`)
- Cabecera grande con foto y encima: volver, compartir (navigator.share, si no, copiar enlace), favorita; nombre y zona.
- Panel redondeado: mapa grande del recorrido (RoutesMap) y casillas con icono: Distancia, Subida, Tiempo andando,
  Altura máxima, Dificultad (solo las que existan). Medidas desde `data/medidas-rutas.json` (por id) si están.
- Perfil de subida: `components/PerfilSubida.tsx`, SVG accesible (role="img" con resumen en aria-label), área verde,
  eje en km y altura máx/mín. Datos: campo opcional `perfil: [km, altura][]` en cada medida. Si no hay, no se muestra.
  Modifica `lib/asesor.ts`/`scripts/medir-rutas.ts` para que `medir` devuelva `perfil` (máx. 100 puntos, enteros en
  altura, km con 2 decimales, km y altura coherentes con `km` de la medida, contando la vuelta si no es circular).
  No ejecutes el script (no tienes red); lo ejecuto yo.
  Sirve esas medidas por una API `app/api/medidas/route.ts?id=` para no meter el JSON entero en el navegador.
- "Recorrido animado" (botón que dibuja la línea sobre el SVG; con reduced motion, línea fija) y "Fotos de la zona".
- Fotos reales: Wikimedia Commons desde el navegador, sin clave:
  `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=LAT|LON&ggsradius=3000&ggsnamespace=6&ggslimit=20&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=800&format=json&origin=*`
  Solo image/jpeg. Muestra SIEMPRE autor y licencia (texto plano, sin HTML) y enlace a la página del archivo.
  Pie: "Foto de la zona, puede no ser del propio sendero". Lógica en `lib/peak/fotos.ts`, con caché en memoria.
- Botones: "Descargar GPX" (generado en el navegador a partir del track) y "Empezar ruta" → seguimiento.
- Consejos de la ruta y el aviso de ruta sin revisar / AEMET / incendios, como en el asesor.

## 6. Seguimiento `/rutas/[id]/seguir`
Mapa grande con el recorrido y tu posición (RoutesMap admite props opcionales, sin romper usos actuales).
Panel con casillas: Tiempo, Distancia hecha, Subida hecha, Falta, Ritmo (min/km), Velocidad (km/h); debajo el
perfil con tu punto. Botones Empezar/Pausar/Seguir y "Resumen" (termina y enseña el resumen).
- `navigator.geolocation.watchPosition` solo tras pulsar Empezar; limpiar al pausar y desmontar.
- Ignorar lecturas con accuracy > 50 m y saltos < 5 m. Wake Lock si existe (y recuperarlo al volver visible).
- Lógica pura en `lib/peak/seguimiento.ts` con tests (`lib/peak-seguimiento.test.ts`): distancia acumulada, ritmo,
  velocidad, progreso sobre el recorrido (punto más cercano), falta, subida hecha según el perfil, aviso si estás
  a más de 100 m del recorrido.
- Errores claros (permiso denegado, sin señal). Aviso visible: "Deja la pantalla encendida; esto no sustituye a un GPS".
- La posición no sale del móvil (dilo en pantalla).

## Favoritas
`lib/peak/favoritas.ts`: localStorage + useSyncExternalStore (sin errores de hidratación). Tests de la parte pura.

## Al terminar
`npm run check` sin errores ni avisos. Resume qué archivos has tocado y qué no has podido hacer.
