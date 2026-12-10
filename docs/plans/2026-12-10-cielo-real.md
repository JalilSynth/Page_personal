# Plan: cielo real de la NASA como fondo del hero

- Fecha: 2026-12-10 · Rama propuesta: `cielo-real`
- Origen: encargo de Jalil en el chat (2026-12-10), sección «FONDO (cielo real)».
- Aprobación: Jalil por Telegram (2026-12-10, id 224): «Sí al plan del cielo real. Respuestas: 1a, 2a, 3b».
- Estado: **construido** en la rama `cielo-real`. No se fusiona sin vista previa con capturas y el sí de Jalil.

## Lo que hay hoy
- `src/lib/sky.ts` → `starCatalog()`: estrellas con semilla, distribuidas al azar en la pantalla (x, y en 0..1). No corresponden a ninguna dirección del cielo.
- `src/scene/hero.ts` (≈ líneas 489–524): esas estrellas son `Points` en `skyScene`, una capa **plana de pantalla** (cámara ortográfica) con parpadeo y estrellas variables. Encima van los sucesos del cielo (`skyEvents.ts`). La escena solar usa `pcam` (perspectiva) y gira con `camLon` para encuadrar a Júpiter.
- `HeroPoster.astro` (póster SVG sin WebGL) dibuja el mismo catálogo como círculos.
- No hay ninguna textura en el sitio. Chunk 3D: **139.6 KB gz de 140**.

## Fuente verificada (2026-12-10)
**Deep Star Maps 2020**, NASA/Goddard Scientific Visualization Studio, https://svs.gsfc.nasa.gov/4851 (el SVS se muda a science.nasa.gov el 2026-12-16; los enlaces viejos redirigirán).
- Catálogos: Hipparcos-2 (< mag 8), Tycho-2 (8–11.5), Gaia DR2 y huecos con UCAC3 y Yale BSC; 1.7 mil millones de estrellas. La Vía Láctea sale de esos mismos catálogos (no es una foto).
- Proyección: plate carrée (equirectangular 2:1) en ICRF/J2000, «centered at 0h right ascension, and r.a. increases to the left». Viene en EXR half-float lineal. **No hay versión en cubemap**: la hacemos nosotros.
- Archivo a usar: `starmap_2020_8k.exr` (124.5 MB; 8192 px ⇒ 2048 px por cara de 90°). Se guarda en `referencias/` (fuera de git).
- Licencia: el SVS dice «All of our content is in the public domain (unless otherwise noted)». Las reglas de medios de la NASA piden reconocer a la NASA como fuente, **no sugerir respaldo** de la NASA y **no usar su logo** (meatball/worm). Gaia DR2 pide crédito a ESA/Gaia/DPAC.
- Crédito exacto que pide la página:
  > NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC. Constellation figures based on those developed for the IAU by Alan MacRobert of Sky and Telescope magazine (Roger Sinnott and Rick Fienberg).

  No usamos las figuras de constelaciones (son otro archivo), pero copio la línea completa como la pide la página y agrego «Sin respaldo ni aprobación de la NASA».
- Antes de construir: leer la página de crédito de Gaia DR2 (enlazada desde la 4851) y las Media Usage Guidelines de la NASA, y anotar la fecha de revisión.

## Decisión técnica

### 1. Orientación física (ecuatorial → eclíptica → escena)
- Vector ecuatorial de (α, δ): `e = (cos δ cos α, cos δ sin α, sin δ)`.
- Eclíptica: rotación sobre el eje x (dirección del punto vernal) por ε = 23.4393° (J2000; IAU 2006 da 23.43928°): `x' = x`, `y' = y cos ε + z sin ε`, `z' = −y sin ε + z cos ε`.
- Escena: el plano de los planetas es XZ con +Y arriba, y `orbitAngle` pone la longitud λ en θ = −(λ − camLon). El paso eclíptica → escena se arma con la **misma** función que coloca los planetas (`orbits.ts`), para que una estrella con latitud β = 0 y longitud λ quede en la misma dirección que un planeta con esa longitud. Si `camLon` cambia, el cielo gira con él.
- El signo del polo norte de la eclíptica (+Y o −Y) sale de la prueba, no de una suposición: las órbitas se ven en sentido antihorario desde el polo norte de la eclíptica.
- Código nuevo: `src/lib/celestial.ts` (funciones puras, sin three.js). El script de build y la escena usan esa matriz.

