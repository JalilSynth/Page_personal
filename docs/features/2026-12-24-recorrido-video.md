---
feature: recorrido-video
fecha: 2026-12-24
estado: experimental
reutilizada: no
---
## Qué
El recorrido en video por mrjalil.com (youtu.be/d4d32IHgQ8c, 3:41, en inglés) en el inicio, entre la presentación y Quantum + AI, en los 5 idiomas. El canal @JalilSynth queda enlazado junto al video y con los perfiles del hero (ya estaba en el pie y en Contacto).

## Por qué
Quien llega ve en menos de cuatro minutos quién es Jalil y qué hay en el sitio. Va después del hero para no tapar el titular ni los botones, y antes de Quantum + AI porque el video los presenta todos.

## Archivos
- `src/components/YouTubeBox.astro`: portada servida desde el sitio y reproductor sin cookies al pulsar. Lo usan el recorrido y el video de Inkeleon.
- `src/components/TourVideo.astro`, `src/lib/youtube.ts`, `src/assets/recorrido.jpg`, `src/views/Home.astro` (CSP `frame-src`), `home.tour*` en `src/i18n/`

## Cómo cambiar el video
`TOUR_VIDEO` en `src/lib/youtube.ts`, la portada en `src/assets/recorrido.jpg` y la duración, que va en el título (`home.tour`) de los 5 idiomas.

## Cómo probarla
`npx playwright test e2e/recorrido.spec.ts e2e/inkeleon.spec.ts`.
