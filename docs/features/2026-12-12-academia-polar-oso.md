---
feature: academia-polar-oso
fecha: 2026-12-12
estado: experimental   # e2e escritos pero sin correr (los corre Jalil); pasa a viable cuando pasen
reutilizada: no        # arranque diferido como rivera-ochoa (alPrimerGesto); comparte renderer con academia-polar-3d
---
## Qué
El osito del hero de Academia Polar (`/es/muestras/academia-polar`) ahora es 3D: cabezón, orejas redondas, ojos negros brillantes con dos brillos, nariz chiquita, cuerpo rechoncho, birrete de la academia y bufanda violeta con franjas amarillas. Pelo con textura y relieve, luz con volumen y sombra de contacto. Al arrancar el 3D, si el hero se ve, saluda con la pata (sube, la mueve dos veces y media, la baja: 2.3 s). En reposo respira, parpadea cada pocos segundos (a veces doble) y ladea la cabeza hacia el puntero o el toque; al bajar por la página mira hacia abajo, a la ruta. Sustituye al oso 2D del SVG (el fondo violeta y los símbolos flotantes se quedan, en SVG).

## Por qué
La dueña pidió un oso adorable que salude y que no se vea plano: era la muestra que peor lucía.

## Cómo
- **Modelo por código en Blender** (`tools/blender/academia-polar-oso.py`, sin interfaz): esferas y cápsulas fundidas con remesh de vóxeles, suavizadas y diezmadas (≈11 000 caras). Color por vértice (crema del hocico y las plantas, rosa de las orejas y mejillas). Piezas separadas para animar sin huesos: `cuerpo` (con bufanda), `brazo` (el que saluda), `cabeza` (con `rasgos` y `birrete`), `ojo_i` y `ojo_d`. Pivotes y cámara iguales en el script y en `src/lib/academia-polar-oso.ts`.
- **Pelo horneado**: textura repetible de mechones y su mapa de normales, hechos con numpy en el mismo script (512 px, WebP). En la escena: color de vértice × textura, rugosidad alta y un emisivo cálido muy bajo como subsuperficie falsa. Ojos y nariz con rugosidad 0.14 (brillo). Bufanda y birrete con el mismo relieve más fino, como tejido.
- **Póster** = render de Cycles con la misma cámara (fondo transparente) más la sombra de contacto, compuesta con sharp (`tools/blender/academia-polar-oso.mjs`): AVIF/WebP de 400 y 600 px, 5:6, `width`/`height` explícitos y `fetchpriority="high"`. Es el LCP.
- **GLB propio y lector mínimo**: `pack-mesh.mjs --meshopt no` (nueva opción) deja la geometría cuantizada (KHR_mesh_quantization) sin meshopt. `src/lib/glb-mini.ts` la lee en ~1 KB (sin GLTFLoader ni el decodificador de meshopt). Las texturas se cargan con `new Image()` + `Texture`, sin loaders.
- **Escena** (`src/scene/polar-oso-scene.ts`): grupos en los pivotes (respirar → cabeza → ojos; brazo en el hombro). Hemisferio + principal arriba a la izquierda + contraluz lila + relleno, AgX (exposición 2.1), canvas transparente sobre el fondo SVG. La animación es pura y está probada en `academia-polar-oso.ts` (`saludo`, `aperturaOjos`, `respiracion`, `mirada`, `acercar`).
- **Renderer común** (`src/scene/polar-comun.ts`): AgX y sombra de contacto con un canvas 2D, compartido con el iceberg. El iceberg ya no usa `studio-look` ni el entorno PMREM (en hielo facetado no se notaba y así caben las dos escenas en el presupuesto).
- **Arranque diferido** (`academia-polar-motion.ts`): el módulo se carga tras `load` y en reposo, pero nada 3D (chunk, modelo, contexto, compilación) empieza hasta el primer gesto (scroll, rueda, toque, tecla) o los 4 s. Luego va en un momento ocioso: primero el osito, después el iceberg. El canvas se funde sobre el póster (400 ms) tras dibujar su primer cuadro. Bucle a ~30 cuadros por segundo, solo con el hero a la vista y la pestaña activa.
- **Respaldo fijo** (no se pide nada 3D): reduced-motion, sin WebGL2, `deviceMemory ≤ 2` o Save-Data (`data-modo="fijo"` en el osito y en el iceberg). Celular sí tiene 3D: DPR ≤ 1.5 y sin antialias con `(max-width: 48rem)`.
- **Limpieza**: en `pagehide` (sin bfcache), al activar «reducir movimiento» o al perder el contexto se liberan geometrías, texturas, materiales y renderer, se quita el canvas y vuelve el póster. Sin JS: póster.
- **Estados para pruebas**: `.is-3d` y `data-saludo="saludando" | "hecho"` en `[data-oso]`.
- **Resto de la página**: las tarjetas (cifras, cursos, profes, testimonios, inscripción, ruta) suman una sombra suave (`--depth`) bajo la sombra de calcomanía. Quiz y lugares libres sin cambios.