**Pruebas (`celestial.test.ts`)**
- La matriz es ortonormal y tiene det = +1.
- Polo norte de la eclíptica (α 18h, δ +66.5607°) → β = +90°.
- Punto vernal (0, 0) → λ = 0, β = 0. Solsticio (α 6h, δ +ε) → λ = 90°, β = 0.
- Estrellas conocidas, con tolerancia de 0.1°: Régulo (λ ≈ 149.8°, β ≈ +0.5°), Espiga (λ ≈ 203.8°, β ≈ −2.1°), Polaris (β ≈ +66.1°) y el centro galáctico (α 266.40°, δ −28.94° → λ ≈ 266.8°, β ≈ −5.6°).
- Coherencia con la escena: un planeta con longitud λ y una estrella (λ, β = 0) dan el mismo azimut para cualquier `camLon`.
- La convención del mapa (0h al centro, α crece a la izquierda) se prueba con un EXR sintético de unos pocos píxeles en el script.

### 2. Bake fuera de línea: `scripts/sky/bake.py`
1. Lee el EXR (lineal). Para cada texel de cada cara: dirección en la escena → eclíptica → ecuatorial (α, δ) → píxel del mapa (u = 0.5 − α/2π, que vuelve a dar la vuelta; v = 0.5 − δ/π).
2. Muestreo que **conserva el flujo** (promedio de área en lineal, con supermuestreo 4×4): las estrellas débiles no desaparecen ni titilan con el aliasing.
3. Exposición baja + curva suave + sRGB + **dither** (8 bits en negros profundos hace bandas). Sin bloom.
4. Salidas: 6 caras de 1024 y 6 de 2048 → `toktx` (KTX-Software, Apache-2.0) en **ETC1S** con mipmaps → `public/sky/sky-1k.ktx2` y `sky-2k.ktx2`. Se suben los KTX2 y el script; el EXR no.
5. Vista estática: el mismo cielo proyectado con la cámara de la vista fija → `public/sky/still-{960,1920}.avif` y `.webp`.
6. Las herramientas (Python con OpenEXR/numpy y `toktx`) se anotan en `HERRAMIENTAS_gratuitas` con su licencia.

### 3. Escena 3D
- Se borra el catálogo con semilla y su shader (`Points`, parpadeo, variables) de `hero.ts`: en el espacio no hay parpadeo. Eso libera bytes del chunk 3D.
- Carga perezosa en un chunk aparte, `src/scene/skymap.ts` (`KTX2Loader` y la elección 1K/2K). Se pide **después del primer cuadro y en tiempo libre**. Mientras tanto queda el fondo oscuro de hoy, y el mapa entra con un fundido de 600 ms.
- 1K o 2K se elige por capacidad, no por agente de usuario: 2K si `min(ancho, alto) × dpr ≥ 1400`, `maxCubemapSize ≥ 2048` y no hay `saveData`. Si no, 1K.
- Se dibuja como `scene.background` (cubemap) en una pasada propia con `pcam`, **antes** de `skyScene`, para que los sucesos del cielo sigan encima. Se rota con `backgroundRotation` (three r187) con la matriz de §1 y `camLon`, y se ajusta con `backgroundIntensity`.
- Sin WebGL2, o si falla la carga del KTX2: se queda el fondo oscuro, sin error visible.

### 4. Póster y reduced-motion
- Vista fija (reduced-motion): usa `still-*.avif/webp` como textura plana detrás de la escena congelada. No baja el transcodificador ni el KTX2.
- Póster SVG (sin WebGL o sin JS): un `<picture>` (AVIF → WebP) debajo del SVG, que ya no dibuja estrellas. `starCatalog` se borra de `sky.ts` y de `HeroPoster.astro`. `rng` y las funciones de órbitas se quedan.

### 5. Legibilidad
- Peor caso: el centro galáctico (Sagitario) detrás de la placa o del texto.
- La exposición se fija para que el percentil 99.5 de luminancia del fondo, en el área del texto, deje **≥ 4.5:1** con el texto secundario más tenue y ≥ 3:1 con los textos grandes. Eso se mide sobre el canvas real, no a ojo.
- La placa de vidrio se revisa con el fondo nuevo (el desenfoque sobre estrellas reales puede aclararla).

