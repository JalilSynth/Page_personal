---
feature: hero-poster-calculado
fecha: 2026-12-12
estado: obsoleta   # 2026-12-15: reemplazado por la foto fija (2026-12-15-hero-foto-og-v2.md)
reutilizada: no
---
## Qué
El póster del hero ya no es una imagen fija: se calcula en el navegador con la misma cámara, la misma
fecha y las mismas semillas que la escena 3D, y se dibuja en 2D (canvas, sin three.js). Así coincide
con el primer cuadro de la escena: Sol, órbitas, planetas, cinturón, rocas y cielo. En móvil
(`pointer: coarse` o ancho ≤ 767 px) la escena WebGL ya no arranca sola al cargar. Espera al primer
gesto (toque, tecla, rueda o scroll) o a ~4 s más un momento ocioso, lo que pase primero, y luego
entra con un fundido. En escritorio arranca igual que antes.

Lista para producción tras la segunda vuelta: un solo decode del cielo, el SVG de respaldo si el cálculo falla, y pruebas e2e estables con repeticiones.

## Por qué
En PageSpeed móvil `/es/` sacaba 67 (TBT de 24.5 s) por el arranque de la escena 3D, y las páginas
internas sacaban 100. Retrasar la escena sin más deja un salto visible. Con un póster idéntico al
primer cuadro, el cambio casi no se nota.

## Cómo funciona
- `src/lib/hero-view.ts` contiene la matemática pura que antes vivía dentro de `src/scene/hero.ts`:
  - constantes de cámara;
  - el encuadre de Júpiter (`frameCamLon`);
  - el ajuste del halo (`haloFit`);
  - las semillas de manchas, cinturón, rocas y cráteres (`sceneSeeds`), en el mismo orden de `rng`;
  - una proyección que replica `PerspectiveCamera.project` con `setViewOffset`.

  La escena 3D importa ese mismo módulo, así que los dos lados no pueden separarse.
- `src/scripts/hero-poster.ts` dibuja en tres capas:
  - **sky**: el cielo y la corona. Usa el mismo equirectangular `still-eq-{2048|4096}.webp` de la
    vista fija, con la exposición del shader.
  - **static**: órbitas, Sol y planetas. Lleva el sombreado toon de 3 tonos, las mallas y el anillo.
  - **moving**: el cinturón y las rocas del frente, con las mallas de las rocas rasterizadas.

  El trabajo va en trozos de ≤ 6 ms (`scheduler.yield` o `setTimeout`) para no crear tareas largas,
  y la imagen del cielo se decodifica fuera del hilo principal (`createImageBitmap`). Todos los
  lienzos son de CPU (`willReadFrequently`).
- `src/scripts/hero-boot.ts` dibuja primero el póster y después:
  - en móvil, espera el gesto o el tiempo;
  - en escritorio, sigue la ruta de siempre.

  Cuando la escena queda viva (`is-live`):
  - la capa moving se funde en 600 ms;
  - la capa static se quita al terminar el fundido;
  - la capa sky se queda hasta que el cielo 3D está listo (`is-sky`).
- El SVG de antes queda en `<noscript data-poster-fallback>`, así que con JS ya no baja `poster-1920.webp`.
- Si el cálculo falla (`posterFailed`), el SVG se saca del `<noscript>` y se inserta. Solo en ese caso
  baja su imagen. La escena 3D sigue como siempre.
- El equirectangular del cielo se decodifica una sola vez por página (`src/lib/still-sky.ts`). Lo
  comparten el póster y la vista fija de la escena (`skymap.ts`).
- En la vista fija (movimiento reducido) no hay fundido. Sol, planetas y rocas del póster se quitan
  en el primer cuadro de la escena, porque la cámara es otra (los 8 planetas). El cielo del póster
  se quita cuando la escena tiene el suyo.
- Movimiento reducido, sin WebGL2 y poca memoria: el póster calculado se ve igual y la escena hace
  lo de antes (vista fija o nada).

