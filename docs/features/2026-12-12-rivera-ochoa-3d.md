---
feature: rivera-ochoa-3d
fecha: 2026-12-12
estado: experimental
reutilizada: parcial   # patrón de tierra-alta-motion.ts (arranque, desmontaje, render a demanda) y contactShadow de src/scene/studio-look.ts
---
## Qué
Maqueta 3D sobria en «Rivera & Ochoa» (`/es/muestras/rivera-ochoa`): una gráfica de barras de arquitectura (papel y grafito, la última barra en el dorado apagado de la marca) sobre un zócalo delgado.
- **Inicio (hero)**: sustituye al pórtico SVG. Las seis barras suben una tras otra con el scroll y la cámara gira despacio alrededor de la maqueta (unos 20°). El avance queda en `data-progress` del contenedor `[data-ro-chart]`.
- **Calculadora**: al primer cálculo, cada gráfica de resultados (ISR e IVA) pasa a barras 3D con cámara ortográfica, alineadas con sus valores y etiquetas; al recalcular cambian de altura con una transición corta (420 ms, salida suave) y solo se dibuja mientras dura. Las barras 2D siguen debajo como respaldo, con las mismas proporciones (`barRatios`) y el mismo texto equivalente en el pie.

## Por qué
La demo pedía un elemento protagonista sin perder seriedad. Se eligió un objeto que habla del oficio (cifras en orden) y se resolvió como maqueta mate: sin brillos, sin degradados, sin vidrio, sin movimiento propio (solo responde al scroll y a los cálculos).

## Cómo
- **Lógica pura** en `src/lib/rivera-ochoa-chart.ts` (sin DOM ni three.js): acomodo de barras normalizado con `barRatios`, `avanceHero` (avance del scroll, mismo criterio que la línea de tiempo pero medido desde arriba), `subida`/`alturaEn` (barras escalonadas), `camaraEn` (giro), `fovPara` (encuadre igual al póster con `preserveAspectRatio meet`), `encuadreCalc` (cámara ortográfica de la calculadora), `alturasEn` (transición) y `posterMaqueta()`, que proyecta las mismas cajas con la misma cámara para dibujar el póster SVG del estado final.
- **LCP ligero**: lo primero que se pinta es el póster SVG (sin `style`, ids `ro3-`). El canvas se funde encima un cuadro después de dibujar (`is-3d`). Nada se oculta esperando JS; con `@media (scripting: none)` queda el póster.
- **Chunk perezoso**: `src/scripts/rivera-ochoa-3d.ts` (va en el script del layout) decide y, después de `load` + `requestIdleCallback`, importa `src/scene/rivera-ochoa-chart.ts`, que importa de `three/src/Three.js`.
- **Respaldo fijo** (no se pide el chunk): `prefers-reduced-motion`, sin WebGL2, Save-Data o `deviceMemory ≤ 2`. No se mira `hardwareConcurrency` ni `deviceMemory` 4. En `(max-width: 48rem)`: DPR ≤ 1.5 y sin antialias.
- **Look**: `MeshStandardMaterial` mate (rugosidad 0.88), cielo/suelo suave + luz principal arriba a la izquierda (la misma dirección que sombrea el póster), tone mapping AgX, sombras de contacto horneadas (bajo el zócalo y bajo cada barra) y un oscurecido suave al pie de cada barra por color de vértice (oclusión falsa). Sin sombras en tiempo real, sin postproceso y sin el entorno PMREM del look de estudio: en materiales mate casi no se nota y así el chunk queda más chico.
- **Arranque del hero diferido**: el chunk se pide después de `load` + `requestIdleCallback`, pero el contexto WebGL del hero se crea con el primer gesto (scroll, rueda, toque o tecla) o a los 4 s (`alPrimerGesto`). Motivo: Lighthouse móvil salía bimodal (100 o 73–78, TBT 1–1.9 s en una tarea «Unattributable» de GPU) cuando el contexto, la compilación y el fundido del canvas caían en la ventana de carga; el trabajo de GPU sin GPU real (SwiftShader) congela al hilo principal. Animar con CSS la opacidad sobre la capa WebGL era lo que más lo disparaba. El zócalo además comparte caja y tipo de material con las barras (un solo programa MeshStandard).
- **Rendimiento**: sin bucle; el hero dibuja solo si cambia el avance (scroll pasivo + rAF, IntersectionObserver, pausa con la pestaña oculta) y la calculadora solo durante la transición. `compileAsync` antes del primer cuadro.
- **Limpieza**: en `pagehide` (sin bfcache), al cambiar a movimiento reducido o al perder el contexto WebGL se liberan geometrías, materiales, texturas y renderer, se quita el canvas y vuelve el póster (o las barras 2D).
- **Hero**: en escritorio ancho (≥ 68.75 rem) la maqueta ocupa la mitad derecha y el texto termina antes; en tableta y móvil va debajo del texto (antes el texto tapaba la ilustración).

