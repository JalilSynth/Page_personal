---
feature: deploy-actions
fecha: 2026-12-01
estado: experimental
reutilizada: no
---
## Qué
Deploy automático a Cloudflare Workers desde GitHub Actions: el job `deploy` de `.github/workflows/ci.yml`
corre solo en push a `main` y solo si el job `build` pasó (`needs: build`). Usa `cloudflare/wrangler-action@v3`
con los secrets del repo `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`. No usa Workers Builds.

## Por qué
Decisión de Jalil (2026-12-01): push a `main` = deploy, con las pruebas como compuerta.

## Detalles
- `concurrency: deploy-production` sin cancelar: dos pushes seguidos despliegan en orden.
- Corregido de paso: el workflow nunca había corrido (escape `\.` inválido en una cadena YAML con comillas
  dobles); ahora es un bloque literal.
- `wrangler.jsonc` declara `"vars": {}`: producción no tiene variables de texto (verificado con
  `wrangler versions view`); los secretos (`TURNSTILE_SECRET`, `CONTACT_TO`) y Resend en Secrets Store no se tocan.

## Archivos
- `.github/workflows/ci.yml`, `wrangler.jsonc`, `CLAUDE.md`, `CONTEXTO.md`.

## Cómo probarla
Push a `main` → pestaña Actions: `build` y luego `deploy`. `npx wrangler deployments list` muestra la versión nueva.
