---
feature: muestras-capturas-3d
fecha: 2026-12-13
estado: experimental   # probada en Chromium (SwiftShader) escritorio; falta verla con GPU real
reutilizada: parcial   # src/lib/glb.ts, src/scene/studio-look.ts, tools/gltf/pack-mesh.mjs y las cuentas de órbita de tierra-alta-orbit.ts
---
## Qué
Regla de Jalil (2026-12-13): en los sitios de muestra, la imagen de cada producto u obra (tarjeta, ficha, portada) es
una **captura renderizada de su modelo 3D**, nunca un dibujo de relleno, y cada producto lleva su modelo con visor.

- **Grupo Basalto**: las 10 obras modeladas en Blender a escala real sobre su terreno. Entregadas con acabados y
  árboles; en obra con estructura desnuda, andamio y grúa torre; en proyecto como maqueta blanca. Tarjetas del
  portafolio = captura; ficha = captura + visor 3D (girar, inclinar, zoom). Portada = Cielo Norte en obra al atardecer;
  póster de «El edificio se levanta» = captura de su propia escena 3D terminada.
- **Un cafecito riquito**: los 23 productos del menú modelados (tazas de torno, vasos con hielo, métodos de
  preparación, pan dulce y postres en su plato). Cada tarjeta lleva su captura y un botón «Ver en 3D» que abre el
  visor en una ventana. Póster de la portada = captura de la escena 3D del vertido con el corazón terminado.
- **Clínica Alba**: portada = fachada en 3D; recepción, consultorio y sala de espera = cortes de maqueta en 3D.
- Fuera de alcance: Tierra Alta (la lleva otro hilo), Umbral Nori (otro hilo, fotos de platillos), Ultraviola (ya
  era un render de Blender), Academia Polar y Rivera Ochoa (no tienen imágenes de producto: íconos y avatares).

## Cómo
- `tools/blender/muestras3d.py`: utilidades comunes (materiales Principled con ruido/relieve en coordenadas de objeto,
  primitivas, árboles, estudio de producto o de arquitectura con fondo transparente y sombra de contacto, horneado de
  color/normales/rugosidad+metal a un atlas con UV automáticas, exportación GLB). El vidrio va en una malla aparte
  (`glass`): transmisión real en la captura y material transparente en la web.
- Scripts por muestra: `grupo-basalto.py` (+ `--hero` para la portada), `cafecito-menu.py`, `clinica-alba.py`.
- `tools/blender/muestras-assets.mjs`: GLB con meshopt, texturas WebP y capturas en dos anchos.
- Web: `src/lib/shots3d.ts` (rutas), `src/scene/visor3d.ts` (visor común, chunk perezoso),
  `src/scripts/visor3d.ts` (controles: arrastre, rueda/pellizco, botones, teclado, `aria-live`),
  `src/scripts/visor3d-dialog.ts` + `src/components/Visor3dDialog.astro` (ventana «Ver en 3D»), `src/styles/visor3d.css`.
- Los pósters de las escenas 3D que ya existían (vertido del café, obra de Basalto) son capturas de esas mismas
  escenas en su estado final (Playwright + SwiftShader, `deviceScaleFactor: 2`).

## Regenerar
```
pip install bpy==5.3.1   # Python 3.13; o Blender 5.3 con -b -P
python tools/blender/grupo-basalto.py -- --out referencias/grupo-basalto/v1
python tools/blender/grupo-basalto.py -- --out referencias/grupo-basalto/v1 --hero --samples 64
python tools/blender/cafecito-menu.py -- --out referencias/cafecito-menu/v1
python tools/blender/clinica-alba.py -- --out referencias/clinica-alba/v1 --no-bake
node tools/blender/muestras-assets.mjs --sample grupo-basalto --in referencias/grupo-basalto/v1
node tools/blender/muestras-assets.mjs --sample cafecito-menu --in referencias/cafecito-menu/v1 --tex 512 --widths 400,800
node tools/blender/muestras-assets.mjs --sample clinica-alba --in referencias/clinica-alba/v1 --widths 520,1040
```
Con 4 núcleos: ~40 s por obra o producto (captura + horneado).

## Cómo probarla
`npx vitest run src/lib/shots3d.test.ts` · `npx playwright test e2e/muestras-3d.spec.ts`. A mano: abrir
`/es/muestras/grupo-basalto/proyectos/torre-sauce`, arrastrar el modelo; en `/es/muestras/cafecito-riquito/menu`,
«Ver en 3D» en cualquier producto.

## Pendientes
- Verla con GPU real. Si Jalil quiere el mismo trato para las fotos del sushi, el hilo de Umbral Nori puede usar
  `muestras3d.py`.