## Tamaños (build del 2026-12-12)
- Chunk de la escena `rivera-ochoa-chart.*.js`: 1.85 KB gzip; trae `WebGLRenderer.*.js` (three.js compartido con Tierra Alta y Ultraviola, 133.2 KB gzip) y `studio-look.*.js` (1.4 KB gzip). Total que baja la primera vez: **136.4 KB gzip** (≤ 140 KB).
- Script principal de la demo (`RiveraOchoa.astro_astro_type_script_index_0_lang.*.js`): 5.7 KB gzip.

## Lighthouse móvil (2026-12-12, build propio en `astro preview`)
Inicio de la demo, 5 corridas seguidas tras el arranque diferido: 100, 100, 100, 100, 100 (TBT 0 ms, LCP 0.76 s). Antes: 1 de cada 2–3 corridas en 72–78. Ojo: en la misma máquina la página de control (Clínica Alba, sin 3D) también tuvo corridas sueltas de 73 por el mismo tipo de bloqueo mientras había otras pruebas en paralelo; parte del ruido es del entorno.

## Archivos
- `src/lib/rivera-ochoa-chart.ts` (nuevo), `src/lib/rivera-ochoa-chart.test.ts` (nuevo, 15 pruebas)
- `src/scene/rivera-ochoa-chart.ts` (nuevo), `src/scripts/rivera-ochoa-3d.ts` (nuevo)
- `src/scripts/rivera-ochoa.ts` (la gráfica avisa con el evento `ro:bars` y guarda `data-ratios`), `src/layouts/RiveraOchoa.astro`
- `src/lib/rivera-ochoa-art.ts` (sale `heroSvg`, el pórtico), `src/lib/rivera-ochoa.test.ts`, `src/pages/es/muestras/rivera-ochoa/index.astro`, `src/styles/rivera-ochoa.css`
- `e2e/rivera-ochoa.spec.ts`

## Cómo probarla
- `npx vitest run`, `npx astro check`, `npx astro build`.
- `npx playwright test e2e/rivera-ochoa.spec.ts`: canvas `is-3d` con movimiento, `data-progress` cambia con el scroll, calculadora en 3D con `data-ratios`, deviceMemory 4 + 4 núcleos monta 3D, deviceMemory 2 y reduced-motion quedan fijos sin pedir el chunk, sin JS solo póster.
- A mano: bajar despacio por la portada (las barras suben una por una); en `/calculadora` calcular un IVA y cambiar las compras.

## Decisiones y pendientes
- **No verificado a simple vista**: no se corrió navegador (lo corre Jalil). El póster SVG sí se revisó renderizado a PNG; la escena 3D usa la misma cámara y acomodo, pero el tono final con AgX (papel que no se vea gris, barras navy de la calculadora con suficiente contraste) y la alineación de las barras 3D con las etiquetas en móvil hay que revisarlos con una captura.
- Con `p = 0` las barras arrancan al 35 % de su altura (`HERO.pie`) para que desde el primer cuadro se lea como gráfica; el póster muestra el estado final. Encuadre ajustado tras revisar en Chromium (2026-12-12): campo de 26°, radio 8.8 y punto de mira que sube de 0.12 a 0.78 con el scroll, así la maqueta ocupa ~85–90 % del ancho del encuadre del póster y queda centrada en vertical durante todo el recorrido.
- Las cifras de la maqueta del hero son decorativas e inventadas (no hay texto que las lea).
