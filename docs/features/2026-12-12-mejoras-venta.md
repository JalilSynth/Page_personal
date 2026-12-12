---
feature: mejoras-venta
fecha: 2026-12-12
estado: experimental
reutilizada: no
---
## Qué
Cuatro ajustes de la auditoría de reclutador y SEO (plan `docs/plans/2026-12-12-mejoras-venta.md`): disponibilidad y perfiles dentro de la placa del hero con los botones en la primera pantalla en móvil, meta description propia en las páginas fijas, sitemap sin páginas `noindex` y grupos del stack de Sobre mí traducidos.

## Por qué
En móvil los botones quedaban abajo del pliegue y la línea «Busco roles…» a más de 2 000 px; cuatro páginas repetían la descripción del inicio; el sitemap listaba páginas que piden no indexarse; Sobre mí tenía etiquetas en inglés en los 5 idiomas.

## Archivos
- `src/views/Home.astro` (placa del hero, orden en móvil, sin la franja `.open`)
- `src/lib/meta.ts`, `src/lib/meta.test.ts` (nuevos); `src/views/{About,Projects,Now,Contact}.astro`
- `src/lib/sitemap-filter.ts`, `src/lib/sitemap-filter.test.ts` (nuevos); `astro.config.mjs`
- `src/i18n/ui.ts`, `src/i18n/locales/{pt,fr,de}.ts` (`about.stack.*`)
- `e2e/home-venta.spec.ts` (nuevo), `e2e/seo.spec.ts`

## Cómo probarla
`npx vitest run`, `npx astro build` y `npx playwright test e2e/home-venta.spec.ts e2e/seo.spec.ts e2e/hero.spec.ts e2e/a11y.spec.ts`.
