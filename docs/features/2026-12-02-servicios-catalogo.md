---
feature: servicios-catalogo
fecha: 2026-12-02
estado: viable
reutilizada: no   # la biblioteca de features está vacía; no había nada que reutilizar
---
## Qué
Fase S1 del plan de servicios (`docs/plans/2026-11-29-servicios.md`): colección `services` con 16 fichas
bilingües, índice `/services` («consola de misión» por división), plantilla `/services/[slug]` (en y es),
toggle MXN/USD, `pricing.json` generado en el build y prefill de `/contact?service=&package=`.

## Por qué
Vender servicios con precios públicos desde una sola fuente. Cada servicio lleva el número que se rastrea.

## Cómo
- Fichas en `src/content/services/<slug>.yaml` (esquema zod en `src/lib/services-schema.ts`). Los 7 servicios de
  Contenido y Crecimiento tienen `draft: true`: no generan página ni salen en el índice. Para publicarlos, quitar `draft`.
- Precios solo en esas fichas; `src/pages/pricing.json.ts` los vuelca con `buildPricing` (solo publicados).
- Plantilla: problema, proceso, métrica, paquetes, demo (solo si la ficha tiene `demo`), herramientas, FAQ, CTA.
- Toggle: `src/scripts/currency.ts` + `CurrencyToggle.astro`. Sin JS se ven ambos precios y el toggle está oculto.
  Con JS: `html[data-currency]`, `aria-pressed`, `localStorage`. Por defecto MXN en es y USD en en.
- Contacto: `src/lib/contact-prefill.ts` antepone «Servicio: slug / Paquete: id» al mensaje (solo con JS; solo slugs válidos).
- Sin dependencias nuevas en producción; `yaml` (ya en el árbol por Astro) pasó a devDependency para las pruebas.

## Archivos
- `src/content/services/*.yaml`, `src/content.config.ts`, `src/lib/{services-schema,services,pricing,contact-prefill}.ts`
- `src/views/{Services,Service}.astro`, `src/pages/{services,es/services}/`, `src/pages/pricing.json.ts`
- `src/components/{CurrencyToggle,Price}.astro`, `src/scripts/currency.ts`, `src/i18n/ui.ts`, `src/components/Header.astro`
- Pruebas: `src/lib/pricing.test.ts`, `src/lib/contact-prefill.test.ts`, `src/scripts/currency.test.ts`, `e2e/services.spec.ts`

## Decisiones y pendientes
- «Lanzamiento» de Productos digitales (publicado) muestra «$14,900 + 15 %» como dice §7; la decisión 3 pedía «cotización» para
  comisiones. El esquema admite `extra: cotización`; Jalil decide.
- La nota «se descuenta si se firma» (Shadow operator, solo en MXN en el plan) se aplica a ambas monedas.
- USD «30» de Setter por cita se muestra «por cita que asiste», igual que MXN.
- Licencias por verificar antes de vender (README de herramientas): Prophet/statsforecast/LightGBM, Penpot, Twenty, Cal.com.

## Cómo probarla
`npm test`, `npm run build`, `npm run e2e`, `npx impeccable@4.12.0 detect --github src/`. Local: `npm run dev` y abrir `/services`.
