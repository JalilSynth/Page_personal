---
feature: seo-persona
fecha: 2026-12-04
estado: viable
reutilizada: no
---
## Qué
SEO del nombre propio y visibilidad en LLMs. Un grafo JSON-LD con `Person`, `WebSite` y `WebPage` (con `@id` estables), títulos con nombre y alias, Sobre mí con el nombre en el H1 y los datos en texto plano, y tarjetas OG de 1200×630 por idioma. También `/llms.txt`, `/llms-full.txt`, un robots.txt con rastreadores de IA y un sitemap con `lastmod`. Plan: `docs/plans/2026-12-04-seo-persona.md`.

## Por qué
Que «Jalil Muñoz Robles», «mrjalil» y sus variantes lleven a este sitio en buscadores y que los modelos de lenguaje tengan una fuente clara y factual sobre él.

## Cómo funciona
- **JSON-LD** (`src/lib/jsonld.ts`, función pura): `Base.astro` inserta un solo `@graph` por página.
  - `Person` (`https://mrjalil.com/#person`): rol y descripción en el idioma de la página, Toluca, UAEMex (`alumniOf` y `hasCredential`: Licenciatura en Física), `knowsAbout`, `knowsLanguage` y `sameAs` tomado de `src/lib/site.ts`.
  - `WebSite` (`/#website`): `name` mrjalil, `publisher` → persona y los 5 idiomas.
  - `WebPage` (`<canonical>#webpage`). En el inicio, `about` y `mainEntity` → persona; Sobre mí es `ProfilePage`.
  - Las propiedades se validan contra el vocabulario oficial de schema.org: `src/lib/fixtures/schemaorg-subset.json`, sacado de `schemaorg-current-https.jsonld` el 2026-12-04 (clases que se usan, con herencia).
- **Títulos**: `meta.title` = «Jalil Muñoz Robles (mrjalil) · <rol>», con el rol en `meta.role` de cada idioma. El rol también va en `jobTitle` y en la tarjeta OG.
- **Sobre mí**: H1 «Jalil Muñoz Robles», seguido de `about.intro` (quién, qué hace, dónde y su formación: Física UAEMex 2025, Diplomado ML UAEMex 2026 y el máster en curso) en los 5 idiomas.
- **Tarjetas OG**: `node scripts/og-images.mjs` genera `public/og/<lang>.png`, en el estilo del sitio (Saira, órbitas HUD), leyendo `meta.role` y los tokens. Lleva `og:image` con medidas y `alt`, y `twitter:card` = `summary_large_image`. Hay que volver a correr el script si cambia el rol. **Actualización 2026-12-12:** el script se retiró; las tarjetas (una por página) se generan en el build, ver `docs/features/2026-12-12-og-por-pagina.md`.
- **Retrato y Workana**: `portrait` y `links.workana` en `src/lib/site.ts`, en `null` hasta que Jalil los mande. Con el retrato, Sobre mí muestra `<img alt="Jalil Muñoz Robles">` con medidas y `Person.image` apunta a él. Con Workana, el perfil entra en `sameAs` y en llms.txt.
- **llms**: `src/lib/llms.ts` arma ambos textos en el build, con los mismos diccionarios (en/es) y las colecciones de proyectos y servicios.
- **robots.txt**: `Allow: /` para todos, con bloques explícitos para GPTBot, ClaudeBot, PerplexityBot y Google-Extended.
- **Sitemap**: `lastmod` con la fecha del build; cada deploy reconstruye el sitio completo.

## Archivos
- `src/lib/jsonld.ts`, `src/lib/llms.ts`, `src/lib/jsonld.test.ts`, `src/lib/fixtures/schemaorg-subset.json` (nuevos)
- `src/pages/llms.txt.ts`, `src/pages/llms-full.txt.ts`, `scripts/og-images.mjs`, `public/og/*.png` (nuevos)
- `src/layouts/Base.astro`, `src/views/About.astro`, `src/views/Home.astro`, `src/lib/site.ts`, `public/robots.txt`, `astro.config.mjs`
- `src/i18n/ui.ts`, `src/i18n/locales/{pt,fr,de}.ts` (`meta.title`, `meta.role`, `about.intro`)
- `e2e/seo.spec.ts` (nuevo), `e2e/i18n.spec.ts`

## Medidas (2026-12-04, build local)
- Lighthouse SEO = 100 en /, /es/, /pt/, /fr/, /de/, /about, /es/about, /de/about y /services.
- vitest 230; e2e + axe 507 (13 omitidas); build y check en 0. Detector en `src/`: 0. Detector en los inicios y en Sobre mí de los 5 idiomas, a 1280 y 390 px: 0, salvo el aviso «straggler» de «Now» a 390 px, que ya existía.

## Cómo probarla
`npm test` (grafo validado contra schema.org y llms), `npm run build` y `npx playwright test e2e/seo.spec.ts`.
