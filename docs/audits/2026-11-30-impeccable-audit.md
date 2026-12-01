# Auditoría técnica /impeccable audit

- **Fecha:** 2026-11-30
- **Rama / commit:** `servicios-base` / `85e7800`
- **Skill impeccable:** 4.12.0 (playbook `reference/audit.md`)
- **Alcance:** sitio completo (en + es), 15 páginas del build.
- **Renderizado (Chromium de Playwright, build de producción con `astro preview`):** desbordamiento horizontal a 320/390/768/1440 en las 8 rutas principales; tamaños de objetivo táctil a 390x844 (contexto táctil); contraste calculado de todo el texto visible a 1440 (home, projects, about, contact, now); axe-core (wcag2a/aa/21aa/22aa + best-practice) en en/es/404, 1440; `prefers-reduced-motion: reduce` en home; recorrido con Tab y Shift+Tab en home a 390; WebGL2 por SwiftShader (el hero 3D sí arrancó, sin errores de consola).
- **Solo código (no renderizado):** modo claro (no existe), RTL (no aplica, solo en/es), escalado de texto al 200 %, gesto táctil real (el hero ignora el toque; no hay superficies de arrastre), lector de pantalla, WebKit/Firefox, Lighthouse, 60 fps en móvil real.
- **Detector automático:** NO corrió en local (el lanzador descarga un binario y se rechazó). La integridad de implementación se revisó a mano contra sus categorías. Correrá en CI: `npx impeccable@4.12.0 detect --github src/` (`.github/workflows/ci.yml`). Sus hallazgos pueden sumar a este reporte.
- La dirección de arte (`docs/design/2026-11-26-direccion-unsc.md`) manda sobre las advertencias genéricas: HUD, Saira, esquinas cortadas, mono para datos y solo modo oscuro son decisiones, no defectos.

## Audit Health Score

| # | Dimensión | Nota | Hallazgo clave |
|---|---|---|---|
| 1 | Accesibilidad | 3 | El header fijo tapa el foco al navegar con teclado; foco del menú recortado |
| 2 | Rendimiento | 3 | Chunk de three.js justo en el tope del presupuesto (140.6 KB gz) |
| 3 | Theming | 3 | Sistema de tokens sólido; solo modo oscuro por decisión; `white` literal en el botón |
| 4 | Responsive | 3 | `/contact` desborda a 320 px (Turnstile de 300 px) |
| 5 | Integridad de implementación | 3 | Coherente y propia; un kicker sobre el H1 y un enlace de idioma muerto en 404 |
| **Total** | | **15/20** | **Bueno: atender las dimensiones débiles** |

## Veredicto de integridad de implementación

**Pasa.** El sitio expresa un sistema propio y reconocible, no una plantilla intercambiable:

- Todo el color sale de `src/styles/tokens.css`; la escena y el póster leen tokens (`--scene-*`, `--star-*`). Únicos HEX en `src`: `#ff00ff` como color de error de depuración en `src/scene/hero.ts:91` y `theme-color` en `src/layouts/Base.astro:29` (no admite `var()`). Ambos son legítimos. Único literal de color fuera de tokens: `white` en `color-mix` de `src/components/Button3D.astro:72,84,87` (P3 menor, sin impacto visible).
- Cada pieza HUD muestra un dato real (fecha simulada, longitud media de la Tierra, estrellas del catálogo, cuerpos, rapidez, último suceso con su rareza real): `src/views/Home.astro:39-47`. Cumple la regla de la dirección de arte.
- Sin degradado en texto, sin glassmorphism (la cabecera solo mezcla color, sin `blur`), sin bloom, sin morado/índigo, sin tarjetas icono+título+texto, sin radios ni sombras uniformes (`clip-path` con esquinas cortadas). La rejilla de proyectos rompe la uniformidad (primera tarjeta a ancho completo, `Home.astro:105`).
- Fuentes propias con `@fontsource` (Saira / Saira Condensed), no una fuente de sistema como voz de display.
- Revisado a mano contra las categorías del detector: sin barras laterales de una sola cara (`.now li::before` es un guion de 10x2; el subrayado del menú es una línea completa), sin sombras de bloque duras, sin emoji como icono (la flecha `↗` es `aria-hidden`).
- Reservas: un kicker sobre el H1 (P3-1) y un enlace de idioma muerto en 404 (P3-3).

