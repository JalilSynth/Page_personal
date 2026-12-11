# Plan · Hero realista (planetas con texturas reales y asteroides de Blender)

- Fecha: 2026-12-10 (escrito el 2026-12-11)
- Aprobación: Jalil por Telegram (id 246, confirmado como suyo en el id 251): «Este mensaje aprueba el plan». Orden (id 251): después del lote 1 de Ultraviola, primero hero-realista, empezando por el pipeline Blender → gltf-transform → meshopt/KTX2 con los asteroides.
- Rama: `hero-realista`, desde `main`. **No se fusiona sin el sí de Jalil.**
- Sin Higgsfield y sin créditos.

## Planetas: texturas reales, sin modelos generados
- Geometría: la esfera actual. Cambian los materiales.
- Fuentes de dominio público o licencia libre: NASA/USGS (Blue Marble, mosaicos de Mercurio, Marte, Júpiter…) y Solar System Scope (CC BY 4.0, con atribución). Cada fuente y su licencia en `/credits` (5 idiomas), `docs/credits.md` y `HERRAMIENTAS_gratuitas\licencias.md`. Originales en `referencias/planetas/` (ignorada por git); al repo solo las texturas convertidas. Las descargas las hace Jalil con la URL directa y la ruta que le pase.
- Tierra: albedo + nubes que giran aparte + luces nocturnas en el lado oscuro + especular del océano. Saturno: anillo con textura y transparencia real. Venus: atmósfera sin superficie. Gigantes gaseosos: bandas reales.
- Se respeta la física actual: fases, longitudes reales, inclinaciones (Urano 97.8°), compresión de distancias y tamaños, y la exposición calibrada de los planetas exteriores. Cielo real y planetas coherentes entre sí (misma convención de exposición).
- Peso: KTX2 con el lector propio (compartido con el cielo) y la misma regla del cielo: 2K solo con pantalla grande y sin Save-Data; 1K en el celular. Carga perezosa: primero el color plano actual y luego la textura. Texturas de planetas ≤ 2 MB en móvil.

## Asteroides: Blender, procedural y reproducible
- `tools/blender/asteroids.py`, sin interfaz (`blender -b -P …`; Blender 5.3 con ruta completa, aprobado en el id 251): 6 a 8 variantes de roca irregular (ruido y cráteres), 300 a 800 triángulos cada una, normal map horneado desde una versión densa y albedo gris-pardo. Semilla fija.
- Empaque: GLB con meshopt y texturas KTX2 en `public/models/v1/asteroids.glb` (≤ 300 KB). README para regenerarlas.
- three.js: un InstancedMesh por variante, con escala, rotación y giro propio aleatorios, la física actual del cinturón y el desvanecimiento al alejarse. Decodificador de meshopt en chunk perezoso.

## Decisiones técnicas (2026-12-11)
- **Sin `GLTFLoader` de three**: igual que con el `KTX2Loader`, sube decenas de clases al chunk 3D principal. Un lector mínimo de GLB propio (solo lo que exporta el pipeline: posiciones, normales, UV, índices, una textura base y una normal) en chunk perezoso, con el `MeshoptDecoder` de three.
- **KTX2 sin `toktx`**: los comandos `etc1s`/`uastc` de gltf-transform necesitan KTX-Software, que no está instalado. `tools/gltf/pack.mjs` usa la API de gltf-transform (meshopt) y codifica las texturas con el encoder de `ktx2-encoder` (el mismo del cielo). Albedo en ETC1S (sRGB); normal map en UASTC (lineal), porque ETC1S degrada mucho las normales.
- **Lector KTX2**: se amplía de cubemaps a texturas 2D (planetas y asteroides).

## Límites y cierre
- Chunk 3D ≤ 150 KB gz (prueba existente). 60 fps en móvil con throttling 4x, Lighthouse móvil ≥ 90 en el inicio, sin CLS. Póster y reduced-motion sin cambios de comportamiento (pueden usar una imagen estática actualizada).
- build/check 0, vitest, e2e + axe, detector a 1280 y 390 px.
- Vista previa en `personal-preview` (sin routes, noindex, `/api` 503; deploy aprobado en el id 246). Antes y después de desplegar, confirmar que mrjalil.com sigue en el Worker `personal` (si no puedo leerlo, pedírselo a Jalil). Capturas del antes y el después: Tierra de cerca, Saturno, el cinturón y la vista amplia, a 1280 y 390 px.
- Si algo falla 2 veces: a COORDINACION.md, se salta y se sigue.

## Avance
| Paso | Estado |
|---|---|
| Pipeline de asteroides (Blender → pack → GLB) | hecho: 239 KB, reproducible byte a byte |
| Lector GLB mínimo + asteroides en la escena | hecho (chunk 9.8 KB gz; chunk 3D 141.6 KB) |
| Texturas de planetas (fuentes, descarga, conversión) | hecho: `tools/planets/`, 15 KTX2, móvil 788 KB, 2K 1.97 MB |
| Materiales realistas | hecho: `src/scene/planets.ts` (Tierra 2 texturas empacadas, anillo con sombra, exposición 1/√a) |
| Sol realista (Jalil, msg 257–258, confirmado en 260) | hecho: fotosfera con limbo, granulación y manchas; corona suave |
| Sol naranja estilizado (Jalil, 2026-12-11, en claude.ai) | hecho: reemplaza al realista; llamaradas procedurales, corona que respira, /credits ×5 |
| Tormentas solares (Jalil, 2026-12-11) | hecho: arcos, fulguraciones y CME (`src/lib/storms.ts`) |
| Textura dinámica del Sol (Jalil, 2026-12-11) | hecho: convección procedural, póster con feTurbulence |
| Pruebas, vista previa y capturas | pendiente |
