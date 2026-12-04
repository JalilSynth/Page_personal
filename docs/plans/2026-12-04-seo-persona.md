# Plan: SEO de nombre propio y visibilidad en LLMs

- Fecha: 2026-12-04 · Rama: `seo-persona`
- Aprobación: mensaje de Jalil por Telegram (2026-12-04, id 218). Incluye el sí para empujar a `main` (= deploy) al terminar.
- Estado: implementado y desplegado (2026-12-04). Retrato y Workana pendientes de Jalil.

## Qué
1. **JSON-LD** en `Base.astro`: un solo `@graph` con `@id` estables, armado por una función pura (`src/lib/jsonld.ts`) con prueba.
   - `Person` (`https://mrjalil.com/#person`): nombre, `alternateName`, `url`, `image` (cuando haya retrato), `jobTitle` y `description` en el idioma de la página, `address` (Toluca, Estado de México, MX), `alumniOf` UAEMex (Licenciatura en Física), `knowsAbout`, `knowsLanguage` (es, en, de) y `sameAs` con los perfiles de `src/lib/site.ts`.
   - `WebSite` (`https://mrjalil.com/#website`): `name` «mrjalil», `alternateName` «Jalil Muñoz Robles», `publisher` → `#person`, `inLanguage` con los 5 idiomas.
   - `WebPage` por página (`<canonical>#webpage`). Inicio: `about` y `mainEntity` → `#person`. Sobre mí: `ProfilePage` con `mainEntity` → `#person`.
2. **Títulos**: Inicio = «Jalil Muñoz Robles (mrjalil) · <rol>» en cada idioma. Sobre mí: H1 con el nombre completo y un párrafo inicial con datos en texto plano (quién, qué hace, dónde, formación).
3. **Imagen**: `og:image` propia de 1200×630 por idioma (nombre y rol, estilo del sitio), generada con un script y guardada en `public/og/`. `twitter:card` = `summary_large_image`. El retrato (`alt` «Jalil Muñoz Robles») entra en Sobre mí y en `Person.image` cuando Jalil lo ponga en `public/`.
4. **`/llms.txt` y `/llms-full.txt`**: endpoints estáticos generados desde los mismos textos del sitio (en/es). Breves y factuales, con enlaces a Sobre mí, Proyectos, Servicios y Contacto.
5. **robots.txt**: `Allow` para todos y bloques explícitos para GPTBot, ClaudeBot, PerplexityBot y Google-Extended. Sitemap con `lastmod` (fecha del build).
6. **Pruebas**: Vitest del grafo (ids, tipos, referencias, propiedades válidas en schema.org); e2e de JSON-LD, títulos, og:image, robots y llms en los 5 idiomas; detector; Lighthouse SEO = 100.

## Pendiente de Jalil
- Retrato (no hay ninguno en el repo) y URL del perfil de Workana (no está en el footer). El código los toma de `src/lib/site.ts`; mientras estén en `null` no se publican.
