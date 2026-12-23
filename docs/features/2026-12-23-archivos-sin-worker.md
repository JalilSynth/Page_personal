---
feature: archivos-sin-worker
fecha: 2026-12-23
estado: experimental
reutilizada: no
---
## Qué
Los archivos del sitio (JS, CSS, fuentes, imágenes, modelos 3D) salen directo de los assets de Cloudflare, sin
invocar el Worker. `run_worker_first` pasa de `true` a una lista: páginas, `/api/*`, `/muestras`, CV, `.txt` y `.xml`.
## Por qué
El plan gratis permite 100,000 invocaciones del Worker al día; al pasarse, lo que depende del Worker falla hasta la
medianoche UTC (6 pm en CDMX). Los archivos servidos sin Worker son gratis y sin límite
([documentación](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)).

Peticiones que cuentan por visita, medidas en local con `wrangler dev` y Chromium (escritorio, sin caché, con scroll):

| Página | Antes | Después |
|---|---|---|
| `/` | 45 | 1 |
| `/es/projects` | 16 | 2 |
| `/es/muestras/umbral-nori` | 75 | 2 |
| `/demos/inkeleon` | 40 | 4 |

(Entrar sin la diagonal final suma una: los assets redirigen a la ruta con `/`.)
## Decisiones
- Lista de páginas y no `/*` con exclusiones: con `!/_astro/*` un archivo que no existe da un 404 vacío que hereda
  `immutable` por un año. Fuera de la lista, si no hay archivo, la petición cae al Worker y responde la 404 de siempre.
- Único cambio visible: un archivo pedido por `www` o workers.dev (p. ej. `www.mrjalil.com/favicon.svg`) se sirve ahí
  mismo en vez de redirigir. Páginas, CV, `robots.txt`, `llms.txt` y sitemap siguen redirigiendo.
- `wrangler.preview.jsonc` se queda en `true`: necesita poner `noindex` en todas las respuestas.
## Archivos
- `wrangler.jsonc`, `worker/index.ts` (comentario), `src/lib/worker-routes.test.ts`
## Cómo probarla
- `npx vitest run src/lib/worker-routes.test.ts`: exige que cada página nueva de la raíz esté en la lista y que
  ninguna regla sobre (wrangler rechaza el deploy si una cubre a otra).
- `npm run build && npx wrangler deploy --dry-run` valida la configuración sin publicar.
- Tras publicar: `https://www.mrjalil.com/es/` → 301; `/muestras` → 301; `/pt/nada` → 404 en portugués.
## Cómo revertir
Volver a `"run_worker_first": true` en `wrangler.jsonc`.
