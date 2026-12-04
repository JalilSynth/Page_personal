---
feature: muestras-rivera-ochoa
fecha: 2026-12-03
estado: viable
reutilizada: parcial   # biblioteca vacía; se reutilizaron SampleBar, demo-shell.css, índice/créditos, el patrón de las demos previas y clinica-alba-slots.ts
---
## Qué
Cuarta demo de «Sitios de muestra» (plan de servicios §10): despacho contable y legal ficticio para PyMEs, en `/es/muestras/rivera-ochoa`.
- Inicio: portada, cifras «Ejemplo», 6 áreas de práctica con honorarios «Ejemplo», 4 socios/equipo (monogramas, cédulas «Ejemplo»), proceso en 4 pasos, vista previa de la calculadora, 3 artículos, testimonios «Ejemplo», FAQ, recuadro «Qué incluye este sitio», WhatsApp flotante (`wa.me/5210000000000`, «Ejemplo»).
- `/calculadora`: ISR mensual ilustrativo (tramos de ejemplo) e IVA trasladado contra acreditable, con aviso «cálculo ilustrativo, no es asesoría fiscal; tasas de ejemplo».
- `/blog` y `/blog/<slug>`: 3 artículos de ejemplo de contenido general (sin citas de ley), con `BlogPosting`.
- `/asesoria`: agenda simulada (área, modalidad, día, hora); la confirmación dice que es demo y no envía ni guarda nada.
- JSON-LD: AccountingService + LegalService (grafo) y FAQPage en el inicio; BlogPosting por artículo; `llms.txt` de ejemplo.
- Tarjeta con captura en el índice y recursos nuevos en créditos.

## Cómo
- Fórmulas puras en `src/lib/rivera-ochoa-logic.ts`; datos y JSON-LD en `rivera-ochoa.ts`; SVG por código en `rivera-ochoa-art.ts` (sin `style`, ids únicos). Pruebas Vitest en `rivera-ochoa.test.ts` (20).
- Identidad: `src/layouts/RiveraOchoa.astro` + `src/styles/rivera-ochoa.css`; Libre Caslon Text 400/400i/700 y Source Sans 3 400/600 (OFL, `@fontsource`, dependencias gratuitas nuevas), `font-display: optional` y preload de 2 archivos.
- JS: `src/scripts/rivera-ochoa.ts` (calculadoras y agenda), inline en el HTML con hash en la CSP; el chunk `hero.C2uc5qwy.js` no cambió.
- `scripts/capture-samples.mjs` y `scripts/screenshots.mjs` incluyen la demo. Hay que reconstruir tras generar la captura para que la tarjeta la incluya.

## Archivos
`src/lib/rivera-ochoa*.ts` (+ test), `src/layouts/RiveraOchoa.astro`, `src/components/rivera-ochoa/`, `src/pages/es/muestras/rivera-ochoa/`, `src/scripts/rivera-ochoa.ts`, `src/styles/rivera-ochoa.css`, `src/assets/samples/rivera-ochoa.png`, `e2e/samples.spec.ts`, `docs/audits/2026-12-03-critique-rivera-ochoa.md`.

## Resultados
build 0 errores; vitest 139; e2e de la demo 24 (desktop y mobile, con axe); detector impeccable sin hallazgos; Lighthouse móvil inicio y artículo 100/100/100/100, calculadora 91/100/100/100, CLS 0.

## Decisiones y pendientes
- Autoría de Libre Caslon Text (Impallari Type) y Source Sans 3 (Adobe) en créditos: verificar.
- Los tramos de ISR de ejemplo se parecen en forma a un régimen real; confirmar que Jalil quiere esa semejanza o prefiere tasas más obviamente ficticias.
- Teléfono, dirección y C.P. 00000 ficticios; confirmar que no coinciden con nada real.
- Los nombres de los socios son inventados; verificar que no coinciden con despachos reales conocidos.
