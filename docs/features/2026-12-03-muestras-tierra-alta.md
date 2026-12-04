---
feature: muestras-tierra-alta
fecha: 2026-12-03
estado: viable
reutilizada: no   # la biblioteca de features está vacía
---
## Qué
Primera tanda de «Sitios de muestra» (plan de servicios §10):
- Índice `/samples` y `/es/muestras` (tarjeta con captura optimizada, giro, nombre y «Ver demo»), «Muestras/Samples» en la navegación y enlace desde la ficha `websites` (campo `samples: true`).
- Créditos `/es/muestras/creditos` y `/samples/credits`: tabla de recursos con autor, licencia y URL. Todo local, sin hotlinks.
- Redirección `/muestras` (y `/muestras/creditos`, `/muestras/tierra-alta`) → `/es/muestras...` con `redirects` de `astro.config.mjs` (páginas meta-refresh; sirven en Workers Static Assets y se prueban en `astro preview`). `public/_redirects` daría 301 reales pero no se puede probar en local.
- Demo Tierra Alta (`/es/muestras/tierra-alta`): tienda ficticia de cerámica y textiles. Catálogo de 12 piezas con filtros (categoría, precio, técnica), fichas `/producto/<slug>`, carrito en localStorage y pago de prueba que dice que es demo, envíos, testimonios y cifras marcados «Ejemplo», FAQ, WhatsApp flotante (`wa.me/5215550000000`, «Ejemplo»), recuadro lateral «Qué incluye este sitio». JSON-LD: Organization + WebSite + FAQPage en el inicio, Product + Offer en cada ficha. `llms.txt` de ejemplo.

## Cómo
- Datos y JSON-LD en `src/lib/tierra-alta.ts`; ilustraciones SVG hechas por código en `tierra-alta-art.ts` (fill en atributos, sin `style`; sirven en línea y como `img/<slug>.svg`, que usa el `image` del schema).
- Identidad propia: `src/layouts/TierraAlta.astro` + `src/styles/tierra-alta.css` (arena, terracota, olivo). Fuentes OFL locales: Young Serif y DM Sans con `font-display: optional` y preload (sin salto de maquetación; con `swap` el CLS era 0.27). Se descartó Fraunces porque el detector de impeccable la marca como sobreusada.
- JS: `src/scripts/tierra-alta.ts` en su propio chunk (1.9 KB gz), solo en estas páginas. Chunk del hero sin cambio: 140 760 B gz (137.46 KB).
- CSP: el JSON-LD es un bloque de datos (`is:inline`, no se ejecuta); sin estilos en línea.
- `SampleBar` acepta `altHref` (la demo solo existe en español: «EN» lleva a `/samples`). `Base` y `Header` aceptan `paths` para alternos de idioma cuando la ruta cambia (`/samples` ↔ `/es/muestras`).
- Capturas de tarjetas: `node scripts/capture-samples.mjs` (con `astro preview`); revisión 1280/390: `node scripts/screenshots.mjs <carpeta>`.

## Archivos
`src/lib/{samples,tierra-alta,tierra-alta-art}.ts` (+ test), `src/views/samples/`, `src/pages/{samples,es/muestras}/`, `src/layouts/TierraAlta.astro`, `src/components/tierra-alta/`, `src/scripts/tierra-alta.ts`, `src/styles/tierra-alta.css`, `src/assets/samples/tierra-alta.png`, `e2e/samples.spec.ts`, `scripts/`, `docs/audits/2026-12-03-critique-tierra-alta.md`.

## Resultados
build 0 errores; vitest 102; e2e 235 (+ axe en desktop y mobile); detector impeccable sin hallazgos; Lighthouse móvil de Tierra Alta (inicio y ficha) 100/100/100/100, CLS 0; `/es/muestras` 100 en las cuatro.

## Decisiones y pendientes
- Autoría y URL de Young Serif (Bastien Sozeau, github.com/noirblancrouge/YoungSerif) y los enlaces al repo en créditos (apuntan a `main`, existen tras fusionar) conviene verificarlos.
- Redirección con meta-refresh en vez de 301: Jalil decide si quiere `_redirects`.
- Sin filtros útiles sin JS (muestran todo); aceptable en una demo.
- Café Nebulosa y las demás muestras quedan para S3a-bis/S3b.
