# Rediseño visual · informes

## 0. Versión vigente: «Aurora de cumbre» (Reference Fidelity)
David pidió después que mandaran las referencias. Sustituye a la versión C descrita más abajo (capturas en `docs/capturas/glass/version-c/`, con su parche).

- **Cambios:** fondo aurora, paneles de cristal iridiscente, barra lateral en escritorio y cápsula flotante en móvil, cápsulas y círculos, micrófono esférico, portada de ficha inmersiva con velo y tarjetas con panel solapado.
- **Letra:** comparadas Outfit, Plus Jakarta Sans y Manrope; se mantiene Plus Jakarta Sans.
- **Comprobado:** 32 pruebas y compilación; inventario de 10 pantallas idéntico; recorridos (asesor, filtros, GPX, favoritas, seguimiento, viajes con base de datos simulada) correctos; 10 páginas × 5 anchos (320, 375, 768, 1024, 1440) sin fallos de desborde, contraste medido ni botones pequeños.
- **Rendimiento** (5 cargas alternadas, LCP antes → después, ms): inicio 132 → 116, qué es 236 → 172, rutas 488 → 440, ficha 1280 → 836. Sin empeoramiento observado.
- **Sin comprobar:** esta versión no la ha revisado Codex; 390, 430, 1280, 1920 y 2560 px; fluidez al desplazar en un móvil real (hay más desenfoques que antes).


Rama `design/glass`, comparada con `main`. Sistema de diseño: [DESIGN.md](../DESIGN.md).
Capturas (solo en local): `docs/capturas/glass/` → `antes/`, `despues/`, `propuestas/`, `anchos/`.

## 1. Justificación del diseño

### Qué se toma de las referencias
Fondo claro con tintes fríos, paneles blancos muy redondeados, fotografía grande, barra flotante translúcida en móvil, botones secundarios negros, cifras destacadas y jerarquía tipográfica fuerte. No se copian funciones, textos, mapas, nombres ni estructura (la referencia usa barra lateral y azul; PEAK mantiene su cabecera y su verde).

### Tres propuestas probadas
Aplicadas sobre la web real, con contenido real, en escritorio y móvil, sin tocar el proyecto.
- **A · Fidelidad:** barra lateral, paneles esmerilados, fondo azul-lavanda, Plus Jakarta Sans.
- **B · Cristal verde:** cabecera flotante, atmósfera verde intensa, Outfit + DM Sans.
- **C · Editorial:** hilos finos, cristal mínimo, dos columnas en la portada, Manrope.

| Criterio (peso) | A | B | C |
|---|---|---|---|
| Parecido a la referencia (20) | 9 | 7 | 6 |
| Calidad visual (20) | 8 | 7 | 8 |
| Facilidad de uso (15) | 7 | 7 | 9 |
| Identidad propia (10) | 6 | 8 | 8 |
| Rendimiento previsto (15) | 7 | 5 | 9 |
| Adaptación a pantallas (10) | 7 | 7 | 9 |
| Accesibilidad (5) | 8 | 6 | 9 |
| Mantenimiento (5) | 6 | 6 | 8 |
| **Total** | **7,5** | **6,7** | **8,1** |

Gana C por uso, móvil y coste; se le injertan de A el fondo atmosférico, los botones negros y la tipografía. La puntuación es un juicio de diseño, no una medición; el rendimiento de las propuestas se estimó.

- **Verde:** marca, acción principal, selección, recorrido y dos bandas oscuras.
- **Letra:** Plus Jakarta Sans, la más cercana en carácter y legible en datos; un solo archivo.
- **Cristal:** solo cabecera y barra móvil; lo que se lee va sobre blanco sólido.
- **Identidad:** logo, póster, curvas de nivel, voz del Tío Pepe y verde.

## 2. Informe técnico

