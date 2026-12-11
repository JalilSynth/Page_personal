---
feature: tierra-alta-dinamica
fecha: 2026-12-11
estado: experimental
reutilizada: no
---
## Qué
Movimiento para la muestra Tierra Alta, todo hecho con código (sin imágenes ni video generados):
- **Hero:** jarrón de barro en el torno con three.js. El scroll sobre el hero levanta el barro de un bulto bajo al jarrón terminado (interpola dos perfiles) y gira el torno. Lo primero que se pinta es un SVG del jarrón terminado, cuya silueta sale del mismo perfil; el canvas se funde encima cuando está listo.
- **Ficha del Jarrón Ceniza:** visor 360° (`role="slider"`, arrastre con pointer events, flechas ← → de 15°, Shift 45°, Inicio vuelve a 0°) con texto de ayuda visible. Solo en piezas `kind: 'vase'`; las demás fichas no cambian.
- **Agregar al carrito:** un clon de la miniatura vuela al contador (FLIP, `transform`/`opacity`, 500 ms, Web Animations API) y el contador da un pulso; el conteo usa la lógica de siempre.
- **Textiles:** sección nueva «Textiles de telar, hilo por hilo» con un patrón de telar (urdimbre olivo, trama terracota, grecas en tinta, rombos) que se dibuja con `stroke-dashoffset` al entrar en pantalla, una sola vez.
- Limpieza: fuera los `<p class="eyebrow">` sobre los encabezados (inicio, ficha, carrito, recuadro); el «Ejemplo» de Opiniones pasa al `h2` como `<span class="ejemplo">`; la categoría y técnica de la ficha quedan debajo del `h1`. `.ta p` ya tenía `text-wrap: pretty`.

## Por qué
Mostrar en una muestra de tienda que el movimiento puede ser artesanal y ligero: nada pesado antes de `load`, estado final sin JS, sin WebGL o con reduced-motion, y LCP igual de ligero (SVG en línea).

## Cómo
- Perfil del torno, silueta SVG, avance del scroll, giro, teclado y engobe en `src/lib/tierra-alta-pot.ts` (funciones puras, con pruebas).
- Escena en `src/scene/tierra-alta-pot.ts`: `LatheGeometry` (64 puntos de pared exterior + 12 interior; 96 segmentos, 64 en equipos táctiles), `MeshStandardMaterial` rugoso (0.9) con colores por vértice (bandas y puntos de engobe que dejan ver el giro, anillos de torneado y grano), cabeza del torno con marcas de barbotina, pedestal, luz hemisférica + una direccional, fondo transparente. Importa de `three/src/Three.js` para no partir el chunk 3D de la portada.
- Sin bucle: se dibuja solo cuando cambia el avance (scroll) o el ángulo (arrastre/teclas). En pausa fuera de pantalla (IntersectionObserver) y con la pestaña oculta. Pixel ratio ≤ 1.5 en móvil (≤ 2 en escritorio). Al cambiar t se copian posiciones y normales de una LatheGeometry temporal (t cuantizado a 1/200).
- Arranque en `src/scripts/tierra-alta-motion.ts` (dentro del chunk de `tierra-alta.ts`): espera `load` + `requestIdleCallback`; nunca pide el chunk con reduced-motion o sin WebGL2. `dispose()` libera geometrías, materiales y contexto en `pagehide`, al activar reduced-motion o si se pierde el contexto.
- CSS: estado final por defecto; `@media (prefers-reduced-motion: reduce)` y `@media (scripting: none)` lo fuerzan. En el DOM solo se anima `transform`, `opacity` y `stroke-dashoffset`. Estilos de posición del clon por CSSOM (compatible con la CSP).

## Archivos
- `src/lib/tierra-alta-pot.ts` (+ `tierra-alta-pot.test.ts`), `src/lib/tierra-alta-art.ts` (`heroSvg` nuevo, `weaveSvg`, `artBg`), `src/lib/tierra-alta.test.ts`
- `src/scene/tierra-alta-pot.ts`, `src/scripts/tierra-alta-motion.ts`, `src/scripts/tierra-alta.ts`
- `src/pages/es/muestras/tierra-alta/{index,carrito}.astro`, `producto/[slug].astro`, `src/components/tierra-alta/Includes.astro`, `src/styles/tierra-alta.css`
- `e2e/tierra-alta.spec.ts`

## Cómo probarla
- `npx vitest run` (perfil, silueta, scroll, teclado, SVG sin `style`).
- `npx playwright test e2e/tierra-alta.spec.ts`: canvas tras `load`, reduced-motion sin pedir el chunk, vuelo al carrito y contador, telar en `stroke-dashoffset: 0`, visor con flechas y axe, contexto sin JS.
- A mano: `/es/muestras/tierra-alta` (bajar despacio por el hero) y `/es/muestras/tierra-alta/producto/jarron-ceniza`.

## Resultados
Chunk 3D `tierra-alta-pot.*.js`: 542 KB sin comprimir, 135.8 KB gzip -9 (lleva el núcleo de three.js). Chunk de Tierra Alta: 11 KB, 4.6 KB gzip (antes 1.9 KB). vitest 302 pruebas; `astro check` 0 errores; build OK. e2e sin correr aquí.

## Decisiones y pendientes
- Con movimiento permitido el canvas arranca con el barro a medio levantar (t = 0.3) y sube al bajar; la ilustración estática muestra el jarrón terminado (estado final).
- El visor 360° solo existe para el jarrón: girar un tapete o una canasta con la geometría de un jarrón sería engañoso.
- Pendiente revisar en dispositivo real la luz y el encuadre del canvas contra el SVG.
