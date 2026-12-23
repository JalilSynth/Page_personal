---
feature: demos-datos-v2
fecha: 2026-12-23
estado: viable
reutilizada: no
---
## Qué
Rediseño de las dos demos de datos, que seguían como en su primera versión (2026-12-03), y ajuste de ancho en dos muestras de la misma tanda.
- **Laboratorio de pronóstico**: el origen parte la pantalla en lo que el modelo ve y lo que aún no puede ver. Se arrastra en la gráfica, con el deslizador o con «Recorrer el tiempo». Nuevo «Ventana por ventana» con el WAPE de cada origen del backtest.
- **Casa Pomelo**: filtros fijos arriba, cifras con minigráfica de 12 meses y un pomelo cuyos gajos miden la parte de las ventas de cada canal (tocar uno deja solo ese canal).
- **Tierra Alta y Clínica Alba**: el contenido usa todo el ancho y «Qué incluye este sitio» pasa al cierre, como en las demás muestras.

## Por qué
Jalil pidió actualizar los sitios de la tanda de forecasting que se veían viejos.

## Cómo
- Los datos, modelos y métricas no cambian: mismas semillas y mismas cifras. Lo nuevo en `src/lib/` es dibujo, más `monthlySeries` en `kpi-data.ts`.
- La gráfica de pronóstico interpola sus números (`lerpGeom`) y siempre parte de lo que se ve, así que arrastrar no brinca. Con «reducir movimiento» cambia sin transición.
- Los gajos son un atajo con puntero de los filtros, que cubren teclado y lector de pantalla; las mismas cifras están en la tabla de canales.
- Colores de los canales validados para daltonismo; siempre van con su nombre.
- Fuentes OFL nuevas: Schibsted Grotesk y Bricolage Grotesque (en `/samples/credits`).

## Archivos
- `src/views/demos/{ForecastLab,KpiDashboard}.astro`, `src/styles/demo-{forecast,kpi}.css`, `src/layouts/Demo.astro`
- `src/lib/{forecast-view,kpi-view,kpi-data}.ts`, `src/scripts/{forecast-lab,kpi-dashboard}.ts`
- `src/i18n/demos.ts` y `src/i18n/locales/{pt,fr,de}.ts`
- `src/styles/{tierra-alta,clinica-alba}.css`

## Cómo probarla
`npm test`, `npm run build`, `npx playwright test e2e/demos.spec.ts`. Local: `/es/demos/forecast-lab` y `/es/demos/kpi-dashboard`.