**Archivos:** `app/globals.css` (tokens y componentes reescritos), `app/layout.tsx` (fuente), `app/not-found.tsx` (nuevo), y cambios de clases en 19 componentes.
**Cambios que no son solo color:** portada en dos columnas en escritorio; se quitan los dos «postes» decorativos del cartel de «El problema»; la página 404 toma el diseño de PEAK (mismo contenido); el día del tiempo ya no sale como «14 De Diciembre»; el hueco de carga de la ficha ocupa la pantalla y el pie deja de saltar.
**Dependencias:** ninguna nueva. Cuatro familias de letra pasan a una.
**Sin tocar:** `lib/`, `app/api/`, datos, base de datos, rutas, autenticación e integraciones.

### Comprobaciones
| Comprobación | Resultado |
|---|---|
| Lint, tipos y 32 pruebas | Sin errores |
| Compilación de producción | Correcta |
| 10 páginas × 10 anchos (320–2560) | Sin desplazamiento lateral, sin fallos de contraste de texto medidos, sin botones < 44 px |
| Errores de JavaScript | Ninguno en los recorridos |
| Teclado (portada) | Foco visible en los 12 primeros elementos |

El contraste se midió contra los colores de fondo planos, no contra los degradados ni las fotos.

### Rendimiento
Compilación de producción, móvil 375 px, CPU 4 veces más lenta, sin caché, en este Mac (con otras cosas abiertas).

Peso transferido: fuentes **129 KB → 28 KB**; CSS 8,9–11,9 KB → 8,3–11,3 KB; JavaScript igual (+0,02 KB).

Tiempos, medianas de 9 cargas alternando versión antigua y nueva (ms):
| Página | FCP antes → después | LCP antes → después | Bloqueo (TBT aprox.) |
|---|---|---|---|
| Inicio | 100 → 92 | 100 → 92 | 0 → 0 |
| Qué es | 168 → 148 | 168 → 148 | 0 → 0 |
| Rutas | 112 → 136 | 568 → 648 | 115 → 106 |
| Ficha | 108 → 84 | 736 → 672 | 0 → 0 |

«Rutas» se repitió con 13 cargas: LCP 612 antes, 504 después. Las diferencias están dentro del ruido; no se observa empeoramiento. Una primera tanda sin alternar dio valores mucho peores en ambas versiones según la carga del equipo, y se descartó.

Salto de diseño (CLS): 0 salvo la ficha, 0,076 (antes 0,072), al llegar la foto de portada; es anterior al rediseño y está en la zona «buena» (< 0,1).

**No medido:** INP (necesita usuarios reales), móvil físico, fluidez en hardware modesto.

## 3. Informe funcional

Inventario automático de textos y controles de 10 pantallas, antes y después: mismos textos y controles (sin distinguir mayúsculas; en «Mi PEAK» y en el viaje el nombre del destino ya no se fuerza a mayúsculas).

| Función | Cómo se comprobó |
|---|---|
| Asesor (5 respuestas → ruta, veredicto, tiempo, equipo, mapa) | Recorrido completo |
| Buscar y filtrar rutas; «Ver en el mapa» | 104 → 29 (≤ 8 km) → 2 (+ varios días); «Calderona» 13 |
| Ficha: dibujar recorrido, GPX, favorita | GPX descargado, favorita guardada |
| Seguimiento: empezar, pausar, resumen | GPS simulado |
| Registro (formulario), viajes, maleta, tiempo, notas, guardar viaje | Sesión y base de datos **simuladas**: ninguna petición llegó a Supabase |

**Sin comprobar:** voz con micrófono, GPS en un móvil real, alta y acceso reales, borrar un viaje, compartir desde un móvil.

## 4. Revisión independiente (Codex)
Nueve hallazgos, todos atendidos: texto de ejemplo poco legible, enlaces y botones del mapa por debajo de 44 px, 404 con contenido añadido, créditos recortados, movimiento reducido incompleto, destinos largos, foco tapado por las barras, gancho del modo oscuro y documentación desfasada.

## 5. Pendiente
- El mensaje de la 404 sigue en inglés (cambiar textos no estaba autorizado).
- La imagen para redes (`app/opengraph-image.tsx`) conserva el estilo anterior.
- El modo oscuro sigue preparado y sin activar; sus colores nuevos no se han revisado.