## Presupuestos
| Qué | Límite |
|---|---|
| Chunk 3D principal | ≤ 150 KB gz (era 140; ver «Decisiones de Jalil, id 239») |
| Chunk `skymap` (cargador) | ≤ 25 KB gz, perezoso |
| Transcodificador Basis (`basis_transcoder.wasm` + `.js`) | ≈ 245 KB + 15 KB gz, perezoso y en caché inmutable. **No es textura; ver pregunta 2** |
| Texturas en móvil (`sky-1k.ktx2`; hoy no hay otras) | ≤ 3 MB en total; se espera ~1–1.5 MB |
| Texturas en escritorio (`sky-2k.ktx2`) | se espera ~3–5 MB, sin límite pedido (propongo ≤ 6 MB) |
| AVIF/WebP estático | ≤ 250 KB cada uno |
| LCP / CLS del inicio | no empeoran; Lighthouse móvil ≥ 0.90 de mediana (hoy 0.92) |

## Créditos y registro
- `docs/credits.md` (nuevo): fuente, URL, licencia, crédito literal, fecha de revisión y nota de no respaldo.
- Página de créditos del sitio (ver pregunta 1) en los 5 idiomas, con la línea de crédito literal en inglés.
- `Documents\HERRAMIENTAS_gratuitas\licencias.md`: fila «NASA SVS Deep Star Maps 2020 · dominio público (NASA) + crédito ESA/Gaia/DPAC · sí, comercial, sin logo ni respaldo».
- Ficha `docs/features/2026-12-xx-cielo-real.md` y una línea en `docs/CHANGELOG.md`.

## Criterios de aceptación
1. Vitest: las pruebas de §1 pasan; el resto sigue en verde.
2. e2e con viewport móvil: antes del primer cuadro no se pide ningún `.ktx2`, y después sale **un** `sky-1k.ktx2`. Total de texturas ≤ 3 MB.
3. e2e con reduced-motion: ni `.ktx2` ni `.wasm`; sale el AVIF. Sin WebGL: póster con `<picture>`.
4. e2e de contraste: se muestrean los píxeles del canvas detrás de cada bloque de texto del hero y todos dan ≥ 4.5:1 (o ≥ 3:1 si el texto es grande). axe sigue sin fallas.
5. Revisión visual: la Vía Láctea cruza la eclíptica en Sagitario y Géminis/Tauro (λ ≈ 266° y ≈ 86°), como en el cielo real. Se comprueba con una captura de depuración que marca esas direcciones.
6. `npm run build` sin errores ni warnings; chunk 3D ≤ 140 KB gz; la prueba de CLS del hero pasa en CI.
7. Vista previa en un Worker aparte para que Jalil la vea antes de fusionar. Push a `main` solo con su sí.

## Sub-fases
- **A** · `celestial.ts` + pruebas. Bake 1K y vista estática. Revisión de exposición con capturas.
- **B** · `skymap.ts`, carga perezosa, quitar las estrellas con semilla, presupuestos en e2e.
- **C** · póster y reduced-motion con AVIF/WebP, contraste, créditos, fichas.
- **D** · 2K de escritorio, Lighthouse, vista previa.

## Preguntas para Jalil
1. **Página de créditos.** a) `/credits` nueva para todo el sitio, en los 5 idiomas y enlazada desde el pie *(recomendada)*. b) Una sección en la página de créditos de las muestras que ya existe.
2. **Transcodificador KTX2 (~260 KB gz, perezoso).** a) Aceptarlo: las texturas ocupan ~4–8× menos memoria de GPU en móvil y carga una sola vez *(recomendada)*. b) Sin KTX2: caras en AVIF que decodifica el navegador. Baja menos JS, pero usa ~24 MB de GPU en 1K.
3. **Sucesos del cielo** (meteoros, satélites, cometas, novas). a) Se quedan encima del cielo real *(recomendada: son parte del diseño)*. b) Solo cometas y novas, que sí se verían desde el espacio. c) Se quitan.

