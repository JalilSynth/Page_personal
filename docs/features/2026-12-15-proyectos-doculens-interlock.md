---
feature: proyectos-doculens-interlock
fecha: 2026-12-15
estado: experimental
reutilizada: sí (caso de estudio con `evidence`, de portafolio-nivel-2)
---
## Qué
Proyectos al día con `ops/coordinación-proyectos.md` y los repos públicos de JalilSynth (15 dic):
- **DocuLens** (repo público doculens-cfdi-extractor): caso de estudio con evidencia, orden 16, filtro «ML y datos».
- **Interlock** (planta industrial virtual + PLC + IA, fase 1 de 3): tarjeta «en construcción», orden 17, SIN enlace
  porque el repo es privado (Jalil eligió subirlo así el 15 dic; enlazar cuando lo haga público).
- **Brave Connector**: enfoque actualizado al commit del 14 dic (perfil dedicado que se abre solo, pestañas por chat,
  ritmo por sitio, CAPTCHA/logins al humano, no envía carta prellenada sin revisar).
- **qml-bench**: estado actualizado (flujo manual de GitHub Actions para hardware IBM listo, sin resultados aún).

## Archivos
- `src/content/projects/doculens.yaml`, `src/content/projects/interlock.yaml` (nuevos).
- `src/content/projects/brave-connector.yaml`, `src/content/projects/qml-bench.yaml`.
- `src/views/Home.astro`: la franja Evidencia pasa a 5 columnas en escritorio (5 casos); el hero sigue mostrando
  solo las 4 primeras cifras (`evidence.slice(0, 4)`), como pide `e2e/estilo-visual.spec.ts`.

## Reglas
- Cifras de DocuLens copiadas del README y `results/metrics.json` (40 facturas sintéticas). Se dice que las regex
  vieron todos los diseños y que la comparación con Claude no se ha corrido.
- Cifras de Interlock tomadas del bloque de coordinación (fuente: README y contexto.md del repo privado).

## Cómo probarla
`npm run build`, `npx playwright test e2e/estilo-visual.spec.ts e2e/home-venta.spec.ts e2e/a11y.spec.ts e2e/i18n.spec.ts`,
abrir `/es/projects/#doculens`, `/es/projects/#interlock` y `/es/`.
