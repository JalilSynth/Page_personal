---
feature: skills-anti-slop
fecha: 2026-11-30
estado: experimental
reutilizada: no
---
## Qué
Fase S0 del plan de servicios (`docs/plans/2026-11-29-servicios.md`): skills de diseño instalados en el
proyecto, detector de «AI slop» de impeccable en el CI y primer informe `/impeccable audit` del sitio.

## Por qué
Flujo anti-slop del plan: frontend-design (dirección) → taste-skill (layout) → Emil (motion) →
impeccable `audit`/`critique` + `detect` antes de publicar.

## Archivos
- `.claude/skills/frontend-design/` · anthropics/skills `e4bb5d9`, Apache-2.0 (`LICENSE.txt`).
- `.claude/skills/impeccable/` · pbakaus/impeccable `89dd7ea` (v4.12.0), Apache-2.0 (`LICENSE`, `NOTICE.md`).
  Sin `npx impeccable install`: no se instaló su hook de diseño.
- `.claude/skills/taste-skill/` · Leonxlnx/taste-skill `952435f`, MIT. Su carpeta `assets/` (37 MB) queda
  fuera de git (`.gitignore`); se repone desde `HERRAMIENTAS_gratuitas\_clones\_archivos\Leonxlnx_taste-skill.tar.gz`.
- `.claude/skills/emil-*/` · emilkowalski/skills `cdc447a`, MIT. Los 12 de la ficha (animate, choreograph,
  improve-animations, review-animations, animation-performance, find-animation-opportunities,
  remove-animations, pick-ui-library, emil-design-eng, learn-taste, break-ui, prototype); sin los de
  Expo/Swift/móvil nativo.
- `.github/workflows/ci.yml` · paso `npx --yes impeccable@4.12.0 detect --github src/` (versión fijada a la verificada).
- `docs/audits/2026-11-30-impeccable-audit.md` · informe del audit.

Todo se copió de las copias verificadas en `Documents\HERRAMIENTAS_gratuitas\_clones\_archivos`, no de internet.

## Cómo probarla
- En Claude Code, los skills aparecen como `impeccable`, `frontend-design`, `design-taste-frontend`, `animate`, etc.
- El CI corre el detector en cada PR; código de salida 2 = hallazgos (bloquea).
