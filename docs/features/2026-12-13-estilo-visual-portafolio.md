---
feature: estilo-visual-portafolio
fecha: 2026-12-13
estado: experimental
reutilizada: no
---
## Qué
Evidencia en la primera pantalla del hero, botón para pausar la escena 3D, desplegable «¿Qué es real aquí?»,
DPR 1 en equipos modestos, lecturas en vivo sin «—» en el HTML y una explicación
interactiva de Lever en Proyectos. Plan: `docs/plans/2026-12-13-estilo-visual-portafolio.md`.

## Por qué
La investigación de portafolios (ML: Lilian Weng, Jay Alammar; física interactiva: Bartosz Ciechanowski; 3D:
Bruno Simon, simone-dev, Árstraumur) y lo que piden reclutadores: titular específico y evidencia arriba, carga
rápida, WCAG 2.2.2 (pausar movimiento automático de más de 5 s) y `prefers-reduced-motion`. El sistema solar se
queda como sello, pero sin tapar el contenido, y se explica qué tiene de física real.

## Archivos
- `src/views/Home.astro`: franja `.ev-mini` (2×2 a la derecha de la placa en ≥ 1100 px; con reduced-motion baja
  después del HUD para dejar libre la vista congelada), botón `[data-hero-pause]`, `details.real`, lecturas en vivo en
  `<template data-live-hud>`.
- `src/scripts/hero-boot.ts`: pausa con `localStorage` (`mrjalil:hero-paused`), `lowTier()`,
  inserta las lecturas en vivo al arrancar la escena; en móvil el texto se desvanece más tarde (0.55–0.95).
- `src/scene/hero.ts`: `setPaused()` (dibuja el cuadro y se detiene) y `low` (DPR 1).
- `src/lib/lever-explainer.ts` (+ prueba): mundo sintético lineal, 20,000 clientes, efecto real 0.5; las 8
  combinaciones de controles se calculan en el build.
- `src/components/LeverExplainer.astro`, `src/i18n/lever.ts`: DAG, casillas, recta numérica; cifras de LeverBench
  del README (0.099 contra 0.862).
- Textos nuevos `hero.pause`, `hero.play`, `hero.real.*` en los 5 idiomas.

## Cómo probarla
`npx vitest run src/lib/lever-explainer.test.ts` y `npx playwright test e2e/estilo-visual.spec.ts e2e/hero.spec.ts`.

## Controles de la escena (2026-12-13, segunda entrega)
Plan `docs/plans/2026-12-13-controles-escena.md`. Velocidad del reloj por pasos (`src/lib/time-scale.ts`, con prueba) y
enfoque de cada planeta (`setSpeed`, `setFocus` en `src/scene/hero.ts`; menú `[data-hero-ctl]` en `Home.astro`; cableado en
`hero-boot.ts`). E2E en `e2e/estilo-visual.spec.ts`.

## Órbita y escena sin trayectorias (2026-12-14)
Plan `docs/plans/2026-12-14-orbita-y-sin-trayectorias.md`. `orbitBy()` en `src/scene/hero.ts` (arrastre con pointer
capture y botones `[data-orbit]`), panel de controles a la izquierda en escritorio, y sin líneas de órbita en la escena,
el póster (`hero-poster.ts`) ni `HeroPoster.astro`. E2E en `e2e/estilo-visual.spec.ts`.

## Sol libre, enfoque al Sol y «Ver escena» (2026-12-15)
Plan `docs/plans/2026-12-15-sol-libre-y-ver-escena.md`. `FocusId = PlanetId | 'sun'` en `src/scene/hero.ts` (pose del Sol
en `focusPose`, halo completo mientras está enfocado). `Home.astro`: tarjetas `.ev-mini` compactas, fila `.hero__base`
(HUD + «¿Qué es real aquí?»), `.ctl__top` con `[data-ctl-hide]`, botones `[data-scene-view]` / `[data-scene-back]` y clase
`is-scene` (lógica en `src/scripts/hero-boot.ts`). Pruebas en `e2e/estilo-visual.spec.ts`.

