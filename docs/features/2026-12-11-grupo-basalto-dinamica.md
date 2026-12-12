---
feature: grupo-basalto-dinamica
fecha: 2026-12-11
estado: experimental
reutilizada: no   # parte de muestras-grupo-basalto (2026-12-03)
---
## Qué
> **2026-12-12:** la obra 2D (SVG con `stroke-dashoffset`) se reemplazó por una escena 3D; el SVG quedó como póster. Ver `2026-12-12-grupo-basalto-3d.md`. Contadores y FLIP no cambiaron.

Movimiento en «Grupo Basalto» (`/es/muestras/grupo-basalto`), solo con `transform`, `opacity` y `stroke-dashoffset`:
- **El edificio se levanta mientras bajas** (sección `#obra`, debajo de la portada): alzado SVG por código (carbón, piedra, amarillo seguridad y rojo). Con el scroll pasa de terreno a estructura (columnas y losas dibujadas con `stroke-dashoffset`) y a fachada y vidrio (aparecen con `opacity`); la grúa se mece unos grados con `transform`. El estado por defecto es el edificio terminado.
- **Contadores** (m², años, proyectos): cuentan una sola vez al entrar en vista. El valor final está en el HTML (`.num`, `aria-hidden`) y en un `sr-only`; sin `aria-live`.
- **Portafolio con FLIP**: al filtrar u ordenar, las tarjetas miden, aplican la transformación inversa y animan hasta la identidad (WAAPI). Se añadió el selector «Ordenar» (predeterminado, más recientes, mayor superficie) para que haya reordenamiento real; el filtro por tipo, estado y año no cambió.
- Limpieza de estilo: se quitaron los `<p class="eyebrow">` sobre los títulos; la marca «Ejemplo» de opiniones pasó dentro del `<h2>` (`<span class="ejemplo">`). La ficha de proyecto muestra tipo, estado y año como chips bajo el título. `p { text-wrap: pretty }` dentro de `.gb`.

## Por qué
La muestra necesitaba mostrar interacción cuidada sin recurrir a imágenes, video ni herramientas de pago, y sin sacrificar rendimiento, accesibilidad ni el estado final sin JS.

## Cómo
- Lógica pura y probada en `src/lib/grupo-basalto-motion.ts` (avance por scroll, etapas, contador, delta FLIP, orden).
- `src/scripts/grupo-basalto-motion.ts` es un chunk perezoso: el script principal lo importa dinámicamente tras `load` + `requestIdleCallback` y solo sin `prefers-reduced-motion`; marca `body[data-motion]` (`ready` / `off`).
- Obra: `scroll`/`resize` pasivos solo mientras la sección es visible (IntersectionObserver con margen de 200 px), un `requestAnimationFrame` por cambio, pausa con la pestaña oculta. Escribe variables `--b-*` (0..1) en `.build__fig`; el CSS las lee con `var(--b-*, 1)`, así que sin ellas se ve terminado. El avance queda en `data-build-progress` y la etapa en `data-stage`.
- Contadores: un IntersectionObserver que se desconecta al disparar; pasos de tiempo acotados (50 ms) para que una pestaña oculta pause la cuenta.
- FLIP: `flipMeasure` / `flipPlay`; el resultado (tarjetas desplazadas) queda en `[data-list][data-flip]`. Si el chunk aún no cargó, filtra y ordena sin animar.
- Estado final garantizado con `@media (prefers-reduced-motion: reduce), (scripting: none)`; nada se oculta esperando JS ni hay clase de «reveal» añadida por JS.
- El script principal ya no se inlinó: por el import dinámico Astro lo emite como módulo externo (`/_astro/GrupoBasalto.astro_astro_type_script_index_0_lang.*.js`, 2,054 B gz) y el chunk nuevo pesa 1,470 B gz (3,027 B). La CSP `script-src 'self'` lo permite.

## Archivos
- `src/lib/grupo-basalto-motion.ts` (+ casos en `src/lib/grupo-basalto.test.ts`), `src/lib/grupo-basalto-art.ts` (`buildSvg`)
- `src/scripts/grupo-basalto-motion.ts`, `src/scripts/grupo-basalto.ts`, `src/styles/grupo-basalto.css`
- `src/pages/es/muestras/grupo-basalto/index.astro`, `proyectos/index.astro`, `proyectos/[slug].astro`, `cotizacion.astro`, `src/components/grupo-basalto/ProjectCard.astro`, `Includes.astro`
- `e2e/grupo-basalto.spec.ts`

## Cómo probarla
- `npx vitest run` (299 pruebas, 29 archivos) · `npx astro check` · `npx astro build`.
- `npx playwright test e2e/grupo-basalto.spec.ts` y `e2e/samples.spec.ts` (aún sin correr: las ejecuta Jalil). Las pruebas de la obra y del FLIP leen `data-build-progress`, `data-stage` y `data-flip`; el contexto sin JS usa solo comprobaciones de locator y para `<noscript>` solo verifica que exista en el DOM.

## Decisiones y pendientes
- El observador de la obra sigue activo mientras la página vive (el scroll es reversible); se desconecta en `pagehide` o al activarse reduced-motion.
- Revisar en e2e que `samples.spec.ts` siga verde (se quitaron los kickers y cambió la grilla de filtros a 4 columnas + botón).
- Sin capturas ni Lighthouse nuevos: queda pendiente medirlos.
