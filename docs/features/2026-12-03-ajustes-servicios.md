---
feature: ajustes-servicios
fecha: 2026-12-03
estado: viable
reutilizada: no
---
## Qué
Ajustes pedidos por Jalil al catálogo de servicios: formato de precios con código de moneda, Lanzamiento sin comisión, paquetes `addon` fuera del «desde», bloque GEO/AEO reutilizable, servicio `ai-visibility` con precio «Cotización», barra delgada `SampleBar` en las demos y endurecimiento del header a 390 px.
## Por qué
Precios claros para el cliente, visibilidad en buscadores de IA como argumento de venta y una barra común para las próximas demos de sitios de muestra.
## Archivos
- `src/lib/services-schema.ts` (campos `addon`, `geo`, `money.quote`) y `src/lib/pricing.ts` (`formatMoney`, `cheapest`, `cheapestAddon`)
- `src/components/Price.astro`, `GeoBlock.astro`, `SampleBar.astro`
- `src/views/Service.astro`, `Services.astro`, `src/layouts/Demo.astro`, `src/components/Header.astro`
- `src/content/services/ai-visibility.yaml`, `digital-products.yaml`, `dashboards-kpi.yaml`, `websites.yaml`
- `docs/legal/2026-12-03-licencias-herramientas.md` (nota interna), `docs/plans/2026-11-29-servicios.md` §10
## Decisiones
- La FAQ «¿Qué es el 15 % de Lanzamiento?» se eliminó porque ya no aplica; Jalil confirma si la comisión sobre ventas se ofrece por otro canal.
- El «desde» de cada ficha se muestra en una caja bajo el subtítulo; los paquetes siguen mostrando su propio «desde».
- Con un solo precio «Cotización» no se duplica por moneda.
- El selector de idioma del header no se pudo reproducir cortado en Chromium de 320 a 412 px; se endureció el layout y se agregó prueba.
## Cómo probarla
`npm test`, `npm run build`, `npm run e2e` (specs `services.spec.ts` y `demos.spec.ts`).
