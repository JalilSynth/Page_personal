---
feature: actividades
fecha: 2026-12-25
estado: experimental
reutilizada: no
---
## Qué
Sección `/activities` (5 idiomas): las actividades en código de los reels educativos, agrupadas por serie.

## Por qué
Quien ve un reel puede repetir la idea con código. Plan: `docs/plans/2026-12-25-actividades.md`.

## Cómo sumar una actividad
1. Copia un YAML de `src/content/activities/` con otro nombre: el nombre del archivo es el ancla (`/activities#nombre`).
2. Llena `order`, `added` (el día en que se suma, para el carrusel de lo más reciente), `folder` (la carpeta en `jalilsynth-lab`, `serie/NN-nombre`), y `question` y `summary` en los 5 idiomas.
3. `reel` (con su portada vertical de 1080×1920 en `src/assets/activities/`) se agrega solo cuando el video ya es público en YouTube:
   este repositorio es público y el archivo lo revelaría.

## Cómo abrir su actividad
Cuando `activity.ipynb` y `solution.ipynb` ya abren desde `main` de `jalilsynth-lab`, agrega al YAML:
```yaml
ready: true
name: Nombre de la actividad   # en inglés, como el cuaderno
minutes: 10–15
task: { en: …, es: …, pt: …, fr: …, de: … }   # qué se hace, en una frase
```
Una serie nueva se agrega en `ACTIVITY_SERIES` (`src/lib/activities.ts`) y en `activities.series.*` de `src/i18n/`.

## Actividad que también se construye
`image` (vertical 4:5, en `src/assets/activities/`, con `alt` en los 5 idiomas) se muestra cuando no hay reel. `build: true` enlaza `BUILD.md`,
o `BUILD.es.md` en la página en español: los dos deben existir en la carpeta. La serie «Robótica» va primero, por decisión de Jalil (robot con orugas).

## Archivos
- `src/views/Activities.astro`, `src/components/ActivityCard.astro`, `src/lib/activities.ts`, `src/content.config.ts`
- `src/components/TourVideo.astro` (enlace en el inicio), `src/components/YouTubeBox.astro` (`vertical`, 9:16), `src/components/Header.astro` (menú más compacto: con 9 entradas el selector de idioma se caía de renglón)
- `src/lib/og.ts`, `src/lib/meta.ts`, `src/lib/llms.ts`, `wrangler.jsonc`

## Cómo probarla
`npx vitest run` y `npx playwright test e2e/activities.spec.ts`.
