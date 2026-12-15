---
feature: inmuebles-dinamicos
fecha: 2026-12-12
estado: experimental
reutilizada: no
---
## Qué
Servicio nuevo «Inmuebles dinámicos»: ficha `/services/inmuebles-dinamicos` (5 idiomas) y demo
`/demos/inmuebles-dinamicos` (5 idiomas) con el recorrido 3D del prototipo (plano DXF → Blender → Three.js).
Vitrina + demo: sin precios, pagos ni carga de planos; el contacto usa el flujo de siempre
(`/contact?service=inmuebles-dinamicos`).

## Por qué
Pedido de Jalil: mostrar el servicio a arquitectos, interioristas e inmobiliarias con la demo dentro del sitio.
Fuente del prototipo: `D:\Inmuebles dinamicos\` (contexto.md, `prototipo/visor/index.html`, `prototipo/salida_swiss/`).

## Decisiones
- **Ficha propia, fuera de la colección `services`**: el esquema exige paquetes con precio y métrica; inventar
  cualquiera de los dos está prohibido. La tarjeta destacada en `/services` va sin encabezado (no cambia el
  esquema de h2 por división ni el conteo de `article h3 a` que revisa `e2e/services.spec.ts`).
- **Inicio sin tarjeta**: el inicio solo destaca proyectos; meter un servicio ahí lo amontonaba.
- **Demo sin CDN**: el visor se porta a `src/scene/inmuebles-visor.ts` (three r187 del sitio). Importa de
  `three/src/Three.js`; un plugin de Vite en `astro.config.mjs` (`inmueblesThree`) hace que los addons que usa
  (GLTFLoader, PointerLockControls, OrbitControls, RoomEnvironment, BufferGeometryUtils) resuelvan `'three'` a la
  misma copia, para no meter dos three.js. El chunk comparte `WebGLRenderer-*.js` con las escenas de las muestras.
- **Recursos como archivos** en `public/inmuebles/v1/` (carpeta con versión, caché inmutable en `_headers`), no el
  HTML de 6.8 MB con base64. Los genera `scripts/inmuebles-assets.mjs` desde `salida_swiss` (que no se toca).
- **Compresión del GLB** (gltf-transform 4.5.1 + meshoptimizer del repo; el decodificador meshopt de three ya se
  usa en el sitio): meshopt (EXT_meshopt_compression), normales cuantizadas (KHR_mesh_quantization), texturas
  JPEG → WebP q90 a la misma resolución. Sin cuantizar posiciones (movería el origen de los nodos y las puertas
  dejarían de girar en la bisagra) ni UV (metería KHR_texture_transform, que el lightmap no lleva); sin
  dedup/prune/weld para que los nombres de nodos que lee el visor sigan iguales (verificado: 28 nodos idénticos
  en nombre, traslación y rotación; gltf-validator 0 errores).
- **CSP**: no hizo falta tocarla ni dar cabeceras propias a la demo. La meta de Astro solo fija `script-src`
  (con `'wasm-unsafe-eval'`, que necesita el decodificador meshopt) y `style-src` con hashes; el JS es
  empaquetado (`'self'`), sin `style=""` en línea (solo CSSOM), sin `innerHTML`. Las imágenes de GLTFLoader salen
  por `blob:` y `fetch`, que la política no restringe. `frame-ancestors 'none'` de `_headers` impide un iframe de la
  demo en la ficha: por eso la ficha usa póster + botón (el iframe era opcional).
- **Táctil** (pedido explícito de Jalil): Pointer Events con un `pointerId` por dedo. Joystick visible abajo a
  la izquierda para caminar y arrastre en el resto de la pantalla para mirar, los dos a la vez; botón de acción
  (equivale a E) que aparece con algo enfrente; botones de velocidad y Día/Noche que actúan en `pointerup` sin
  cortar los otros gestos. Arranca caminando; la maqueta (OrbitControls) sigue en el menú, que va plegado en
  táctil. `touch-action: none` solo en el lienzo, la capa táctil y sus botones; el menú desplaza en vertical.
- `?vista=x,y,giro` (metros de Blender y radianes) arranca en un punto: para enlazar a un cuarto y para e2e.
  El estado para pruebas va en `data-*` del contenedor (`state`, `mode`, `touch`, `speed`, `day`, `target`,
  `cam-x`, `cam-z`, `yaw`).

## Tamaños
| Recurso | Antes | Después |
|---|---|---|
| modelo.glb | 4,161.5 KB | 2,617.0 KB |
| lightmaps (7 JPEG, mozjpeg q88, mismas dimensiones) | 809.0 KB | 614.6 KB |
| recorrido.json | 4.2 KB | 4.2 KB |
| **Total de la demo (datos)** | 4,974.7 KB (6.8 MB en el HTML base64) | **3,235.7 KB** |
| JS de la demo (gzip) | three@0.170 de jsDelivr | arranque 1.9 KB + visor 35.5 KB + meshopt 7.1 KB + núcleo three compartido 135 KB |
| Póster (render 1280×720 PNG, 1,010 KB) | — | AVIF 5.6 / 8.4 / 11.6 KB (640/960/1280 w), WebP de respaldo |

## Atribución
Swiss Dwellings (Archilyse AG, DOI 10.5281/zenodo.7070952, CC BY 4.0, modificado) y muebles de Poly Haven (CC0):
en la ficha, en la demo (menú, pantalla de carga y pie), en `/credits` y en `docs/credits.md`.

## Archivos
- `src/views/InmueblesDinamicos.astro`, `src/pages/{,es/,[lang]/}services/inmuebles-dinamicos.astro`
- `src/views/demos/InmueblesDemo.astro`, `src/pages/{,es/,[lang]/}demos/inmuebles-dinamicos/index.astro`
- `src/scene/inmuebles-visor.ts`, `src/scripts/inmuebles-demo.ts`, `src/lib/inmuebles-visor.ts` (+ `.test.ts`)
- `src/styles/inmuebles-demo.css`, `src/i18n/inmuebles.ts`
- `src/assets/inmuebles/sala-comedor.png`, `public/inmuebles/v1/*`, `public/og/inmuebles-dinamicos.png`
- `scripts/inmuebles-assets.mjs`
- Cambios: `astro.config.mjs` (plugin), `src/layouts/Base.astro` (`image`, `graphExtra`), `src/lib/jsonld.ts`
  (`service()`), `src/views/Services.astro` (tarjeta), `src/views/Credits.astro` (2 filas),
  `src/pages/llms-full.txt.ts`, `public/_headers` (caché de `/inmuebles/v1/*`), `docs/credits.md`
- `e2e/inmuebles-dinamicos.spec.ts`

## Cómo probarla
```
node scripts/inmuebles-assets.mjs --src "D:/Inmuebles dinamicos/prototipo/salida_swiss"   # solo si cambia el modelo
npx vitest run src/lib/inmuebles-visor.test.ts
npx astro build && npx playwright test e2e/inmuebles-dinamicos.spec.ts
```
Lighthouse móvil (3 corridas, `astro preview`, la ficha en español): rendimiento 71 / 69 / 71, accesibilidad 100,
buenas prácticas 100, SEO 100; LCP ~0.98 s, CLS 0. El TBT (2.8–5.8 s) viene del fondo 3D del sitio
(`backdrop-*.js`), no de la ficha: `/es/services/forecasting` da 71 en la misma máquina.

## v2 (2026-12-15)
Modelo nuevo de `salida_swiss` (muebles a la medida, cuadros, TV, exterior). Recursos en `public/inmuebles/v2/`
(v1 borrada; caché inmutable en `_headers`). Lo nuevo en el visor (port de `prototipo/visor/index.html`):
- `recorrido.exterior` (inicio, terreno, farolas, vistas): menú «Exterior» con «Caminar afuera» (a pie desde la
  reja), «Ver la casa por fuera» (OrbitControls sin bajar del horizonte) y un botón por vista (`views_` traduce
  los nombres). Modo nuevo `data-mode="exterior"`; la azotea se oculta en la maqueta, como el techo.
- Cielo equirectangular de día (`cielo.jpg`, Poly Haven CC0; el ImageBitmap se voltea al decodificar), niebla,
  sombra del sol que cubre todo el terreno (2048 en táctil, 4096 en PC) y farola que se enciende de noche.
- Colisiones también contra cerca y árboles, y sin salir del terreno.
- Póster de redes con el render de la fachada (PNG con paleta).

| Recurso | v1 | v2 |
|---|---|---|
| modelo.glb (meshopt + WebP) | 2,617 KB | 5,031 KB (de 9,009 KB) |
| lightmaps (7 → 17) | 615 KB | 1,589 KB |
| cielo.jpg | — | 78 KB |
| **Total** | 3,236 KB | **6,704 KB** |

Lo que más pesa del GLB son los árboles (22 mil triángulos sin soldar) y la farola: bajarles polígonos en
el prototipo es lo siguiente si se quiere aligerar.

## Pendiente
- Cuando un modelo nuevo cambie, subir la carpeta a `/inmuebles/v2/` (caché inmutable).
- El mobiliario y la cámara inicial vienen del prototipo; no se tocaron.
