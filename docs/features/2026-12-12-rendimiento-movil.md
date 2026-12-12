---
feature: rendimiento-movil
fecha: 2026-12-12
estado: experimental
reutilizada: no
---
## Qué
Menos trabajo en el hilo principal durante la carga de las páginas internas (Sobre mí, Proyectos,
Servicios, fichas de servicio, Contacto). Se ven igual. El inicio (`/`, `/es`) no cambia: ni el
arranque del hero ni su póster.

## Por qué
Lighthouse móvil daba 67–71 en las páginas internas por un TBT de 3 a 15 s, con LCP de unos 1 s y
CLS 0. La traza muestra que no es JS. Es una sola tarea «Unattributable» con el hilo principal
esperando (`tdur` casi 0). Mientras, el hilo del compositor espera al proceso de GPU (`CrGpuMain`
`GPUTask` de 270–850 ms). Lighthouse simulado multiplica esa espera ×4, así que una de 0.5 s
cuenta como 2 s de TBT.

Lo que se encontró en las trazas:

1. **`/services/` (5 idiomas): animación infinita que no va en el compositor.** El flujo de
   `AnatomyForecast` anima `stroke-dashoffset` en 3 trazos SVG. Eso pide estilo, pintura y raster
   en el hilo principal en cada cuadro, unos 60 por segundo, aunque la figura esté abajo del pliegue
   (en móvil empieza en y = 898 con una ventana de 823). Con CPU 4x salían 183 cuadros del hilo
   principal en 3 s; ahora salen 19.
2. **El fondo de secciones (`[data-backdrop]`) se armaba en una sola tarea.** Ahí se creaban y
   dibujaban 5 lienzos (≈30 ms con CPU 4x) y luego venían 3 commits de ≈20 ms para subirlos.
   Ahora va un lienzo por tarea ociosa: la tarea más larga baja a ≈17 ms y los commits a ≈9 ms.
   La «tarea más larga» de Lighthouse en Sobre mí baja de 115–135 ms a 0–54 ms.

No hay vidrio con `backdrop-filter` ni póster SVG grande en las páginas internas. Solo están en el
inicio, así que aquí no se tocaron.

## Archivos
- `src/components/AnatomyForecast.astro`: un IntersectionObserver pausa el flujo
  (`animation-play-state`) mientras la figura no se ve. A la vista es la misma animación. Sin JS
  corre siempre, y con reduced-motion sigue quieta.
- `src/scene/backdrop.ts`: `build()` arma un lienzo por `requestIdleCallback`
  (`timeout` de 400 ms). La primera vez cada capa entra al DOM según se arma; el fondo sigue en
  `opacity 0` hasta `is-on`, que llega cuando están las 3 capas. Al reconstruir por resize se arma
  aparte y se cambia de golpe, sin huecos.
- `src/components/Backdrop.astro`: sin cambios. El arranque sigue igual: tras `load` y un momento
  ocioso.

## Medido y descartado: retrasar el fondo
Probé arrancar el fondo con el primer gesto o a los 3.5 s (variante D). **Empeora en este
laboratorio.** Cuando la página queda quieta justo después de pintar, aparece la misma espera larga
de GPU que dispara el TBT. En A/B intercalado, 5 corridas por página y variante:

| Variante | Corridas con TBT > 300 ms |
|---|---|
| Original | 0/25 |
| Final (C: armado por partes + flujo pausado) | 0/25 |
| D (C + fondo diferido) | 4/25 (Contacto 3/5 a 71, Servicios 1/5 a 74) |

En una tanda anterior (solo el fondo diferido contra el original) fue 5/25 contra 0/25. Por eso no
se publica.

## Cómo probarla
- `npx vitest run`, `npx astro check`, `npx astro build`.
- e2e: `e2e/backdrop.spec.ts` (sin cambios; `is-on` llega con las 3 capas) y la figura de
  `e2e/demos.spec.ts` (el nombre de la animación sigue siendo `flow`).
- Manual: en `/es/services/` a 412 px, `getComputedStyle(document.querySelector('.flow')).animationPlayState`
  da `paused` arriba y `running` con la figura a la vista.

## Pendiente / dudas
- En esta máquina (GPU Intel con ANGLE) el original ya daba 100 en las 5 páginas. No reproduje el
  67–71 con el original, solo con la variante diferida. La causa exacta de la espera de GPU
  (¿trabajo ocioso del proceso de GPU, compilación de shaders con perfil nuevo?) no está confirmada.
- Contacto carga Turnstile (tercero, visible). Diferirlo cambiaría cuándo aparece el widget: queda
  como opción, no se hizo.

## Revertido el mismo día: el fondo por partes
En el runner de CI (4 núcleos, sin GPU) armar el fondo por `requestIdleCallback` hizo que en `/` no llegara a `is-on` dentro de los 15 s de `e2e/backdrop.spec.ts`: el hero 3D del inicio deja muy pocos huecos ociosos. La ganancia era chica (tarea de ~30 → ~17 ms), así que `src/scene/backdrop.ts` vuelve a la versión anterior y solo se queda la pausa de la figura de Servicios.