## Qué tan igual se ve
Hay capturas lado a lado (póster | 3D) en `referencias/capturas/mejoras-venta/hero-b-*.png`, a
390×844 y 1280×800, tomadas con Chromium con GPU. Diferencia media por píxel en la franja del hero:

| Tamaño | Diferencia media (de 255) | Píxeles con diferencia > 32 |
| --- | --- | --- |
| Móvil | 4.4 | 4.5 % |
| Escritorio | 2.2 | 2.2 % |

Coinciden posiciones, tamaños, órbitas, planetas, cinturón, rocas, cielo y manchas solares.

Diferencias que sí se notan:
- **La granulación del Sol.** En el shader depende del reloj; el póster usa ruido propio y es algo
  más suave.
- **Las llamaradas y prominencias animadas** no están en el póster.
- **Las texturas KTX2 de planetas y rocas** llegan después en el 3D, igual que antes.

## Números (Lighthouse móvil local, simulado)
- **`/es/` antes** (main), 15 corridas:
  - perf 71–100, mediana 75–78;
  - LCP 1286–1439 ms;
  - TBT mediana 1052–1862 ms.
- **`/es/` después**, 15 corridas:
  - perf 75–100, mediana 100 en la segunda tanda de 10 (76 en la primera de 5);
  - LCP 907–914 ms;
  - TBT 15–114 ms en las corridas limpias.
- **`/es/about/`**, 3 corridas antes y 3 después: perf 100, LCP 755–759 ms, TBT 0.

Sobre el TBT de `/es/`:
- Tanto antes como después, algunas corridas traen una sola tarea «Unattributable» de 1.2–1.9 s. Es
  el hilo principal esperando al proceso de GPU (ver
  `docs/features/2026-12-12-rendimiento-movil.md`). Salió en 6 de 15 corridas después y en 10 de 15
  antes.
- Sin esa espera, el bloqueo restante pasa de ~350–970 ms antes a ~70–85 ms después.
- Antes también aparecía siempre una tarea de ~850 ms del propio Lighthouse, que ya no sale.

PSI en línea daba 67; no se midió aquí (sin red).

## Riesgos
- **JS inicial:** el script de Home pasa de ~3.1 KB gz (Home + póster SVG) a ~16 KB gz.
- **Bytes extra:** el póster baja el equirectangular del cielo (63 KB en móvil, 245 KB en
  escritorio). En vista fija es el mismo archivo que usa la escena.
- **Primer gesto en móvil:** la escena monta durante el primer scroll o toque. Hay tareas de
  ~50–80 ms ahí; puede notarse un tirón.
- **Escritorio** también usa el póster calculado y el fundido por capas. El arranque de la escena
  no cambia.
- **Redibujo:** si cambia la placa o la fuente, el póster se redibuja (ResizeObserver).

## Archivos
- `src/lib/hero-view.ts` (nuevo) y `src/lib/hero-view.test.ts` (nuevo).
- `src/lib/still-sky.ts` (nuevo) y `src/scene/skymap.ts` (usa el bitmap compartido).
- `src/scripts/hero-poster.ts` (nuevo).
- `src/scene/hero.ts`: usa `hero-view`; no cambia resultados.
- `src/scripts/hero-boot.ts`.
- `src/components/HeroPoster.astro`.
- `src/views/Home.astro` (CSS del fundido).
- `e2e/hero.spec.ts` y `e2e/sky.spec.ts`.

## Cómo probarla
- `npx vitest run src/lib/hero-view.test.ts`: la proyección, el encuadre, el halo y las semillas son
  iguales a los de three.js y a los del código anterior.
- `E2E_PORT=4346 npx playwright test e2e/hero.spec.ts e2e/sky.spec.ts --trace off`:
  - el Sol del póster cae en el mismo punto que el de la escena (±0.5 px);
  - en móvil la escena espera al gesto;
  - si el póster no puede dibujar, vuelve el SVG;
  - con movimiento reducido, el cielo se pide una sola vez.
- Abrir `/es/` en un teléfono o con emulación móvil. Se ve el póster, y al tocar o hacer scroll
  entra la escena sin salto.
