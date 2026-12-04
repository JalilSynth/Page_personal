---
feature: muestras-academia-polar
fecha: 2026-12-03
estado: viable
reutilizada: parcial   # biblioteca vacía; se reutilizaron SampleBar, demo-shell.css, índice/créditos, el patrón de las demos previas y los horarios/estructura de la agenda de Clínica Alba
---
## Qué
Quinta demo de «Sitios de muestra» (plan de servicios §10): academia ficticia de cursos y regularización, en `/es/muestras/academia-polar`.
- Inicio: portada con osito polar, cifras «Ejemplo», cursos por nivel, 4 profesores (avatares ilustrados), calendario de 16 grupos, testimonios «Ejemplo», FAQ para padres, recuadro «Qué incluye este sitio», WhatsApp flotante (`wa.me/5210000000000`, «Ejemplo»), teléfono `00 0000 0000`.
- `/cursos`: 12 cursos (matemáticas, física, química, inglés, examen de ingreso; primaria, secundaria, preparatoria) con filtro por nivel y materia (`?nivel=`).
- `/inscripcion`: simulada (alumno, nivel, curso, horario; admite `?curso=`); la confirmación dice que es demo y no envía ni guarda nada.
- JSON-LD: EducationalOrganization + FAQPage (inicio), Course + CourseInstance por curso (/cursos); `llms.txt` de ejemplo. Sin afirmar SEP, validez oficial ni resultados.
- Tarjeta con captura en el índice y recursos nuevos en créditos.

## Cómo
- Datos y JSON-LD en `src/lib/academia-polar.ts`; filtro puro en `academia-polar-logic.ts`; SVG por código en `academia-polar-art.ts` (sin `style`). Vitest: `academia-polar.test.ts` (10).
- Identidad: `src/layouts/AcademiaPolar.astro` + `src/styles/academia-polar.css`; Fredoka (500/700) y Lexend (400/600), OFL, `@fontsource` (dependencias gratuitas nuevas), `font-display: optional` y preload de 2 archivos.
- JS: `src/scripts/academia-polar.ts` (filtro e inscripción), inline con hash en la CSP; el chunk `hero.C2uc5qwy.js` no cambió.
- `scripts/capture-samples.mjs` y `scripts/screenshots.mjs` incluyen la demo (`BASE_URL` configurable). `playwright.config.ts` acepta `E2E_PORT`. Hay que reconstruir tras generar la captura.

## Archivos
`src/lib/academia-polar*.ts` (+ test), `src/layouts/AcademiaPolar.astro`, `src/components/academia-polar/`, `src/pages/es/muestras/academia-polar/`, `src/scripts/academia-polar.ts`, `src/styles/academia-polar.css`, `src/assets/samples/academia-polar.png`, `e2e/samples.spec.ts`, `docs/audits/2026-12-03-critique-academia-polar.md`.

## Resultados
build 0 errores; vitest 149; e2e completo 317 pasan (14 de la demo por proyecto, con axe y reduced-motion); detector impeccable sin hallazgos; Lighthouse móvil 100/100/100/100 en inicio, cursos e inscripción, CLS 0. Medido sirviendo `dist` con un servidor estático propio en :4400 (Astro 7 no permite un segundo `astro preview` y ya había uno ajeno en :4321).

## Decisiones y pendientes
- Autoría de Fredoka (Milena Brandão / Hafontia) y Lexend (Lexend Project) en créditos: verificar.
- Confirmar el tipo de cifras de ejemplo (p. ej. «88 % de familias que recomiendan») y que ningún nombre de profesor coincide con personas reales.
- Teléfono, dirección y C.P. 00000 ficticios.
- Fechas de inicio en enero y febrero de 2027: renovar cuando pasen.
