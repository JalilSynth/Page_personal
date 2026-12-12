---
feature: og-por-pagina
fecha: 2026-12-12
estado: experimental
reutilizada: no
---
## Qué
Tarjeta para redes (og:image / twitter:image, 1200×630 PNG) por página y por idioma, generada en el build: inicio, Sobre mí, Proyectos, Servicios (también cada servicio), Contacto e índice de muestras en los 5 idiomas, y una por cada sitio de muestra (en español, usada en todas sus subpáginas). 38 PNG en total.

## Por qué
Antes había una sola tarjeta por idioma para todo el sitio y las muestras no tenían ninguna. Al compartir Proyectos, Servicios o una muestra, la vista previa ahora dice qué es esa página. Plan: `docs/plans/2026-12-12-mejoras-venta.md` (punto 13).

## Cómo funciona
- `src/lib/og.ts` (puro): qué dice cada tarjeta, su clave y su URL (`/og/<lang>.png`, `/og/<lang>/<página>.png`, `/og/es/samples/<muestra>.png`) y `ogKey(lang, ruta)` para elegirla. Solo usa textos que ya están en el sitio: rol, navegación, `about.roles`, `contact.lead`, divisiones de servicios, títulos de los proyectos destacados, `samplesIndex` y el catálogo de muestras. Sin afirmaciones nuevas.
- `src/lib/og-render.ts`: el diseño del antiguo `scripts/og-images.mjs` (fondo de la escena, marco, órbitas, Sol), con el texto convertido a trazos SVG leyendo las fuentes Saira de @fontsource con `fontkitten` (ya instalado, dependencia de Astro). No depende de fuentes del sistema ni de un navegador, así que corre igual en CI y en el job de deploy.
- `src/pages/og/[...card].png.ts`: endpoint estático que rasteriza con `sharp` (el mismo de astro:assets).
- `Base.astro` toma `ogKey` de la ruta (páginas sin tarjeta propia usan la del inicio); los 8 layouts de muestras agregan `og:image`, medidas, `alt` y `twitter:card = summary_large_image`.
- Se retiraron `scripts/og-images.mjs` (Playwright) y `public/og/*.png`: las URLs del inicio (`/og/<lang>.png`) se conservan.
- Nota: `sharp` y `fontkitten` llegan como dependencias de Astro (opcional y directa); si un día faltan, el build falla en el endpoint, no en silencio.

## Archivos
- `src/lib/og.ts`, `src/lib/og-render.ts`, `src/lib/og-assets.ts`, `src/lib/og-data.ts`, `src/lib/og.test.ts`, `src/pages/og/[...card].png.ts` (nuevos)
- `src/layouts/Base.astro`, `src/layouts/{AcademiaPolar,CafecitoRiquito,ClinicaAlba,GrupoBasalto,RiveraOchoa,TierraAlta,Ultraviola,UmbralNori}.astro`
- `e2e/seo.spec.ts` (tarjeta por página y por muestra)
- Borrados: `scripts/og-images.mjs`, `public/og/{en,es,pt,fr,de}.png`

## Cómo probarla
`npx vitest run src/lib/og.test.ts` (cobertura de claves, textos sin truncar, glifos existentes y PNG 1200×630), `npx astro build` (salen 38 PNG en `dist/og/`) y `npx playwright test e2e/seo.spec.ts`.