## Respuestas de Jalil (2026-12-10)
1. **a**: `/credits` en los 5 idiomas, enlazada desde el pie. Ahí van NASA SVS, ESA/Gaia/DPAC, las texturas de los planetas y los demás créditos del sitio. Sin logo de la NASA ni nada que sugiera respaldo.
2. **a**: el lector KTX2 se comparte con las texturas de los planetas (hero-realista). Se carga solo al iniciar la escena 3D, después del LCP. Nunca con reduced-motion ni en el póster sin WebGL. El cierre reporta el peso real (JS + wasm).
3. **b**: quedan cometas y novas; se quitan meteoros y satélites. Las novas, raras y sobre estrellas reales del mapa.

## Actualización 2026-12-10 (construcción)
Cambios respecto a lo propuesto, con su razón:
- **Lector KTX2 propio en lugar del `KTX2Loader` de three.** El loader importa ~47 clases y constantes de three que el bundler sube al chunk 3D principal (+2.3 KB gz → 145 KB, fuera del límite). El propio (`src/scene/ktx2.ts` + worker) usa el mismo transcodificador y las mismas prioridades de formato, y solo necesita `Texture`. Chunk 3D: 143 009 B (139.7 KB).
- **Worker servido desde el sitio**, no desde `blob:`: la CSP solo suma `'wasm-unsafe-eval'` (sin `worker-src blob:`).
- **WebP en lugar de AVIF** para la vista fija y el póster: en estos campos de estrellas WebP pesó menos en todos los tamaños.
- **El sRGB se decodifica en el shader** (texturas en NoColorSpace): así no dependen de las variantes sRGB de los formatos comprimidos.
- **Exposición**: `SKY_GAIN` = 0.45 en lineal sobre `--color-bg`. Las pruebas de contraste pasan en escritorio y móvil con la vista fija; falta medir la escena animada cuando exista el KTX2.
- **Bloqueo**: el permiso de la laptop negó `npm install -D ktx2-encoder` (MIT; encoder WASM de Basis Universal, Apache-2.0) y también correr ese encoder desde una copia temporal. KTX-Software no está en winget y su instalador pide administrador. Falta que Jalil decida: (a) aprobar la devDependency, o (b) instalar KTX-Software 4.4.2. `scripts/sky/encode.mjs` ya está listo para (a).

## Actualización 2026-12-10 (KTX2)
- Jalil aprobó la opción (a) por Telegram (id 235) e instaló `ktx2-encoder` 0.6.0 exacto como devDependency. Solo lo usa `scripts/sky/encode.mjs`; una prueba e2e comprueba que no entra a `dist/`.
- ETC1S calidad 255: 1K = 1.1 MB en un archivo; 2K = 4.6 MB en 6 archivos (una cara cada uno: el encoder WASM no pasa de 12.6 Mpix por archivo). UASTC se descartó (5.3 MB solo en 1K).
- El lector prefiere BC1 sobre BC7 para ETC1S: la mitad de memoria de GPU.
- Pruebas nuevas: el lector contra una textura de referencia; la CSP con `'wasm-unsafe-eval'` y sin `'unsafe-eval'`; el encoder fuera del bundle.
- Antes de hero-realista: propuesta para liberar ≥ 10 KB del chunk 3D (stubs de WebXR, PMREM/entornos, sombras y morph targets en `WebGLRenderer`: ~11.7 KB gz medidos). Espera decisión de Jalil.

## Decisiones de Jalil (Telegram, 2026-12-10, id 239)
- **Tope del chunk 3D: 150 KB gz** (antes 140). Decisión de Jalil, no del agente. Los stubs de `WebGLRenderer` (WebXR, PMREM/entornos, sombras y morph targets: ~11.7 KB gz medidos) **no se hacen**: quedan como plan B si el chunk vuelve a acercarse al tope. Prueba: `e2e/hero.spec.ts` (gzip nivel 9; hoy 141.3 KB).
- **2K en escritorio solo si lo justifica la pantalla** y no hay Save-Data: ancho CSS × DPR (topado en 2) ≥ 1280 px físicos. Si no, el cubo de 1K. Regla en `src/scene/skymap.ts` (`wants2k`), con pruebas unitarias y e2e.
- **Vista previa** en un Worker aparte `personal-preview` (`wrangler.preview.jsonc`, `worker/preview.ts`): solo workers.dev, sin routes ni custom domains, `X-Robots-Tag: noindex, nofollow` en todo y `/api/*` apagado. Antes de desplegar hay que verificar que mrjalil.com sigue en el Worker `personal`. Se borra con `wrangler delete` cuando Jalil apruebe o descarte.