## Resumen ejecutivo

- Score: **15/20 (Bueno)**.
- Hallazgos: **P0: 0 · P1: 2 · P2: 2 · P3: 4**.
- axe-core: 0 violaciones en las 8 rutas renderizadas. Los problemas de abajo los encontró la medición, no el barrido automático.
- Críticos, en orden:
  1. El header fijo tapa por completo elementos enfocados con teclado (WCAG 2.4.11).
  2. `/contact` y `/es/contact` desbordan y recortan los campos a 320 px (WCAG 1.4.10).
  3. El foco del menú está recortado arriba y abajo por `overflow-x: auto`.
  4. Formulario: sin indicación visible de campos obligatorios y el botón enfocado se deshabilita al enviar.
- Siguiente paso: un `harden` corto sobre header y formulario y un `adapt` para 320 px; el resto es pulido.

## Hallazgos por severidad

### P1

**[P1] El header fijo oculta el elemento enfocado al navegar hacia atrás**
- **Ubicación:** `src/components/Header.astro:37` (`.top { position: sticky; top: 0 }`); `src/styles/global.css` no define `scroll-padding-top` (medido: `auto`).
- **Categoría:** Accesibilidad
- **Evidencia (Chromium, 390x844):** con Shift+Tab desde el pie, "Code ↗" quedó en `top=58, bottom=102` con el header terminando en y=113: el control queda 100 % tapado. A 390 px el header mide 113 px (marca + menú en dos filas), 13 % de la pantalla. A 1440 px mide ~60 px y el mecanismo es el mismo (código, no medido).
- **Impacto:** quien navega con teclado, teclado móvil o conmutador pierde de vista dónde está el foco.
- **Estándar:** WCAG 2.2 SC 2.4.11 Focus Not Obscured (AA).
- **Recomendación:** `html { scroll-padding-top: var(--header-h) }` con valores distintos en móvil y escritorio, o reducir la altura móvil (menú en una sola fila). Mismo valor como `scroll-margin-top` de `#main`.
- **Comando sugerido:** `/impeccable harden`

**[P1] `/contact` desborda a 320 px y recorta el formulario**
- **Ubicación:** `src/views/Contact.astro:51` (`.cf-turnstile` con `data-size="flexible"`, mínimo 300 px) dentro de `.form` (`:77`, grid con `padding` 24 px) y el `clip-path` de `.plate`.
- **Categoría:** Responsive
- **Evidencia (Chromium):** a 320 px `scrollWidth = 349` en `/contact` y `/es/contact`; el contenedor deja 224 px útiles y los campos miden 300 px, así que inputs, textarea y widget salen cortados por el borde de la placa (captura revisada). 390/768/1440 sin desborde; las otras 6 rutas sin desborde a 320.
- **Impacto:** el formulario es el objetivo principal del sitio (empleo); en un teléfono estrecho o con zoom al 400 % los campos se ven cortados.
- **Estándar:** WCAG 1.4.10 Reflow (AA).
- **Recomendación:** `.form { grid-template-columns: minmax(0, 1fr) }`, `.field, .cf-turnstile { min-width: 0 }`; probar `data-size="compact"` bajo 360 px o `padding` de 16 px a 320. Verificar que el widget deje de forzar 300 px.
- **Comando sugerido:** `/impeccable adapt`

### P2

**[P2] El anillo de foco del menú queda recortado arriba y abajo**
- **Ubicación:** `src/components/Header.astro:41` (`nav { overflow-x: auto }` vuelve `overflow-y` a `auto`) con el foco global `outline: 2px; outline-offset: 3px` (`global.css`).
- **Categoría:** Accesibilidad
- **Evidencia (Chromium, 390):** la caja del enlace enfocado coincide con la del `nav` (60-104 px) y en la captura solo se ven las barras izquierda y derecha del anillo. A 1440 px la regla es la misma (código).
- **Impacto:** el indicador sigue visible por los lados, pero más débil justo en la navegación principal.
- **Estándar:** WCAG 2.4.7 / 2.4.13.
- **Recomendación:** `padding-block: 6px` en `nav`, u `outline-offset: -2px` en `nav a`; en escritorio quitar `overflow-x`.
- **Comando sugerido:** `/impeccable polish`

