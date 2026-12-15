---
feature: hero-foto-og-v2
fecha: 2026-12-15
estado: viable
reutilizada: no
---
## Qué
Cambios pedidos por Jalil el 2026-12-15:
1. El botón «Ocultar controles» del panel de la escena es rojo (`--color-error`, relleno al pasar el cursor).
2. El placeholder del hero (lo que se ve mientras carga three.js; en móvil hasta ~4 s) es una foto fija de la
   escena 3D actual, en vez del póster calculado en 2D (`hero-poster.ts`, retirado), que se había quedado atrás
   del estilo de la escena (Júpiter de caricatura, sin protuberancias). Se funde 600 ms mientras entra el canvas.
3. Las tarjetas para redes (og:image) usan esa misma foto de fondo, en JPEG (~60 KB) y en una URL nueva
   (`/og/v2/<clave>.jpg`), para que WhatsApp, Facebook, etc. no reusen la imagen vieja que tenían guardada.
4. «¿Qué es real aquí?» lleva el mismo botón rojo de cerrar dentro del panel («Cerrar», en los 5 idiomas). Los dos
   botones usan `data-pop-close` (hero-boot.ts cierra su `<details>` y devuelve el foco al resumen); sin JS no se muestran.
## Por qué
La vista previa de WhatsApp mostraba el diseño viejo (órbitas dibujadas) y el placeholder no se parecía a la escena.
## Archivos
- `scripts/hero-still.mjs`: saca las fotos de la escena real (build + `astro preview`; en dev el lector KTX2 no carga).
- `public/hero/v1/scene-{1920,2880}.webp` (escritorio), `scene-m-{860,1290}.webp` (móvil), `src/assets/og-scene.jpg` (OG).
- `src/lib/hero-still.ts` (carpeta/versión), `src/components/HeroPoster.astro`, `src/scripts/hero-boot.ts`, `src/views/Home.astro`.
- `src/lib/og.ts` (`ogUrl` v2 + `ogType`), `src/lib/og-render.ts`, `src/lib/og-assets.ts`, `src/pages/og/v2/[...card].jpg.ts`, layouts.
- `public/_headers`: `/hero/v1/*` inmutable.
## Límites
- La foto es de una fecha y un tamaño de ventana (1920×819 y 430×440): no coincide al píxel con el primer cuadro
  (por eso se funde). Con `object-position: 68% 33%` el Sol cae cerca de donde lo pone la escena entre 1280 y 1920 px.
- Para actualizarla: `npm run build && npx astro preview --port 4321` y `node scripts/hero-still.mjs v2`
  (en la nube con `CHROMIUM_PATH=/opt/pw-browsers/chromium`); luego `HERO_STILL = '/hero/v2'` y `/hero/v2/*` en `_headers`.
- WhatsApp guarda la vista previa por enlace: un chat donde ya se compartió puede seguir mostrando la vieja; los
  envíos nuevos piden la imagen nueva.
## Cómo probarla
`npx vitest run src/lib/og.test.ts` y `npx playwright test e2e/hero.spec.ts e2e/sky.spec.ts e2e/seo.spec.ts`.
