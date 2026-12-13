---
feature: portafolio-nivel-2
fecha: 2026-12-13
estado: experimental
reutilizada: no
---
## Qué
Proyectos nuevos (Footnote, Redline, Brave Connector; repo del pipeline en Jaltus), Proyectos como casos de
estudio con cifra grande y comparación contra baselines, franja «Evidencia» en el inicio, filtro por tipo,
tarjetas con luz de cursor y esquinas HUD, entrada al hacer scroll (solo CSS) y CV en PDF en los 5 idiomas
sin teléfono ni correo.

## Por qué
Lo que pide un reclutador de DS / AI engineer: métricas contra un baseline, evaluación y límites, código
que corre y CV a un clic. Plan: `docs/plans/2026-12-13-portafolio-nivel-2.md`.

## Archivos
- `src/content.config.ts`: `kind` (agents, ml, physics, web, content) y `evidence` (cifra, métrica, barras, fuente).
- `src/content/projects/{footnote,redline,brave-connector}.yaml` (nuevos); `sentinel`, `lever`, `jaltus` y órdenes.
- `src/components/CaseStudy.astro`, `src/components/EvidenceBars.astro` (barras en SVG con atributos: la CSP no deja `style=""`).
- `src/views/Projects.astro` (casos + filtro), `src/views/Home.astro` (Evidencia, CV en el hero), `src/views/About.astro` (CV).
- `src/lib/glow.ts`, `src/styles/global.css` (`.glow`, `.reveal`).
- `public/cv/Jalil_Munoz_Robles_CV_{ES,EN,PT,FR,DE}.pdf` (fuente: `empleo/web/cv_*.html` en los archivos del proyecto).
- i18n: claves `projects.*`, `kind.*`, `home.evidence*`, `about.cv` en los 5 idiomas.

## Reglas
- Cada cifra de `evidence` se copia del README del repo; nada redondeado ni inventado.
- Lever: el 0.099 es del planner heurístico (sin LLM); así lo dice el sitio.

## Cómo probarla
`npm run build`, `npx playwright test e2e/a11y.spec.ts e2e/i18n.spec.ts e2e/seo.spec.ts`, abrir `/es/projects/` y `/es/`.
Con `prefers-reduced-motion` no hay luz ni entrada; sin JS el filtro no aparece y se ven todas las tarjetas.