**[P2] Formulario: campos obligatorios sin indicación y foco perdido al enviar**
- **Ubicación:** `src/views/Contact.astro:35-45` (los tres campos son `required` solo por atributo; sin marca ni leyenda); `src/scripts/contact-form.ts:29` y `:43-44` (`button.disabled = true` sobre el botón enfocado, se reactiva sin devolver el foco).
- **Categoría:** Accesibilidad
- **Impacto:** quien no ve el aviso nativo no sabe qué es obligatorio hasta fallar; al enviar, el navegador suelta el foco del botón deshabilitado y vuelve a `body`. Además `.status` (`Contact.astro:55`) está en `display: none` mientras está vacío (`:86`); algunos lectores no anuncian una región viva que aparece ya con texto (no probado con lector de pantalla).
- **Estándar:** WCAG 3.3.2 Labels or Instructions; 2.4.3 Focus Order.
- **Recomendación:** "(obligatorio)" o `*` con leyenda; `aria-disabled="true"` en vez de `disabled`; mantener `.status` en el flujo con `min-height` para que la región exista siempre.
- **Comando sugerido:** `/impeccable harden`

### P3

**[P3-1] Kicker encima del H1**
- **Ubicación:** `src/views/Home.astro:31` (texto en `src/i18n/ui.ts:20`). Los `dt.eyebrow` de `ProjectCard.astro:19-21` y `About.astro:32` son etiquetas legítimas.
- **Categoría:** Integridad de implementación
- **Nota:** el piso de oficio veta el kicker sobre el H1; la dirección de arte no lo ordena. Aquí porta la profesión (dato que el H1 no tiene) y el estilo HUD lo respalda: decisión a confirmar con Jalil, no error.
- **Comando sugerido:** `/impeccable critique`

**[P3-2] Objetivos táctiles por debajo de 44 px (cumplen AA, no el criterio del proyecto)**
- **Ubicación:** `Header.astro:39` (marca 142x26 px a 390, sin `min-height`), nav "Now" 40x44 y "ES" 43x44 (`Header.astro:43-45`), `Footer.astro:23` ("Jaltus" 42x44).
- **Medido:** Chromium táctil a 390x844. Todos superan el mínimo AA de 24 px (SC 2.5.8); el resto de los controles de home, projects, about y contact cumple 44 px.
- **Recomendación:** `min-height: 44px` en la marca y más `padding-inline` en el menú móvil.
- **Comando sugerido:** `/impeccable adapt`

**[P3-3] En la 404 el cambio de idioma lleva a una ruta inexistente**
- **Ubicación:** `Header.astro:50`, `Base.astro:25-28`; `dist/404.html` apunta a `/es/404` y `src/pages/es/` no tiene 404.
- **Impacto:** página `noindex`; el enlace y el `hreflang="es"` llevan a la misma 404 en inglés. Daño bajo.
- **Recomendación:** crear `src/pages/es/404.astro` con `NotFound` o quitar el selector en la 404.
- **Comando sugerido:** `/impeccable polish`

**[P3-4] Rendimiento: márgenes finos**
- `dist/_astro/hero.*.js`: 559 813 B, **140 564 B gzip**; el presupuesto de `CONTEXTO.md` es ≤ 140 KB gz (cumple en KiB, no en kB). Cualquier cambio en la escena lo rebasa. Carga diferida (JS inicial de la home: 3.4 KB, 1.7 KB gz), así que no afecta el primer render.
- Las fuentes (4 woff2, ~63 KB) no se precargan; el titular puede parpadear al cambiar de fuente (`swap`).
- `src/lib/light.ts:27` lee `getBoundingClientRect` y escribe estilos en el mismo ciclo por botón; con 2-3 botones es despreciable. `src/scripts/hero-boot.ts:27` evalúa `prefers-reduced-motion` solo al arrancar: si se activa con la página abierta, la escena sigue hasta recargar.
- **Comando sugerido:** `/impeccable optimize`

