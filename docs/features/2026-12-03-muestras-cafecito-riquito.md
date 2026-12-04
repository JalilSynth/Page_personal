---
feature: muestras-cafecito-riquito
fecha: 2026-12-03
estado: viable
reutilizada: parcial   # biblioteca vacía; se reutilizaron SampleBar, demo-shell.css, índice/créditos y el patrón de Academia Polar (layout, lógica pura, arte SVG, e2e) y de Tierra Alta (catálogo)
---
## Qué
Sexta demo de «Sitios de muestra»: cafetería de especialidad ficticia «Un cafecito riquito riquito», en `/es/muestras/cafecito-riquito`.
- Inicio: portada con taza ilustrada, propuesta, 4 destacados «Ejemplo», pasos del pedido, horario y ubicación ficticios (Calle Ejemplo 123, Col. Centro), testimonios «Ejemplo», FAQ, recuadro «Qué incluye este sitio», WhatsApp flotante (`wa.me/5210000000000`).
- `/menu`: 23 productos en 4 categorías (café, métodos, sin café, panadería y postres) con filtro (`?cat=`); precios de ejemplo.
- `/pedido`: pedido para recoger simulado (cantidades, nombre, hora de recogida, resumen y total; admite `?add=`); no envía, guarda ni cobra.
- JSON-LD: CafeOrCoffeeShop con `hasMenu` (Menu > MenuSection > MenuItem con Offer en MXN) + FAQPage; `llms.txt` de ejemplo.

## Cómo
- `src/lib/cafecito-riquito.ts` (datos, JSON-LD, llms.txt), `cafecito-riquito-logic.ts` (`mxn`, filtro, total, horas), `cafecito-riquito-art.ts` (SVG por código). Vitest: `cafecito-riquito.test.ts` (12).
- Precios: `mxn(n)` devuelve `$45 MXN`; los demás sitios ya usan el mismo formato (`$N MXN`), sin cambios.
- Tipografía: Gloock (400; títulos sin cursiva, el énfasis va en color) y Karla (400 y 700). Antes Fraunces, cambiada el 2026-12-04 porque el detector de impeccable la marca como sobreusada, OFL, `@fontsource` (dependencias gratuitas nuevas), `font-display: optional`, preload de 2 archivos. Registradas en créditos junto con las ilustraciones; la fila de íconos incluye al café.
- Arreglo móvil (Jalil lo pidió para todos los sitios), en `src/styles/cafecito-riquito.css`:
  - Menú de cabecera en una línea: bajo 48rem la cabecera es columna (marca arriba, menú debajo); `.cr-nav ul` con `flex-wrap: nowrap`, enlaces `white-space: nowrap`, y `font-size` y `padding-inline` con `clamp()` (0.8rem y 0.4rem a 320 px). Solo 4 enlaces. La marca usa `clamp(1.05rem, 5vw, 1.5rem)`.
  - WhatsApp: bajo 40rem pasa de píldora a círculo de 3.5rem sin texto visible (`.wa__t` oculto, sigue en el nombre accesible) con la etiqueta «Ejemplo» pegada al borde. El pie reserva `padding-bottom: calc(5.5rem + env(safe-area-inset-bottom))` y `html` tiene `scroll-padding-bottom: 6rem` para que ningún texto ni foco quede bajo el botón.
- `scripts/capture-samples.mjs`: incluye la demo y espera 1.2 s antes de la captura (la animación de entrada salía a medias).

## Archivos
`src/lib/cafecito-riquito*.ts` (+ test), `src/layouts/CafecitoRiquito.astro`, `src/components/cafecito-riquito/`, `src/pages/es/muestras/cafecito-riquito/`, `src/scripts/cafecito-riquito.ts`, `src/styles/cafecito-riquito.css`, `src/assets/samples/cafecito-riquito.png`, `src/lib/samples.ts`, `e2e/samples.spec.ts`, `scripts/capture-samples.mjs`.

## Resultados
build 0 errores (88 páginas); vitest 12 nuevos; e2e completo 369 pasan (26 de la demo con axe, reduced-motion, móvil 390 y 320 px y moneda); Lighthouse móvil 100/100/100/100 en inicio, menú y pedido, CLS 0; chunk `hero.C2uc5qwy.js` sin cambios. Medido con servidor estático propio en :4411.

## Decisiones y pendientes
- Créditos: Gloock según su LICENSE («The Gloock Project Authors»); Karla verificada con su repositorio.
- Teléfono, dirección y C.P. 00000 ficticios; el menú no declara ingredientes ni alérgenos.
