---
feature: decisiones-vista-previa
fecha: 2026-12-04
estado: viable
reutilizada: no
---
## Qué
Cambios que pidió Jalil (Telegram 140) antes de la vista previa de `muestras-c`:

1. **301 de `/muestras`**: el Worker responde 301 de `/muestras` y `/muestras/*` a `/es/muestras/*`
   (conserva la query). `run_worker_first` incluye esas rutas. Las páginas de Astro con meta-refresh
   quedan de respaldo y para `astro preview` (e2e).
2. **«$6,900 MXN» en todo el sitio**: el dashboard de KPI usaba `Intl` con `currency: 'MXN'`, que en
   inglés da «MX$». Ahora es `$N MXN` en ambos idiomas. Rangos «de $980 MXN a $1,490 MXN».
   `e2e/currency.spec.ts` revisa el texto visible de servicios, demos y muestras.
3. **Auditoría de visibilidad en IA**: «Cotización · desde $3,900 MXN + IVA» / «Quote · from USD 250»
   (mismo criterio que los otros paquetes de $3,900 MXN). `quote: true` con `amount > 0` = cotización con
   piso; si un servicio solo tiene cotizaciones, su «desde» es el piso más bajo.
4. **Comisión sobre ventas fuera de lo publicado**: solo vive en servicios `draft` (setter, shadow
   operator). Prueba en `pricing.test.ts`: ningún paquete publicado lleva «%».
5. **RESICO real** (Rivera & Ochoa): tasas del art. 113-E LISR (1 %, 1.1 %, 1.5 %, 2 %, 2.5 %), tabla
   vigente del 1-ene-2022 (DOF 12-11-2021) al 31-dic-2026 con tope de $3,500,000 MXN, y la reforma DOF
   13-11-2026 en vigor el 1-ene-2027 (mismas tasas, tope $5,000,000 MXN). La calculadora toma la tabla
   según la fecha de hoy. Fuente: SAT (art. 113-E) y texto vigente de la LISR (Cámara de Diputados).
   Rótulo «De ejemplo, no es asesoría fiscal». IVA: 16 % y 0 %; se quitó el 8 % (estímulo fronterizo sin
   vigencia confirmada).
6. **Forecast lab conformal**: intervalo conformal normalizado. Validación = pronósticos desde los 24
   orígenes previos a cada ventana, calificados solo contra meses ya observados (sin fuga). Cuantil
   ⌈(n+1)·nivel⌉. Selector Conformal/Normal y tabla «Cobertura: nominal vs observada».
7. **Pulido móvil** de las 5 muestras anteriores (el café ya lo traía): menú en una sola línea (si no
   cabe, se desliza de lado; la acción principal va primero), WhatsApp circular bajo 40rem con aro
   donde el pie tiene el mismo color, y el espacio reservado pasa del `body` al pie.

## Por qué
Decisiones de Jalil del 2026-12-04 para revisar `/services`, `/samples` y las demos en la vista previa.

## Archivos
- `worker/index.ts`, `wrangler.jsonc`, `astro.config.mjs`, `src/lib/worker.test.ts`
- `src/lib/kpi-view.ts`, `src/lib/academia-polar.ts`, `src/lib/tierra-alta.ts`, `e2e/currency.spec.ts`
- `src/lib/pricing.ts`, `src/components/Price.astro`, `src/content/services/ai-visibility.yaml`, `src/lib/pricing.test.ts`
- `src/lib/rivera-ochoa-logic.ts`, `src/scripts/rivera-ochoa.ts`, `src/pages/es/muestras/rivera-ochoa/calculadora.astro`
- `src/lib/forecast.ts`, `src/lib/forecast-view.ts`, `src/i18n/demos.ts`, `src/views/demos/ForecastLab.astro`, `src/styles/demo-forecast.css`
- `src/styles/{tierra-alta,clinica-alba,grupo-basalto,rivera-ochoa,academia-polar}.css`, `e2e/mobile-polish.spec.ts`

## Cómo probarla
`npx vitest run` (172) · `npm run build` · `E2E_PORT=4455 npx playwright test` (381 + 13 omitidas por
proyecto). Ojo: `E2E_PORT`, no `PORT`; con el puerto por omisión Playwright reutiliza cualquier
servidor que ya esté en 4321.
