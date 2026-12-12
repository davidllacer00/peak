# PEAK · Sistema de diseño «Aurora de cumbre» (Reference Fidelity)

Los valores viven en `app/globals.css`. Este documento explica cómo usarlos.
La referencia anterior (lenguaje visual de Starbucks) queda en el historial de git.

## Dirección artística
Las imágenes de referencia son la fuente de verdad visual: cristal esmerilado luminoso, fondo aurora (hielo, lavanda y salvia sobre blanco perla), Soft UI puntual, fotografía grande con paneles que flotan encima, geometría muy redondeada y negro profundo junto al verde PEAK. No es «Liquid Glass» de Apple: sin refracciones. No se copian funciones, textos, mapas, nombres ni estructura.

Tres planos: **fondo** (aurora fija) → **contenido** (paneles de cristal) → **flotante** (barra lateral o inferior, botones circulares, velos sobre foto).

## Color
| Token | Valor | Uso |
|---|---|---|
| `--paper` / `--paper-2` | #eef1f8 / #e6eaf4 | Fondo y zona alternativa |
| `--card` | #ffffff | Superficie sólida para leer |
| `--ink` / `--ink-soft` | #0c1014 / #46505c | Texto y texto secundario |
| `--line` / `--line-strong` | tinta al 11 % / #78827d | Hilos decorativos / bordes de campos |
| `--brand` / `--accent` | #006241 / #00754a | Marca / botones, selección, foco |
| `--house` | #10261e | Verde casi negro: bandas de contraste, burbujas propias |
| `--mint` | #e4efe9 | Burbujas y datos |
| `--gold` / `--gold-wash` | #cba258 / #f8f3e7 | Cumbre, «Próximamente», avisos |
| `--warning` / `--danger` | #fbbc05 / #c82014 | Solo significado, nunca adorno |
| `--tint-lila` / `-cielo` / `-salvia` | #d3ccff / #c3ddff / #c6ecd8 | Aurora del fondo |
| `--iris` | degradado blanco → lavanda → menta | Iridiscencia de los paneles |

**Verde:** no domina. Está en la marca, la acción principal, lo seleccionado, el recorrido del mapa y dos bandas oscuras. Los tintes azul y lavanda nunca se usan en controles ni texto.

## Tipografía
Una sola familia, **Plus Jakarta Sans** (variable, servida por la propia web con `next/font`). No pretende ser la de la referencia.

| Nivel | Tamaño | Peso / tracking |
|---|---|---|
| Display (h1) | 36 → 48 → 60–72 px | 800 / −0,032 em |
| H2 | 30 → 48 px | 700 / −0,022 em |
| H3 | 18–24 px | 700 / −0,022 em |
| Cuerpo | 16–18 px, interlínea 1,5 | 400 |
| Etiqueta / botón | 14–16 px | 600–700 |
| Antetítulo (`.eyebrow`) | 14 px | 700, +0,02 em |
| Pie de foto / dato menor | 12–14 px | 400–700 |
| Cifras | `tabular-nums`, 20 px en datos | 800 |

## Forma, espacio y profundidad
- Radios: tarjeta y panel 28 px (`--radius-card`), banda 36 px, velo 22 px, datos 16 px, botones, campos, chips y barras en cápsula, botones de icono circulares.
- Espaciado: escala de 4 px; secciones 72 px. Contenido máximo 72 rem.
- Sombras azuladas y difusas, con un brillo interior de 1 px.
- Puntos de cambio: 48 rem (barra inferior ↔ cabecera), 64 rem (barra lateral), 80 rem (dos columnas).

## Materiales
| Material | Dónde | Cómo |
|---|---|---|
| Panel (`.ticket`) | Bloques de contenido | `--iris` + desenfoque 22 px, borde blanco |
| Velo (`.velo`) | Sobre fotografías | Blanco 86 % + desenfoque 16 px |
| Navegación | Lateral, cabecera y barra móvil | Cristal + desenfoque 22 px |
| Sobre banda oscura | Paneles en «El problema» y «Demo» | Base sólida |
| Sólido | Botones, datos, pies de foto | Sin desenfoque |

Reglas: no animar el desenfoque ni anidar paneles. Con `prefers-reduced-transparency` o sin `backdrop-filter`, todo pasa a blanco sólido.

## Fotografía
Solo las fotos existentes. Ficha: portada de 27–34 rem con el título en un velo. Tarjetas: foto de 16 rem con el panel de datos solapado. El crédito siempre visible.

## Componentes
`.btn` + `.btn-primary` (verde) o `.btn-outline` (negro; blanco sobre banda oscura) · `.chip` (filtros, pestañas; seleccionado = verde) · `.icon-btn` 44 px circular (`.orbe`: micrófono con halo) · `.velo` · `.field` 48 px con borde visible · `.ticket` tarjeta · `.lift` tarjeta que se eleva al pasar · `.app-nav` · `.eyebrow` · `.badge`.

Estados: reposo, hover (tono o elevación), foco (anillo verde de 3 px; blanco sobre oscuro), pulsado (`scale .98`), seleccionado (`aria-pressed` / `aria-current`), desactivado (50 %), cargando y error (texto, con `role` cuando ya existía).

## Iconos
Los propios de `components/iconos.tsx`: línea de 1,8, 20 px, `currentColor`. No añadir librerías.

## Movimiento
`--dur` 180 ms, `--ease` cubic-bezier(.2,.7,.2,1). Solo `transform`, `opacity` y color. `prefers-reduced-motion` lo apaga todo.

## Accesibilidad
Contraste de texto ≥ 4,5:1 (grande ≥ 3:1), bordes de campo ≥ 3:1, controles ≥ 44 px, foco siempre visible, enlace «Saltar al contenido», estado nunca solo por color cuando hay texto.

## Bien y mal
| Bien | Mal |
|---|---|
| Un panel de cristal sobre la aurora | Tarjeta dentro de tarjeta con borde y sombra |
| Datos en cajas suaves sin sombra | Panel de cristal dentro de otro |
| Un botón verde por zona; el resto negro o chip | Tres botones verdes compitiendo |
| Lavanda solo de fondo | Botones o texto lavanda |
| Titular grande y aire | Texto sobre foto sin banda de contraste |

## Innegociables
No se quita contenido ni se cambia una función por estética. Créditos de fotos y mapas siempre visibles. Avisos de seguridad y privacidad siempre legibles.

## Producto en cinco áreas (rama `producto/mvp`)

- Navegación principal: Para ti, Explorar, Actividad, Comunidad, Mi PEAK. Barra lateral en escritorio (con atajos a Favoritas y ¿Qué es PEAK?), cápsula inferior en móvil.
- Subsecciones: `components/ui/AreaTabs.tsx`, cápsulas; la activa en verde y siempre visible.
- Cabecera de pantalla: `components/ui/Pantalla.tsx`.
- Demo: `DemoMarca` (etiqueta negra «DEMO» sobre dorado suave) una vez por pantalla; aviso fijo solo en navegación y descargas.
- Patrones: `Avatar` con iniciales (sin fotos de personas), `Anillo` de progreso, `Barras`, interruptor `.interruptor`, `DatosRuta` para métricas.
- Cada pantalla tiene su composición: la comunidad es un hilo estrecho, los mensajes van en dos columnas, los logros en rejilla de insignias, el planificador en formulario + mapa.
- Ajustes de accesibilidad: `data-solido` (sin cristal) y `data-quieto` (sin movimiento) en `<html>`.
