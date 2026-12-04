---
feature: muestras-grupo-basalto
fecha: 2026-12-03
estado: viable
reutilizada: parcial   # biblioteca vacía; se reutilizaron SampleBar, demo-shell.css, índice/créditos y el patrón de Tierra Alta y Clínica Alba
---
## Qué
Tercera demo de «Sitios de muestra» (plan de servicios §10): constructora y desarrolladora ficticia, en `/es/muestras/grupo-basalto`.
- Inicio: portada a sangre, cifras «Ejemplo», 4 servicios, 3 obras destacadas, proceso en 5 pasos, tarjetas de calidad «Certificación de ejemplo», testimonios «Ejemplo», FAQ, recuadro «Qué incluye este sitio», WhatsApp flotante (`wa.me/5210000000000`, «Ejemplo»).
- `/proyectos`: portafolio de 10 proyectos con filtros por tipo, estado y año. `/proyectos/<slug>`: ficha con datos, alcance, dibujo y proyectos similares.
- `/cotizacion`: formulario simulado (tipo de obra, m², ubicación, plazo) que calcula un rango de ejemplo en el navegador. La confirmación dice que es demo y no envía ni guarda nada.
- JSON-LD: GeneralContractor (con catálogo de servicios) y FAQPage; BreadcrumbList en cada ficha; `llms.txt` de ejemplo.
- Tarjeta con captura en el índice y recursos nuevos en créditos (Barlow, dibujos).

## Cómo
- Datos y JSON-LD en `src/lib/grupo-basalto.ts`; lógica pura (filtros, validación, estimador) en `grupo-basalto-logic.ts`; dibujos SVG por código en `grupo-basalto-art.ts` (sin `style`, ids únicos).
- Identidad: `src/layouts/GrupoBasalto.astro` + `src/styles/grupo-basalto.css`; Barlow Condensed 700/800 y Barlow 400/600 (OFL, `@fontsource`, dependencias nuevas gratuitas) con `font-display: optional` y preload de 2 archivos (CLS 0).
- JS: `src/scripts/grupo-basalto.ts` (filtros y cotización). Astro lo inlinó en el HTML con hash en la CSP; no hay chunk aparte y el del hero no cambió (141,403 B gz con gzip nivel 6; 140,914 con nivel 9; sin referencias a Basalto).
- `scripts/capture-samples.mjs` y `scripts/screenshots.mjs` aceptan filtro opcional.

## Archivos
`src/lib/grupo-basalto*.ts` (+ test), `src/layouts/GrupoBasalto.astro`, `src/components/grupo-basalto/`, `src/pages/es/muestras/grupo-basalto/`, `src/scripts/grupo-basalto.ts`, `src/styles/grupo-basalto.css`, `src/assets/samples/grupo-basalto.png`, `e2e/samples.spec.ts`, `docs/audits/2026-12-03-critique-grupo-basalto.md`.

## Resultados
build 0 errores; vitest 119; e2e 275 (+1 omitida previa; axe en desktop y mobile); detector impeccable sin hallazgos; Lighthouse móvil inicio, portafolio y cotización 100/100/100/100, CLS 0.

## Decisiones y pendientes
- Autoría de Barlow en créditos (The Barlow Project Authors, github.com/jpt/barlow): verificar.
- Teléfono, dirección y C.P. 00000 son ficticios; confirmar que no coinciden con nada real.
- Las tarifas por m² son inventadas; conviene confirmar que no parezcan una oferta.
- Sin fotos reales: si se quiere realismo, usar fotos CC0 guardadas localmente con fuente en créditos.
- Café Nebulosa, Rivera & Ochoa y Academia Polar quedan fuera de esta tanda.
