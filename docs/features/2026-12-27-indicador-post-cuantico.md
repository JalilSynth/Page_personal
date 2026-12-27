---
feature: indicador-post-cuantico
fecha: 2026-12-27
estado: experimental
reutilizada: no
---
## Qué
Indicador en vivo en `/quantum-ai` (5 idiomas): dice si la conexión del visitante usa intercambio de llaves post-cuántico, y debajo qué protege y qué no en este sitio.

## Por qué
Jalil pidió proteger el sitio para un mundo post-cuántico. El cifrado ya lo da Cloudflare; el indicador lo hace visible con un dato de cada visita y con sus límites.

## Cómo funciona
- Lee `/cdn-cgi/trace`, que responde el borde de Cloudflare. No está en `run_worker_first`, así que no debería contar en la cuota diaria del Worker.
- Solo usa `kex` y `tls`. No guarda ni manda nada.
- Sin dato (sin red, otro servidor, `npm run dev`) dice que no pudo comprobarlo. Nunca supone un «sí».

## Cuándo cambiar los textos
Cuando el certificado del sitio use firmas post-cuánticas, `pqc.cert.*` deja de ser cierto.

## Archivos
- `src/components/PqcCheck.astro`, `src/scripts/pqc-check.ts`, `src/lib/pqc.ts`, `src/views/Quantum.astro`
- Textos `pqc.*` en `src/i18n/ui.ts` y `src/i18n/locales/`

## Cómo probarla
`npx vitest run src/lib/pqc.test.ts` y `npx playwright test e2e/quantum.spec.ts`.
