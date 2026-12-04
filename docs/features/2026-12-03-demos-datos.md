---
feature: demos-datos
fecha: 2026-12-03
estado: viable
reutilizada: no   # la biblioteca de features está vacía
---
## Qué
Fase S2 del plan de servicios: dos demos de la división Datos y la figura Anatomy.
- `/demos/kpi-dashboard` (y `/es/...`): panel de la tienda ficticia Casa Pomelo (ingresos, CAC, ROAS, retención por cohorte), filtros de periodo y canal.
- `/demos/forecast-lab` (y `/es/...`): demanda sintética, naive estacional vs Holt-Winters aditivo, intervalos 80/95 %, backtesting con origen, horizonte y ventanas que mueve la persona; WAPE, MASE, cobertura y comparación con la línea base.
- Figura «máquina de pronóstico» en `/services` (SVG, tema UNSC, flujo animado solo sin `prefers-reduced-motion`).
- Las fichas `dashboards-kpi` y `forecasting` llevan el campo `demo`; la sección «Míralo funcionando» ya aparece.

## Por qué
Mostrar el entregable con datos sintéticos y el número que se rastrea (WAPE y cobertura, como dice la ficha `forecasting`).

## Cómo
- Datos y fórmulas en `src/lib/` sin DOM: `prng.ts`, `kpi-data.ts` (semilla 20261130, 24 meses, 4 canales), `forecast.ts` (semilla 20261203, 72 meses). Concesiones declaradas en los comentarios: rejilla gruesa de (α, β, γ), intervalos normales con la varianza de ETS(A,A,A), no conformales.
- Dibujo: `kpi-view.ts` y `forecast-view.ts` devuelven HTML/SVG como texto; se usan en el build (HTML inicial) y en el navegador. Sin librerías de gráficas, sin `style=` (CSP): todo es clases y atributos SVG.
- Identidad propia por demo: `src/layouts/Demo.astro` (sin cromo UNSC) y `src/styles/demo-{shell,kpi,forecast}.css`, tipografía del sistema. Banner «Demo — built by Jalil» (es: «Demo — hecha por Jalil») con enlace a la ficha.
- Accesibilidad: tablas alternativas, resumen en `role=status`, deslizador nativo para inspeccionar, regiones desplazables enfocables, estados no solo por color.
- Chunks: cada demo en su chunk perezoso (KPI 4.8 KB gz, forecast 3.9 KB gz, compartido 0.7 KB). El chunk del hero no cambió: 140 760 B gz (137.46 KB).
- Revisado en `.sr-only`: `left:0; top:0` evita que un texto oculto largo ensanche la página en móvil.

## Archivos
- `src/lib/{prng,chart,text,kpi-data,kpi-view,forecast,forecast-view}.ts` y sus `.test.ts`
- `src/i18n/demos.ts`, `src/layouts/Demo.astro`, `src/styles/demo-*.css`
- `src/views/demos/`, `src/pages/demos/`, `src/pages/es/demos/`, `src/scripts/{kpi-dashboard,forecast-lab}.ts`
- `src/components/AnatomyForecast.astro`, `src/views/{Services,Service}.astro`, `src/content/services/{forecasting,dashboards-kpi}.yaml`
- `e2e/demos.spec.ts`, `docs/audits/2026-12-03-critique-demos-datos.md`

## Decisiones y pendientes
- La cobertura real queda bajo el 80 % nominal; la demo lo muestra. Jalil decide si se calibra (conformal) o se deja como está.
- Banner en español traducido («hecha por Jalil»); el plan solo da el texto en inglés.
- Las demos usan `href(lang, ...)`; la plantilla de servicio ahora enlaza a `/es/demos/...` en español.
- Casa Pomelo y Coffee SKU son inventos marcados como sintéticos; sin clientes ni testimonios.

## Cómo probarla
`npm test`, `npm run build`, `npm run e2e`, `npx impeccable@4.12.0 detect --github src/`. Local: `npm run dev` y abrir `/demos/kpi-dashboard` y `/demos/forecast-lab`.
