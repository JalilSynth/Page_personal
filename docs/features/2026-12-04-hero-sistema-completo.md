---
feature: hero-sistema-completo
fecha: 2026-12-04
estado: viable
reutilizada: no
---
## Qué
El hero muestra los 8 planetas: al bajar, la cámara se aleja del cinturón hasta más allá de Neptuno, ligada al scroll (scrub, sin snap). Al subir, el recorrido se revierte. Al cargar, el hero se ve igual que antes. Plan: `docs/plans/2026-12-04-hero-sistema-completo.md`. Regla de cámara: `docs/design/2026-11-26-direccion-unsc.md` («Alejamiento con el scroll»).

## Por qué
La escena ya calculaba los 8 planetas, pero la cámara estaba en el cinturón (2.7 UA) mirando al Sol: Saturno, Urano y Neptuno quedaban detrás y nunca se veían.

## Cómo funciona
- **Layout**: `.hero` es un grid de dos filas: el hero de siempre y la pista de scroll. La escena (`.hero__stage`) abarca las dos con `position: sticky` bajo el encabezado y el texto sube con el scroll. La pista existe solo con `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`, desde el primer render (CLS 0).
- **Avance**: `hero-boot.ts` calcula `p` en un rAF a partir de un listener pasivo de scroll y escribe `opacity` directo en el texto y en el póster. No usa variables CSS en el hero para no recalcular el estilo del SVG en cada frame. El avance queda en `data-p`.
- **Cámara** (`src/scene/zoom.ts`, chunk perezoso que baja al primer scroll): `D(p) = D0·(D1/D0)^p`. La elevación sube de 14° a 24° (34° en vertical) y la mira pasa del encuadre inicial al Sol. `D1` es la menor distancia con la órbita de Neptuno dentro del 84 % del área visible. `zoom.ts` no importa three: recibe de `hero.ts` las clases que usa.
- **Marco**: en móvil el FOV abarca la franja de 440 px de siempre y el resto del canvas no se dibuja (`setViewOffset` + `setScissor`). Con el scroll, el marco crece hasta el alto visible. En reposo, el canvas mide solo la franja.
- **Rocas**: alfa en su material; se desvanecen en `p` 0.04–0.22. Con alfa 0, `Stepper.advance` no corre y el HUD marca 0 rocas con física. Vuelven al regresar.
- **Cinturón**: el instanciado se deja de actualizar en `p > 0.6`. Desde `p` 0.3 aparece un anillo de polvo estático (`Points`, 900 puntos; 500 en móvil).
- **Etiquetas**: SVG `aria-hidden` sobre el canvas, mono en versalitas, con marcador de tamaño fijo y línea guía si la etiqueta se aparta. Las acomoda `placeLabels` (`src/lib/labels.ts`), con histéresis para que no parpadeen. Aparecen en `p` 0.4–0.65, cuando el texto ya se fue.
- **Luz**: el toon usa la dirección hacia el Sol, sin caída 1/r². Los exteriores tienen la misma exposición y la fase es la geométrica real; no hizo falta exposición extra.
- **Datos**: `sky.ts` (MEAN, AU) y `poster.ts` (RADII) ya cubren los 8 planetas. Saturno, Urano y Neptuno usan elementos medios de Standish (JPL).
- **Sin WebGL**: el póster lleva dos vistas de los 8 planetas calculadas en el build, una apaisada y otra vertical, con etiquetas en el idioma de la página. Aparecen con el mismo scroll.
- **Reduced-motion** (desde 2026-12-04, plan `docs/plans/2026-12-04-hero-fija-actual.md`): sin pista ni sticky. La escena se monta congelada, en un solo cuadro y sin bucle, en la vista de los 8 planetas del día. El Sol queda al centro del área libre de texto (`setViewOffset`) y las etiquetas no salen de ella. El póster SVG queda solo sin WebGL2.
- **Montaje sin bloquear**: el armado cede el hilo entre etapas (`scheduler.yield`). El contexto WebGL2 se crea una sola vez sobre el canvas real, sin canvas de prueba, y se le pasa a three. Los shaders se enlazan con `compileAsync` (`KHR_parallel_shader_compile`).

## Archivos
- `src/scene/zoom.ts` (nuevo), `src/scene/hero.ts`, `src/scripts/hero-boot.ts`
- `src/lib/labels.ts` (nuevo), `src/lib/sky.ts`, `src/lib/poster.ts`
- `src/views/Home.astro`, `src/components/HeroPoster.astro`, `src/styles/tokens.css`
- `src/i18n/ui.ts`, `src/i18n/locales/{pt,fr,de}.ts` (claves `planet.*`)
- `src/lib/sky.test.ts` (nuevo), `e2e/hero.spec.ts`

## Medidas (2026-12-04, build local)
- Chunk 3D inicial: `hero` 141 733 B + `orbits` 1 255 B = 142 988 B gz (139.6 KB de 140). `zoom` 1 838 B y `labels` 688 B bajan al primer scroll.
- Lighthouse móvil del inicio: mediana 0.95 en 9 corridas (rango 0.82–0.97; el 0.82 coincide con una tarea larga del propio script de Lighthouse). En la misma máquina, producción (`main`) da 0.77.
- Costo por frame con la CPU 4× más lenta (412 px, Chrome headless): 1.6 ms de JS en reposo y 4.4 ms de tarea durante el scroll. El GPU de un teléfono real no se puede medir aquí (SwiftShader): falta probar en un teléfono.
- vitest 222, e2e + axe 479 (13 omitidas), build y check en 0. Detector en `src/`: 0. Detector en los 5 inicios: 0 a 1280 px; a 390 px, un aviso «straggler» en la lista «Now», que ya existe en producción.

## Cómo probarla
`npm test` (longitudes de los 8 planetas y acomodo de etiquetas), `npm run build` y `npx playwright test e2e/hero.spec.ts` (ida y vuelta, CLS, 5 idiomas y reduced-motion). A mano: `npm run dev`, abrir `/` y bajar despacio.
