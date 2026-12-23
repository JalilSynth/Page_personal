---
feature: inkeleon-demo
fecha: 2026-12-23
estado: experimental
reutilizada: no
---
## Qué
Inkeleon funcionando dentro del sitio (`/demos/inkeleon`), con dos personas en el mismo documento, y fichas en Proyectos de
Inkeleon, sismo-forecast-mx y pausas-activas (5 idiomas).

## Por qué
Jalil pidió subir sus repos nuevos e incorporar Inkeleon a la página. Plan: `docs/plans/2026-12-23-inkeleon-en-el-sitio.md`.

## Cómo funciona
- `public/inkeleon/v1/` es una copia de la interfaz del repo (`app.js` solo cambia la ruta de KaTeX). No se edita a mano.
- `src/scripts/inkeleon-local.ts` responde las llamadas a `/api/*` dentro del navegador. Las reglas están en
  `src/lib/inkeleon/server.ts`; el estado vive en IndexedDB (`inkeleon-demo`). Cada llamada es una transacción, así que de dos
  guardados simultáneos uno recibe 409, igual que en el original.
- `?as=ana|ben` fija la persona de cada panel.
- Nada de lo que escribe el visitante sale de su equipo.
- `/demos/inkeleon/app` solo se puede enmarcar desde el propio sitio (`public/_headers`) y no va al sitemap.

## Actualizar desde el repo
`node scripts/inkeleon-sync.mjs --src <clon de inkeleon>` (el commit de origen queda en `src/inkeleon/source.json`).
`/inkeleon/v1/*` se sirve con caché inmutable: si cambia su contenido, subir a `v2` en el script y en las rutas.
Si cambian las reglas del servidor en Python, hay que portarlas a mano a `server.ts`.

## Archivos
- src/lib/inkeleon/, src/scripts/inkeleon-{local,demo}.ts, src/inkeleon/, public/inkeleon/v1/
- src/views/demos/InkeleonDemo.astro, src/components/InkeleonFeature.astro, src/i18n/inkeleon.ts
- src/pages/{,es/,[lang]/}demos/inkeleon/
- src/content/projects/{inkeleon,sismo,pausas-activas}.yaml
- package.json: `mammoth` y `markdown-it`; `overrides` de css-select, css-what y domutils por avisos de `npm audit`

## Cómo probarla
- `npx vitest run src/lib/inkeleon` (incluye que la exportación a Markdown coincida con la del original en Python).
- `npx playwright test e2e/inkeleon.spec.ts`.
- A mano: «Que escriban a la vez» y luego «Combine both» en el panel de Ben.

## Video (2026-12-23)
`src/components/InkeleonVideo.astro`: video de Jalil en YouTube (`SZoczVH_cPo`) dentro de la demo y como enlace en la ficha.
La portada es la del video, servida desde el sitio; el reproductor (youtube-nocookie) se carga solo al pulsar, y la CSP de esa página es la única que lo permite.
