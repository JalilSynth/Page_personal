---
feature: asteroides-blender
fecha: 2026-12-11
estado: experimental
---
# Asteroides de Blender en el hero (primer paso de hero-realista)

- **Qué:** las rocas del cinturón y las del primer plano cambian, al cargar, de esferas procedurales de color
  plano a 8 rocas hechas en Blender (procedurales y reproducibles), con albedo y normal map horneados.
- **Pipeline:** `tools/blender/asteroids.py` → `tools/gltf/pack.mjs` → `public/models/v1/asteroids.glb`
  (239 KB). Detalles en `tools/blender/README.md`.
- **Escena:** `src/scene/rocks.ts` (chunk perezoso 9.8 KB gz). Un InstancedMesh por variante en el
  cinturón; las rocas con física usan las mismas variantes. Lambert con el Sol, normal map con marco
  tangente por derivadas, desvanecimiento al alejarse como antes. Sin el contorno de tinta.
- **Lector GLB propio** (`src/lib/glb.ts`): meshopt, cuantización y KTX2 incrustado; sin el GLTFLoader.
- **Lector KTX2:** ahora también texturas 2D (desde URL o bytes).
- **Encoder KTX2 compartido** (`tools/lib/ktx2-encode.mjs`): el cielo sale idéntico byte a byte.
- **Peso:** chunk 3D 141.6 KB gz (+0.3 KB; tope 150).

## Pruebas
- `src/lib/glb.test.ts`: el GLB real (≤ 300 KB, 8 rocas de 300–800 triángulos, normales unitarias, UV en
  [0,1], caja igual a la de Blender, texturas KTX2).
- `e2e/rocks.spec.ts`: el GLB llega después del primer cuadro y del LCP y cambia las rocas; con
  reduced-motion no se baja.
- `e2e/hero.spec.ts`: deja sin respuesta la petición del GLB (prueba la escena, no los modelos) y espera
  hasta 15 s las etiquetas (SwiftShader y suite en paralelo).

## Pendiente
Exposición coherente con los planetas realistas (hoy el tinte del Sol las deja algo claras), resto de
hero-realista (`docs/plans/2026-12-10-hero-realista.md`).
