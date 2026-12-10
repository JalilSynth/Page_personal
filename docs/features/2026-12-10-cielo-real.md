---
feature: cielo-real
fecha: 2026-12-10
estado: experimental
reutilizada: no
---
## Qué
El fondo del hero es el cielo real: los Deep Star Maps 2020 de la NASA (Goddard SVS), girados del marco ecuatorial al eclíptico para que la Vía Láctea quede donde de verdad está respecto al plano de los planetas. Es tenue (sin bloom) y gira con la cámara (`camLon`), igual que los planetas. Plan: `docs/plans/2026-12-10-cielo-real.md`. Créditos: `docs/credits.md` y `/credits` (5 idiomas, enlazada desde el pie).

## Por qué
Las estrellas eran un catálogo con semilla, al azar en la pantalla: no correspondían a ninguna dirección del cielo.

## Cómo funciona
- **Orientación** (`src/lib/celestial.ts`): ecuatorial → eclíptica con una rotación sobre x por ε = 23.4392794° (IAU 2006). Eclíptica → escena con la misma convención de `orbitAngle` (θ = −(λ − camLon), x = sin θ, z = cos θ). El polo norte de la eclíptica es −Y porque la cámara mira desde el sur. Es una rotación propia (det = +1): el cielo no sale en espejo.
- **Bake** (`scripts/sky/bake.py`, fuera de línea): lee el EXR con ffmpeg y muestrea en lineal con supermuestreo (3×3 en 1K, 2×2 en 2K), así el flujo de las estrellas se conserva. Saca las 6 caras del cubemap en el marco eclíptico con la convención de OpenGL, sRGB 8 bits con dither triangular ±1 LSB. También el equirectangular eclíptico para la vista fija (WebP q50) y la vista de la cámara inicial para el póster (WebP q70, con fondo y ganancia 0.45 horneados).
- **KTX2** (`scripts/sky/encode.mjs`): las caras van a KTX2 ETC1S (calidad 255) con mipmaps, con el encoder WASM de Basis Universal que trae la devDependency `ktx2-encoder` 0.6.0 (aprobada por Jalil el 2026-12-10; no entra al sitio, lo comprueba `e2e/sky.spec.ts`). 1K: un cubemap en un archivo. 2K: una cara por archivo (`sky-2k-0..5.ktx2`), porque el encoder WASM no pasa de 12.6 Mpix por archivo y el cubo son 25 Mpix. UASTC se descartó: 5.3 MB solo en 1K.
- **Escena** (`src/scene/skymap.ts`, chunk perezoso): un triángulo de pantalla completa en su propia pasada, antes de los sucesos del cielo. Rayo de vista = `invProj` → rotación de la cámara → `transpose(eclipticToScene(camLon))`. El shader decodifica el sRGB y suma `uBg + 0.45 · cielo` en lineal, con dither de ±½ LSB a la salida. El cubemap entra con un fundido de 600 ms.
- **Carga**: se pide después del primer cuadro de la escena, en `requestIdleCallback` (el LCP ya pasó). 1K si el canvas mide menos de 640 px, 2K en los demás.
- **Lector KTX2 propio** (`src/scene/ktx2.ts` + `ktx2.worker.ts`, `src/lib/ktx2-format.ts`): mismo transcodificador de three r187 (`public/vendor/basis-r187/`) y mismas prioridades de formato que el `KTX2Loader`. No se usa el `KTX2Loader` porque importa ~47 clases y constantes de three que el bundler sube al chunk 3D principal: +2.3 KB gz, con el chunk al tope. El lector propio solo usa `Texture`. El worker es un archivo del sitio, sin `blob:`. Queda listo para las texturas de los planetas (hero-realista). Una desviación de three: con ETC1S prefiere BC1 sobre BC7 en escritorio (misma calidad visible, mitad de memoria de GPU: ~17 MB en lugar de ~33 MB para el cubo de 2K). Una prueba e2e transcodifica una textura de referencia (`e2e/fixtures/ktx2-ref-cube.ktx2`) y revisa colores, orden de caras, orientación y mipmaps.
- **Vista fija (reduced-motion)**: el mismo shader con el equirectangular WebP (2048 en pantallas chicas, 4096 en las demás). No baja el lector KTX2 ni el WASM.
- **Póster sin WebGL**: `<image>` con `poster-1920.webp` dentro del SVG, en lugar de las 150 estrellas con semilla.
- **Sucesos del cielo**: quedan cometas, novas y supernovas; se quitaron meteoros, bólidos y satélites (desde 2.7 UA no existen). Las novas salen sobre una de 20 estrellas brillantes reales que esté en el marco (`BRIGHT_STARS`) y la siguen si la cámara se mueve.
- **CSP**: `script-src` suma `'wasm-unsafe-eval'` (solo compilar WebAssembly; no habilita `eval` de JS). No hizo falta `worker-src blob:`.
- **Caché**: `/sky/v1/*` y `/vendor/basis-r187/*` inmutables (`public/_headers`); si cambia un archivo, cambia la carpeta.

