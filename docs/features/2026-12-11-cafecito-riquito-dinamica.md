---
feature: cafecito-riquito-dinamica
fecha: 2026-12-11
estado: experimental   # e2e escrito, pendiente de correrlo
reutilizada: parcial   # patrón de «estado final por defecto + chunk lazy» de la portada del Sol; lógica pura probada con vitest
---
## Qué
> **2026-12-12:** la portada SVG (vertido con `stroke-dashoffset`, `src/scripts/cafecito-pour.ts`, `pourStage`) se reemplazó por una escena 3D: ver `2026-12-12-cafecito-riquito-3d.md`. La taza del pedido y el vapor del menú siguen igual.

Movimiento para «Un cafecito riquito riquito» (`/es/muestras/cafecito-riquito`), todo dibujado por código (SVG + CSS), sin imágenes, video ni red:
- **Portada:** taza vista desde arriba con espresso. Al bajar por la portada, una jarra vierte leche (chorro con `stroke-dashoffset`, mancha de leche con `scale`, jarra con `opacity`) y termina en un corazón de latte art (trazo con `stroke-dashoffset` y relleno con `opacity`). Progreso 0→1 ligado al scroll.
- **Pedido:** la taza del resumen se llena (`transform: scaleY` con origen abajo) conforme se agregan productos; nivel = productos / 6.
- **Menú:** vapor muy tenue (3 hilos, `opacity` + `transform`) sobre las 14 bebidas calientes.
- Quitados los kickers (`<p class="eyebrow">`) sobre los títulos; las marcas «Ejemplo» pasan dentro del título (`<span class="ejemplo">`). Añadido `.cr p { text-wrap: pretty; }` (la raíz de la muestra es `.cr`).

## Por qué
La demo era estática; el movimiento muestra qué se puede hacer sin tocar el rendimiento ni la accesibilidad. Reglas: estado final por defecto, nada oculto esperando JS, sin brillos ni puntos pulsantes.

## Cómo
- **Estado final = HTML.** El SVG de la portada trae el corazón terminado (`stroke-dashoffset="0"`) y el chorro/jarra apagados (`-1` y `opacity 0`). Sin JS, con `prefers-reduced-motion` o con `@media (scripting: none)` se ve eso; no hay clase de «revelado» agregada por JS.
- **Chunk lazy** `src/scripts/cafecito-pour.ts` (816 B gzip, 1.6 KB sin comprimir): `cafecito-riquito.ts` lo importa con `import()` tras `load` y `requestIdleCallback` (timeout 4 s; `setTimeout` de respaldo), y solo si no hay reduced-motion. Mueve las partes `data-pr` por CSSOM (sin atributo `style`, por la CSP).
- **Scroll:** `IntersectionObserver` sobre la portada; solo a la vista se escucha `scroll`/`resize` (pasivos) y se agenda un `requestAnimationFrame` por frame. Pestaña oculta: cancela el rAF y lo retoma al volver. Al salir de la vista, en `pagehide` o si el usuario activa reduced-motion, se desconectan observador y listeners y se quita lo inline (queda el estado final). Deja el avance en `data-pour` (0.00–1.00) en `[data-pour-scene]`.
- **Lógica pura** en `src/lib/cafecito-riquito-logic.ts`: `scrollProgress`, `pourStage`, `fillLevel` (`FILL_LIMIT = 6`), `clamp01`, `isHot`. Etapas: jarra 0–0.08, chorro 0.06–0.2 (se retira 0.7–0.82), leche 0.15–0.72, corazón 0.72–1. El avance es `-top / (alto de la portada × 0.6)`.
- **Taza del resumen:** `summaryCupSvg()` (`.cr-liquid`, `transform-box: fill-box`, origen 50% 100%); `refresh()` del pedido le pone `scaleY(nivel)` y `data-fill`. Con reduced-motion el nivel igual cambia, solo sin transición.
- **Vapor:** `.steam` (aria-hidden) en `ItemRow.astro` solo si `isHot(id)`; `@media (scripting: none)` lo deja quieto y casi invisible; reduced-motion apaga la animación (regla general de la muestra).
- Fondo: se conserva la crema de marca (`#f7efe2`); no se oscureció el papel.

## Archivos
- `src/lib/cafecito-riquito-logic.ts`, `src/lib/cafecito-riquito-art.ts` (portada nueva, `summaryCupSvg`; fuera granos flotantes y ojos parpadeantes), `src/lib/cafecito-riquito.test.ts` (+7 pruebas)
- `src/scripts/cafecito-pour.ts` (nuevo), `src/scripts/cafecito-riquito.ts`
- `src/styles/cafecito-riquito.css`, `src/pages/es/muestras/cafecito-riquito/{index,menu,pedido}.astro`, `src/components/cafecito-riquito/{ItemRow,Includes}.astro`
- `e2e/cafecito-riquito.spec.ts` (nuevo), `e2e/samples.spec.ts` (el test de reduced-motion ya no busca `.cr-float`/`.cr-blink`; usa `.steam i`)

## Cómo probarla
`npx vitest run` · `npx astro check` · `npx astro build` · `npx playwright test e2e/cafecito-riquito.spec.ts e2e/samples.spec.ts -g "cafecito|Un cafecito"`. A mano: abrir la portada, bajar despacio y ver cómo se vierte la leche hasta el corazón; en `/pedido` sumar productos; en `/menu` ver el vapor.

## Resultados
vitest 296 pasan (29 archivos), `astro check` 0 errores, `astro build` 160 páginas. e2e escrito y NO corrido (lo corre Jalil/otro proceso). Sin medir Lighthouse ni capturas.

## Decisiones y pendientes
- La captura `src/assets/samples/cafecito-riquito.png` sigue siendo la portada anterior; conviene regenerarla con `scripts/capture-samples.mjs`.
- La portada parte de «espresso solo» en scroll 0 al montarse el chunk (tras load+idle) y puede haber un cambio visible del corazón terminado al estado inicial; si molesta, mostrar la taza vacía por CSS bajo `@media (scripting: enabled)` o montar en `requestAnimationFrame` justo tras `load`.