## Peso
- JS 3D (gz, `gzip -9`): `polar-oso-scene` 2.9 KB + `polar-iceberg-scene` 4.4 KB + `polar-comun` 0.5 KB + `prng` 0.2 KB + el chunk compartido de three (`WebGLRenderer`) 133.2 KB. **Osito solo: 136.6 KB**. **Los dos: 141.3 kB = 138.0 KiB** (141 306 bytes). Queda bajo 140 KiB, pero rebasa 140 000 bytes por 1.3 kB.
- Modelo: `oso.glb` 242 KB + `pelo.webp` 6.4 KB + `pelo-n.webp` 52.6 KB = 301 KB. Póster: AVIF 9.7 KB (400) y 15.2 KB (600).
- Movimiento (`academia-polar-motion`): 4.2 KB gz.

## Lighthouse (móvil, 5 corridas, `astro preview` local, 2026-12-12)
Rendimiento 100 en las cinco (LCP ≈ 1.36 s, TBT 0, CLS 0). Accesibilidad, buenas prácticas y SEO: 100. Dentro de la ventana de medición no se pide nada 3D.

## Regenerar
```sh
"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/academia-polar-oso.py -- --out referencias/academia-polar/oso-v1 --samples 64
node tools/gltf/pack-mesh.mjs --in referencias/academia-polar/oso-v1/model.glb --out public/models/academia-polar/v1/oso.glb --meshopt no --qpos 12 --qnor 8 --quv 12
node tools/blender/academia-polar-oso.mjs --in referencias/academia-polar/oso-v1
```
Render de vista previa del saludo: `referencias/academia-polar/oso-v1/preview-saludo.png`. Si cambias el modelo, sube la carpeta a `v2` (caché inmutable).

## Archivos
- `tools/blender/academia-polar-oso.py`, `tools/blender/academia-polar-oso.mjs` (nuevos); `tools/gltf/pack-mesh.mjs` (`--meshopt no`); `tools/blender/README.md`
- `public/models/academia-polar/v1/` y `public/samples/academia-polar/v1/` (nuevos)
- `src/lib/academia-polar-oso.ts`, `src/lib/glb-mini.ts`, `src/lib/academia-polar-oso.test.ts` (nuevos)
- `src/scene/polar-oso-scene.ts`, `src/scene/polar-comun.ts` (nuevos); `src/scene/polar-iceberg-scene.ts` (sin studio-look)
- `src/scripts/academia-polar-motion.ts` (osito + arranque diferido), `src/scripts/academia-polar.ts` (carga también con `[data-oso]`)
- `src/lib/academia-polar-art.ts` (`heroFondoSvg` sustituye a `heroSvg`), `src/lib/academia-polar.test.ts`
- `src/pages/es/muestras/academia-polar/index.astro`, `src/styles/academia-polar.css`, `src/styles/academia-polar-motion.css`
- `e2e/academia-polar.spec.ts`

## Cómo probarla
- `npx vitest run`, `npx astro check`, `npx astro build`.
- `npx playwright test e2e/academia-polar.spec.ts` (la corre Jalil): póster con tamaño, nada 3D antes del gesto, canvas con `is-3d` y saludo completo, arranque solo a los 4 s, deviceMemory 2 y reduced-motion sin chunks ni modelo aun con gesto, sin JS solo póster.
- Revisado con Edge sin interfaz (SwiftShader) contra `astro preview`: chunks y modelo se piden tras el gesto, `is-3d`, saludo «hecho» y el iceberg monta después. No se vio en un teléfono real.

## Decisiones y pendientes
- Sin huesos: piezas separadas giradas en sus pivotes. El parpadeo aplasta cada ojo en vertical.
- Sin entorno PMREM en ninguna de las dos escenas (presupuesto). Si un día hace falta más brillo en los ojos, un mapa de entorno de 32 px hecho a mano costaría poco.
- El tono del canvas es un poco más gris que el póster de Cycles (sin GI). Se compensó con la exposición; el fundido de 400 ms lo suaviza.