## Pesos (build del 2026-12-10, gzip -6)
- Chunk 3D inicial: `hero` 141 878 B + `orbits` 1 131 B = **143 009 B (139.7 KB de 140)**. Antes: 142 988 B.
- Perezosos: `skymap` ~1.6 KB, `ktx2` 0.7 KB, `ktx2.worker` 1.1 KB.
- Transcodificador (solo escena animada): `basis_transcoder.wasm` 527 KB (245 KB gz) + `.js` 57 KB (15 KB gz).
- Texturas: `still-eq-2048.webp` 62 KB, `still-eq-4096.webp` 240 KB, `poster-1920.webp` 24 KB. KTX2: `sky-1k.ktx2` 1.1 MB (móvil; límite 3 MB); `sky-2k-0..5.ktx2` 4.6 MB en total (escritorio). Caché inmutable en `/sky/v1/`.
- WebP y no AVIF: en estos campos de estrellas WebP pesó menos en todos los tamaños (4096: WebP 368 KB contra AVIF 427 KB, a calidad comparable).

## Estado
- Hecho y probado: orientación, bake, vista fija, póster, sucesos, `/credits`, CSP, lector KTX2, cubemap KTX2 en móvil y escritorio. Capturas de la escena animada revisadas.
- Pruebas del hero (`e2e/hero.spec.ts`): bloquean los KTX2 del cielo. Con SwiftShader y varios navegadores a la vez, subir el cubemap saturaba la CPU y rompía las pruebas de etiquetas. El cielo se prueba aparte en `e2e/sky.spec.ts`, con tiempos holgados.
- Escritorio: las caras de 2K solo con ancho CSS × DPR ≥ 1280 px físicos y sin Save-Data; si no, el cubo de 1K (`wants2k` en `src/scene/skymap.ts`).
- Tope del chunk 3D subido a 150 KB gz por Jalil (hoy 141.3 KB; prueba en `e2e/hero.spec.ts`).
- Vista previa: Worker aparte `personal-preview` (`wrangler.preview.jsonc`), solo workers.dev, noindex y sin API.
- Pendiente: desplegar la vista previa (falta verificar el dominio) y el visto bueno de Jalil antes de fusionar.

## Archivos
- `src/lib/celestial.ts`, `src/lib/ktx2-format.ts` (nuevos, con pruebas)
- `src/scene/skymap.ts`, `src/scene/ktx2.ts`, `src/scene/ktx2.worker.ts` (nuevos), `src/scene/hero.ts`
- `src/lib/skyEvents.ts`, `src/lib/sky.ts` (sin `starCatalog`), `src/components/HeroPoster.astro`, `src/views/Home.astro`
- `src/views/Credits.astro`, `src/pages/credits.astro`, `src/pages/es/credits.astro`, `src/pages/[lang]/credits.astro`, `src/components/Footer.astro`, `src/i18n/*`
- `scripts/sky/bake.py`, `scripts/sky/test_bake.py`, `scripts/sky/encode.mjs`
- `public/sky/v1/*`, `public/vendor/basis-r187/*` (con `NOTICE.txt`), `public/_headers`, `astro.config.mjs`, `tsconfig.json`

## Cómo probarla
- `npx vitest run src/lib/celestial.test.ts src/lib/ktx2-format.test.ts`: rotación (Régulo, Espiga, Sirio, Polaris, centro galáctico, polo de la eclíptica, coherencia con las órbitas) y formatos.
- `python -m unittest scripts/sky/test_bake.py` (con numpy y Pillow): convención del mapa con un mapa sintético, caras del cubo de ida y vuelta, rotación y dither.
- `npx playwright test e2e/sky.spec.ts`: carga perezosa, presupuesto de texturas, vista fija sin KTX2, póster sin WebGL, contraste AA medido sobre la captura y créditos en 5 idiomas.
- Regenerar las texturas: ver el encabezado de `scripts/sky/bake.py` (`--camlon` = `posterCam(fecha)` de `src/lib/poster.ts`; el 2026-12-10 dio 334.11°).
