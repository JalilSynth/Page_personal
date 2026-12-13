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

# Ultraviola v1 (modelo hecho por código a partir de la foto C)

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/ultraviola_c.py -- --out referencias/ultraviola/v1 --samples 32 --size 900
node tools/gltf/pack-mesh.mjs --in referencias/ultraviola/v1/model.glb --out public/models/ultraviola/v1/headphones.glb
node tools/blender/stills.mjs --in referencias/ultraviola/v1 --out public/samples/ultraviola/v1
```

- `ultraviola_c.py`: audífonos angulares modelados a partir de la foto de referencia C (de frente):
  copas octagonales facetadas (loft de octágonos con placa exterior en relieve), molduras de metal
  cepillado, tornillos hexagonales, tres ranuras inclinadas por lado (booleanos), almohadillas gruesas con
  costura (barrido sobre una superelipse), horquillas con huecos trapezoidales, bisagra con perilla de
  pivote y diadema con almohadilla de tres segmentos y tira LED continua. Biseles + normales ponderadas:
  aristas nítidas sin verse low-poly.
- Medidas de la foto: 1 px (de 2048) = 0.00115 unidades (1 = 10 cm), LED arriba en z = 1.13. Misma
  escala, orientación y origen que el provisional: alto de −0.99 a 1.13 (el provisional, −0.98 a 1.12);
  más angosto (x ±0.95 contra ±1.30) porque así es la foto. La profundidad de las copas (que una foto de
  frente no da) va con proporciones reales: copa ≈ 0.45 × su alto, almohadilla ≈ 0.25 ×.
- 4 mallas con nombre de material (`shell`, `cushion`, `metal`, `led`), 29.6k triángulos, sin texturas.
  GLB empacado: 235 KB (límite 250).
- Renders con Cycles (GPU con OptiX si hay, si no CPU; ~25 s en total): póster (3/4) y vistas fijas
  `front`, `profile`, `back`, `top` (PNG con alfa), más `ref` (frente con el encuadre de la foto, para
  compararla). Materiales de estudio: plástico grafito (rugosidad 0.55), piel con sheen y perforación
  procedural, metal cepillado anisótropo y LED verde ácido `#D4FF3A`. `stills.mjs` (sharp) los pasa a AVIF
  y WebP de 600 y 900 px: 6–15 KB por AVIF, 10–22 KB por WebP (352 KB las 20 imágenes).
- Opciones: `--only front,ref` (solo esas vistas), `--no-render` (solo el GLB).

El provisional (`tools/blender/ultraviola.py`, barridos simples, 18.8k triángulos, 134 KB) se queda como
referencia; sus archivos `v0` ya no los usa la página.

# Osito de Academia Polar (modelo, pelo y póster hechos por código)

## Regenerar
```sh
# 1) Blender 5.3 sin interfaz: modelo en piezas (cuerpo, brazo, cabeza, ojos, rasgos, bufanda, birrete), texturas de
#    pelo (numpy), póster y vista previa del saludo con Cycles
"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/academia-polar-oso.py -- --out referencias/academia-polar/oso-v1 --samples 64
# 2) Geometría cuantizada sin meshopt (la lee src/lib/glb-mini.ts)
node tools/gltf/pack-mesh.mjs --in referencias/academia-polar/oso-v1/model.glb --out public/models/academia-polar/v1/oso.glb --meshopt no --qpos 12 --qnor 8 --quv 12
# 3) Texturas a WebP y póster a AVIF/WebP (400 y 600 px) con la sombra de contacto
node tools/blender/academia-polar-oso.mjs --in referencias/academia-polar/oso-v1
```
Resultado (2026-12-12): ≈11 000 caras, `oso.glb` 242 KB, texturas 59 KB, póster AVIF 9.7/15.2 KB. Vista previa del saludo: `referencias/academia-polar/oso-v1/preview-saludo.png`. Ficha: `docs/features/2026-12-12-academia-polar-oso.md`.

