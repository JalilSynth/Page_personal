---
feature: dominio-mrjalil
fecha: 2026-12-04
estado: experimental
reutilizada: no
---
## Qué
El sitio pasa al dominio propio https://mrjalil.com.
- `wrangler.jsonc`: `routes` con `custom_domain: true` para `mrjalil.com` y `www.mrjalil.com`, y `workers_dev: true` explícito. `run_worker_first: true` para que el Worker vea todas las rutas.
- `worker/index.ts`: `www.mrjalil.com` y `personal.jalilsynth.workers.dev` redirigen a `https://mrjalil.com` con la misma ruta y query: 301 en GET/HEAD y 308 en los demás métodos (POST `/api/contact`). Las URLs de vista previa (`<alias>-personal…`) y localhost no se redirigen.
- `astro.config.mjs` `site` = `https://mrjalil.com`: canonical, hreflang, sitemap, OG y JSON-LD salen de ahí. `public/robots.txt` apunta al sitemap nuevo.
- Turnstile: hostname principal `mrjalil.com` (acepta también www y el workers.dev).
## Por qué
Jalil compró y verificó mrjalil.com (Resend y Turnstile ya configurados).
## Archivos
- `wrangler.jsonc`, `worker/index.ts`, `src/lib/worker.test.ts`, `astro.config.mjs`, `public/robots.txt`, `src/lib/contact.ts`, `CONTEXTO.md`, `CUENTAS_Y_ACCESOS.md`
## Cómo probarla
`npx vitest run` (redirecciones en `worker.test.ts`). En línea: `https://www.mrjalil.com/x?y=1` → 301 a `https://mrjalil.com/x?y=1`, y lo mismo desde el workers.dev.
