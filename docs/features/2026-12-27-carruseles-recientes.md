---
feature: carruseles-recientes
fecha: 2026-12-27
estado: experimental
reutilizada: no
---
## Qué
Un carrusel «Lo más reciente» en Actividades y otro en Proyectos, con los 6 elementos más nuevos. Se arma solo en cada build.

## Por qué
Lo pidió Jalil: que las dos secciones enseñen lo último que se sumó. El orden de las listas no cambia; el carrusel va aparte.

## Cómo se decide qué es lo más reciente
Por `added` (AAAA-MM-DD), el día en que el elemento se sumó al sitio, en cada YAML de `src/content/projects/` y `src/content/activities/`.
El mismo día va primero el de `order` más alto. Es obligatorio: un archivo sin `added` no compila, así que nada nuevo se queda fuera por olvido.
Los proyectos de Quantum + AI también entran, y su lámina lleva a su sección. Cuántos se muestran: `RECENT_MAX` en `src/lib/recent.ts`.

## Imagen de cada lámina
`image` (con `src` y `alt` por idioma) en el YAML; en Actividades, si no hay, la portada del reel. Mientras falte, la lámina enseña la cifra del proyecto
o su tipo en grande. Las imágenes verticales usan una columna más angosta.

## Movimiento
Avanza cada 7 s. Se detiene con el cursor encima, al enfocar una lámina, fuera de pantalla y con el botón de pausa (que se recuerda). Moverlo a mano lo deja
en pausa. Con `prefers-reduced-motion` no avanza solo. Sin JavaScript es una lista que se desliza. Funciona de derecha a izquierda.

## Archivos
- `src/components/RecentCarousel.astro`, `src/scripts/recent.ts`, `src/lib/recent.ts` (y su prueba)
- `src/views/Activities.astro`, `src/views/Projects.astro`, `src/content.config.ts`
- Textos `recent.*` en `src/i18n/ui.ts` y `src/i18n/locales/`

## Cómo probarla
`npx vitest run src/lib/recent.test.ts` y `npx playwright test e2e/recent.spec.ts`.