# Cafecito riquito v1 (taza, platón y cuernito)

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/cafecito.py -- --out referencias/cafecito/v1
node tools/gltf/pack-mesh.mjs --in referencias/cafecito/v1/model.glb --out public/models/cafecito/v1/cafecito.glb --no-meshopt --qnor 8
node tools/blender/cafecito-textures.mjs --in referencias/cafecito/v1 --out public/models/cafecito/v1
```

- `cafecito.py`: taza por torno (pie, labio redondeado, pared interior) con asa barrida; platón de servir ovalado por
  torno estirado (pie anular, ala con grosor y orilla levantada, pozo bajo; 21 puntos × 128 segmentos) bajo la taza y
  el cuernito; cuernito de siete lóbulos laminados (rejilla t × θ, puntas largas, capas en V) y siete migajas.
  Medidas, fórmula y pose del cuernito y del platón = `src/lib/cafecito-cup.ts`. 4 mallas con UV y sin materiales.
- Texturas con numpy en el espacio UV (semilla fija): taza terracota/crema con escurrido, gotas, motas de hierro y
  anillos del torno; platón en esmalte avena (#efe4d0) que se junta más oscuro en el pozo, línea caramelo en el ala y
  barro a la vista en el pie y el filo; corteza horneada (crestas tostadas, surcos pálidos, laminado roto, base
  clara) con su mapa de normales (convención glTF, +Y = +V).
- Renders de revisión (Cycles CPU; no los usa el sitio): `preview-p0.png` y `preview.png` con la cámara del inicio y
  del final, y `preview-cro.png` (primer plano del cuernito).
- Empaque sin meshopt (`--no-meshopt`): el GLB pesa más pero la página no carga el decodificador (~7.5 KB gz de JS).
  Resultado: GLB 281.7 KB + WebP 72.9 KB (`cup` 17.0, `plate` 22.0, `croissant` 6.4, `croissant-n` 27.5) = 354.6 KB.

# Tierra Alta: las 12 piezas del catálogo (visor 3D de las fichas)

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/tierra-alta.py -- --out referencias/tierra-alta/v1
for s in jarron-ceniza cuenco-maiz plato-sol-bajo jarra-olivo taza-barro-par canasta-palma charola-carrizo \\
         mantel-surco camino-trama rebozo-alba tapete-rombos funda-aurora; do
  node tools/gltf/pack-mesh.mjs --in referencias/tierra-alta/v1/$s.glb --out public/models/tierra-alta/v1/$s.glb --qnor 10 --quv 12
done
node tools/blender/tierra-alta-textures.mjs --in referencias/tierra-alta/v1 --out public/models/tierra-alta/v1
```

- Sin Blender instalado sirve el módulo de pip (`pip install bpy==5.3.1`, Python 3.13): `python tools/blender/tierra-alta.py -- --out ...`.
- Perfiles de torno con grosor real (pie, pared, labio redondeado, interior, fondo), asas barridas (superelipse) y pico de la jarra deformando la boca. 10–16k triángulos por pieza.
- Texturas con numpy en el espacio UV: color, normales (anillos del torno, bruñido, esgrafiado hundido) y rugosidad (bruñido vs. engobe mate vs. vidriado brillante). `--no-render` omite los renders de revisión (`<slug>-preview.png`, Cycles).
- Cestería: mismo torno con texturas de rollo en espiral (canasta) y de estacas con tiras (charola).
- Textiles: simulación de tela (`simulate`, en metros) sobre una mesa o una vara (malla «prop», madera lisa en la web), grosor con solidify y flecos como hilos; tapete y cojín sin simulación. La trama va en un mapa de normales que se repite: el script imprime cuántas veces (`repetir la trama`) y eso va en `LOOK` de `src/lib/tierra-alta-orbit.ts`.
- Resultado (2026-12-13): GLB 35–134 KB con meshopt; texturas 793 KB las 36. ~3 min con 32 muestras de render en CPU.
