---
feature: quantum-ai
fecha: 2026-12-24
estado: experimental
reutilizada: no
---
## Qué
Sección `/quantum-ai` (5 idiomas) y nuevo enfoque de todo el sitio: titular, bio, orden del inicio, metadatos, OG y CV.

## Por qué
Que quien contrata para cómputo cuántico, migración post-cuántica o evaluación de IA vea primero ese trabajo. Plan: `docs/plans/2026-12-24-quantum-ai.md`.

## Cómo sumar un proyecto
1. Copia `src/content/projects/proofgap-mlkem.yaml` con otro nombre: el nombre del archivo es el ancla (`/quantum-ai#nombre`).
2. Llena `quantum`: `group` (`pqc`, `qml` o `research`), `question`, `value` y `metric` (juntos, o ninguno), `result` y `limits`, en los 5 idiomas.
3. Pon la gráfica en `src/assets/quantum/` y agrégala en `figures` con su `alt`.
4. `added` es el día en que se suma (carrusel de lo más reciente). `order` decide el lugar dentro del grupo. Un grupo sin proyectos no aparece.
5. Suma el ancla en `e2e/quantum.spec.ts`.

## Archivos
- `src/views/Quantum.astro`, `src/components/QuantumCard.astro`, `src/components/QuantumFeature.astro`, `src/lib/quantum.ts`
- `src/content.config.ts` (`quantum`, `home`, `short`), `src/content/projects/*.yaml`, `src/assets/quantum/`
- `src/lib/experience.ts`: años completos de Python calculados en el build. Suben en el primer deploy después del aniversario.
- `src/lib/og.ts` y `src/pages/og/v3/`, `src/lib/jsonld.ts`, `src/lib/llms.ts`, `wrangler.jsonc`
- `public/cv/*.pdf`: son estáticos, así que los años de Python ahí se cambian al volver a generarlos.

## Cómo probarla
`npx vitest run` y `npx playwright test e2e/quantum.spec.ts e2e/home-venta.spec.ts e2e/seo.spec.ts`.