## Patrones y problemas sistémicos

- **Recortes de la estética:** el `clip-path` de `.plate` y el `overflow-x` del menú recortan el anillo de foco y el contenido que se desborda. Regla común: relleno suficiente dentro de los recortes y nada que dependa del `outline` fuera de ellos.
- **Header fijo sin compensación de scroll:** afecta a cualquier ancla y a todo recorrido con teclado; una variable `--header-h` lo arregla en todo el sitio.
- **Terceros con ancho fijo:** Turnstile es el único contenido con ancho mínimo propio; revisar cualquier embed futuro (video, mapas).
- **Texto HUD de 12 px (`--text-hud`):** contrasta bien (≥ 6.2:1) y es la voz de la dirección de arte; solo hay que evitar bajarlo más.

## Hallazgos positivos

- **Contraste:** medido en navegador en 5 rutas, ningún texto cae bajo 6.2:1 (el más bajo: etiquetas 12 px sobre `surface-2`, 6.24:1). Coincide con `docs/design/contraste.md`.
- **axe-core: 0 violaciones** (wcag2a/aa/21aa/22aa y best-practice) en en, es, contacto y 404; encabezados ordenados, landmarks, `lang` por página, enlace de salto, `aria-current` en el menú.
- **Movimiento:** con `prefers-reduced-motion` la escena 3D no carga (póster fijo, lecturas en vivo ocultas), el botón 3D queda sin inclinación ni transición pero conserva foco/hover; no hay apagón global de `0.01ms`. El hero limita `devicePixelRatio`, pausa fuera de pantalla y en pestaña oculta, recupera la pérdida de contexto WebGL y hace `dispose` completo (`src/scene/hero.ts:621, 686-714`). Ignora el puntero táctil.
- **Carga:** hero 3D diferido tras `load`, `requestIdleCallback`, visibilidad y WebGL2 (`hero-boot.ts`); el póster SVG calculado en el build lo reemplaza; CSS 21 KB; caché inmutable en `/_astro/*`.
- **CSP:** `security.csp` con hashes más `public/_headers`; la página de contacto abre solo Turnstile (`Contact.astro:12-16`). Sin errores de CSP en consola.
- **Táctil:** sin superficies de arrastre; los botones 3D son `<a>`/`<button>` reales de 48 px, la luz solo con `hover: hover` y ratón (`light.ts:20`); `:focus-visible` equivale al hover.
- **Tokens:** una sola fuente de color, escala tipográfica fluida, espaciado, movimiento y escena en `tokens.css`.
- **Formulario:** etiquetas visibles con `for`, `autocomplete` correcto, trampa para bots fuera de pantalla, mejora progresiva (el POST funciona sin JS).
- Sin desborde horizontal a 390, 768 y 1440 en ninguna ruta, y a 320 en todas menos `/contact`.

## Acciones recomendadas

1. **[P1] `/impeccable harden`**: `scroll-padding-top` ligado a la altura del header (WCAG 2.4.11).
2. **[P1] `/impeccable adapt`**: reflow del formulario de contacto a 320 px; de paso objetivos de 44 px en marca y menú.
3. **[P2] `/impeccable harden`**: campos obligatorios indicados, no deshabilitar el botón enfocado, región de estado siempre presente.
4. **[P2] `/impeccable polish`**: foco del menú sin recorte; ES en la 404; decidir el kicker del H1.
5. **[P3] `/impeccable optimize`**: holgura del chunk de three.js, precarga de la fuente de titulares, detener la escena si `reduced-motion` cambia en vivo.
6. **Final: `/impeccable polish`** y volver a correr `/impeccable audit` (más el detector de CI).

> Puedes pedirme estos pasos uno por uno, todos juntos o en el orden que prefieras. Re-corre `/impeccable audit` tras los arreglos.
