---
feature: endurecimiento-seguridad
fecha: 2026-12-29
estado: viable
reutilizada: no
---
## Qué
Correcciones de la auditoría `docs/security/2026-12-29-auditoria.md`: formulario, cabeceras del Worker, CSP y tope de .docx en Inkeleon.
## Por qué
Jalil pidió atacar la página, reportar las vulnerabilidades y corregirlas.
## Archivos
- `src/lib/contact.ts`, `worker/index.ts`, `worker/preview.ts`
- `astro.config.mjs` (CSP), `public/_headers`
- `src/lib/inkeleon/zip.ts`, `src/lib/inkeleon/files.ts`
- `.github/workflows/ci.yml` (el deploy no guarda el token de git)
## Cómo probarla
`npm test` y `npx playwright test security contact inkeleon`.
Un recurso nuevo de otro dominio (imagen, fetch, marco) hay que agregarlo a la CSP o el navegador lo bloquea.
Tras publicar: mandar un mensaje real desde `/contact` y confirmar que llega.
