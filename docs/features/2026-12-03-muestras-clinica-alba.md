---
feature: muestras-clinica-alba
fecha: 2026-12-03
estado: viable
reutilizada: parcial   # biblioteca vacía; se reutilizaron SampleBar, demo-shell.css, índice/créditos y el patrón de Tierra Alta
---
## Qué
Segunda demo de «Sitios de muestra» (plan de servicios §10): clínica ficticia de medicina general y especialidades, en `/es/muestras/clinica-alba`.
- Inicio: 6 especialidades (precios «Ejemplo»), 7 médicos ficticios con cédula «Ejemplo» y avatares ilustrados, horarios y ubicación ficticios, testimonios y cifras «Ejemplo», FAQ, recuadro «Qué incluye este sitio», WhatsApp flotante (`wa.me/5215550000000`, «Ejemplo»).
- `/agenda`: agenda simulada (especialidad, médico, día, hora). La confirmación dice que es demo: no agenda, no guarda y no envía nada.
- `/privacidad`: plantilla de ejemplo, no es asesoría legal.
- Aviso «En una emergencia llama al 911» en todas las páginas. Copy sin afirmaciones médicas (hay una prueba que busca palabras prohibidas).
- JSON-LD: MedicalClinic + Physician (graph) y FAQPage; `llms.txt` de ejemplo.
- Tarjeta con captura en el índice y recursos nuevos en créditos (Nunito, ilustraciones).

## Cómo
- Datos y JSON-LD en `src/lib/clinica-alba.ts`; arte SVG por código en `clinica-alba-art.ts` (sin `style`); lógica pura de horarios en `clinica-alba-slots.ts` (determinista, sin domingos).
- Identidad: `src/layouts/ClinicaAlba.astro` + `src/styles/clinica-alba.css`; Nunito 400/600/800 (OFL, `@fontsource/nunito`) con `font-display: optional` y preload, como en Tierra Alta (CLS 0).
- JS: `src/scripts/clinica-alba.ts` (agenda). Astro lo inlinó en el HTML (~3.5 KB, ~1.4 KB gz) con hash en la CSP; no hay chunk aparte ni toca el del hero: 140 760 B gz (137.46 KB), sin cambio.
- Reutiliza `SampleBar` (con `altHref`), `demo-shell.css`, `scripts/capture-samples.mjs` y `scripts/screenshots.mjs` (ampliados).

## Archivos
`src/lib/clinica-alba*.ts` (+ test), `src/layouts/ClinicaAlba.astro`, `src/components/clinica-alba/`, `src/pages/es/muestras/clinica-alba/`, `src/scripts/clinica-alba.ts`, `src/styles/clinica-alba.css`, `src/assets/samples/clinica-alba.png`, `e2e/samples.spec.ts`, `docs/audits/2026-12-03-critique-clinica-alba.md`.

## Resultados
build 0 errores; vitest 107; e2e 253 (+1 omitida previa; axe en desktop y mobile); detector impeccable sin hallazgos; Lighthouse móvil inicio y agenda 100/100/100/100, CLS 0.

## Decisiones y pendientes
- Autoría de Nunito en créditos (Vernon Adams et al., github.com/googlefonts/nunito): verificar.
- Teléfono `55 5550 0100`, dirección y C.P. 00000 son ficticios; conviene confirmar que no coinciden con nada real.
- El texto de privacidad es genérico; no es asesoría legal.
- Grupo Basalto y Café Nebulosa quedan fuera de esta tanda.
