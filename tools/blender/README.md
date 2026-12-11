# Asteroides del hero (Blender → GLB con meshopt y KTX2)

Todo es procedural y reproducible: con la misma semilla sale el mismo GLB, byte por byte
(comprobado el 2026-12-11 con dos corridas seguidas).

## Regenerar

```sh
# 1) Blender 5.3 sin interfaz (no está en el PATH): 8 rocas, horneado de albedo y normales
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup ^
  -P tools/blender/asteroids.py -- --out referencias/asteroides-bake

# 2) Empaque web: geometría cuantizada + meshopt, texturas KTX2 (encoder de ktx2-encoder)
node tools/gltf/pack.mjs --in referencias/asteroides-bake --out public/models/v1/asteroids.glb
```

Los intermedios van a `referencias/` (ignorada por git); al repo solo va el GLB.
Si cambia el GLB, cambia la carpeta (`v1` → `v2`): se sirve con caché inmutable (`public/_headers`).

## Qué hace cada paso

**`asteroids.py`** (opciones: `--seed 7`, `--variants 8`, `--tile 192`)
- Roca densa: icosfera nivel 5 (~20k triángulos) con ruido fractal, aplastamiento y 5–9 cráteres con borde.
- Roca ligera: la densa decimada a 300–800 triángulos (objetivo aleatorio con la semilla), UV propias en
  una casilla del atlas (4 columnas, casillas de 192 px → atlas de 768×384).
- Horneado con Cycles («selected to active»): albedo gris-pardo (ruido + suelo de cráter más oscuro) y
  normal map en espacio tangente (convención OpenGL, +Y arriba, como glTF).
- Salida: `rocks.glb` (sin materiales), `albedo.png/.rgba`, `normal.png/.rgba` (RGBA 8 bits, fila 0
  arriba) y `meta.json`.

**`tools/gltf/pack.mjs`** (opciones: `--albedo-quality 160`, `--normal-mode etc1s|uastc`, `--normal-quality 255`,
`--qpos 12`, `--qnor 8`, `--quv 10`)
- Un material con el albedo en KTX2 ETC1S (sRGB) y el normal map en KTX2 ETC1S con el preset de normales
  (lineal). UASTC + Zstandard en las normales pesaba 440–515 KB: fuera del presupuesto.
- `dedup`, `prune`, `reorder`, `quantize` y EXT_meshopt_compression (filtro octaédrico en normales).
- No usa los comandos `etc1s`/`uastc` de gltf-transform: necesitan `toktx` (KTX-Software). Codifica con
  `tools/lib/ktx2-encode.mjs`, el mismo módulo del cielo.

## Resultado (2026-12-11)
`public/models/v1/asteroids.glb`: 239 KB (límite 300): albedo 56 KB, normales 99 KB, geometría ~70 KB;
8 rocas, 4 862 triángulos.

## En el sitio
`src/scene/rocks.ts` (chunk perezoso, 9.8 KB gz con el decodificador de meshopt) lee el GLB con
`src/lib/glb.ts` (sin el GLTFLoader de three, que crecería el chunk 3D) y las texturas con el lector KTX2
compartido. Solo en la escena animada, en tiempo libre después del primer cuadro; nunca con
reduced-motion ni sin WebGL.

# Ultraviola (modelo PROVISIONAL de la muestra)

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/ultraviola.py -- --out referencias/ultraviola/provisional --samples 32 --size 900
node tools/gltf/pack-mesh.mjs --in referencias/ultraviola/provisional/model.glb --out public/models/ultraviola/v0/headphones.glb
```

- Audífonos hechos por código (barridos de perfiles sobre curvas): 4 mallas con nombre de material
  (`shell`, `cushion`, `metal`, `led`), 18.8k triángulos, sin texturas. GLB empacado: 134 KB.
- Renderiza con Cycles el póster (3/4) y las vistas fija `front`, `profile`, `back`, `top` (PNG con
  alfa); se convierten a AVIF y WebP de 600 y 900 px en `public/samples/ultraviola/v0/` (sharp).
- Lo reemplaza el modelo final (fotos → Meshy → limpieza) con los mismos nombres de malla y escala: la
  página no cambia.
