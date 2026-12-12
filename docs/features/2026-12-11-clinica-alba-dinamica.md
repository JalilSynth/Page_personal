---
feature: clinica-alba-dinamica
fecha: 2026-12-11
estado: experimental
reutilizada: no
---
## Qué
Movimiento calmado para «Clínica Alba» (en salud, menos es más; sin video):
- **Recorrido por los espacios** (`#espacios` en la portada): recepción, consultorio y sala de espera, con ilustraciones por código y pie de texto. ~~Acercamiento lento ligado al scroll~~: desde 2026-12-12 lo reemplaza el recorrido 3D por la maqueta (`2026-12-12-clinica-alba-3d.md`) y las ilustraciones quedan fijas.
- **Banda de disponibilidad** en la agenda simulada: cada día del médico elegido lleva una banda que se llena con `transform: scaleX` (libres / total) al entrar en vista, una sola vez. El dato también va en texto para lectores de pantalla.
- **Íconos de especialidad** que se dibujan con `stroke-dashoffset` al entrar en vista, una sola vez (el de medicina general pasó de relleno a contorno, como los demás).

## Por qué
Dar vida al sitio sin ruido: solo `transform`, `opacity` y `stroke-dashoffset` (nada de layout), sin efectos vistosos y con la paleta y la tipografía de siempre.

## Cómo
- Estado por defecto en CSS = estado final. Sin JS (`@media (scripting: none)`) o con `prefers-reduced-motion`, todo se ve completo y quieto. No hay clase de JS que revele contenido: las animaciones usan la Web Animations API con `fill: none`, así que si algo falla el elemento queda visible.
- `src/scripts/clinica-alba-motion.ts` es un chunk aparte que `clinica-alba.ts` pide con `import()` solo después de `load` (y con `requestIdleCallback`). IntersectionObserver con una sola vez por elemento y `disconnect()` al terminar; oyentes de scroll/resize pasivos y rAF; con la pestaña oculta se pausan las animaciones y se cancela el rAF.
- Lógica pura en `src/lib/clinica-alba-slots.ts`: `daySlotCount` y `availabilityRatio` (con pruebas).
- Fotos futuras: `spaces` en `src/lib/clinica-alba.ts` acepta `photo` y `photoAlt`; si existen, la página usa un `<img>` en lugar de la ilustración (sin personas identificables). El script anima el primer hijo de `[data-ken]`, sea SVG o `<img>`.
- Sin morados ni cianes, sin brillos pulsantes ni vidrio esmerilado; ilustraciones sin personas.

## Archivos
`src/scripts/clinica-alba-motion.ts` (nuevo), `src/scripts/clinica-alba.ts`, `src/lib/clinica-alba-slots.ts`, `src/lib/clinica-alba.ts`, `src/lib/clinica-alba-art.ts`, `src/lib/clinica-alba.test.ts`, `src/styles/clinica-alba.css`, `src/pages/es/muestras/clinica-alba/index.astro`, `src/pages/es/muestras/clinica-alba/agenda.astro`, `e2e/clinica-alba.spec.ts` (nuevo).

## Cómo probarla
- `npx vitest run` (279 pruebas) y `npx astro check` / `npx astro build`.
- `npx playwright test e2e/clinica-alba.spec.ts` (bandas, trazo de íconos, recorrido, movimiento reducido, sin JS, axe).
- A mano: abrir la portada y bajar despacio; en `/agenda` elegir especialidad y médico y ver las bandas llenarse una vez.

## Resultados
Chunk nuevo `clinica-alba-motion`: 2.4 KB (1.2 KB gz). El script de la agenda pasó de ~1.4 KB gz a 1.6 KB gz y ahora es un archivo (antes se inlinaba). El chunk del hero no cambia.

## Decisiones y pendientes
- Las pruebas e2e quedan escritas pero sin correr en esta tanda.
- Cuando haya fotos propias, llenar `photo` y `photoAlt` en `spaces` y quitar la nota «Ilustraciones de ejemplo» de la sección.

## Pulido de diseño (2026-12-11)
Sin etiquetas sobre los títulos (el detector las marca como genéricas): la insignia «Ejemplo» pasa al título. `text-wrap: pretty` en párrafos. Detector 0 en 1280 y 390; Lighthouse móvil 100/100/100/100, LCP 0.8 s, CLS 0.
