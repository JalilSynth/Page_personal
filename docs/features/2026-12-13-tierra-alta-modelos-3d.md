---
feature: tierra-alta-modelos-3d
fecha: 2026-12-13
estado: experimental   # probada en Chromium (SwiftShader) escritorio y Pixel 7; falta verla con GPU real
reutilizada: parcial   # src/lib/glb.ts, src/scene/studio-look.ts, tools/gltf/pack-mesh.mjs y el patrón de texturas de cafecito.py
---
## Qué
Las cinco piezas de cerámica de la muestra «Tierra Alta» (Jarrón Ceniza, Cuenco Maíz, Plato Sol Bajo, Jarra Olivo y Par de tazas Barro) modeladas en Blender y mostradas en un visor 3D en su ficha: se giran, se inclinan, se acercan y se alejan. Reemplaza al visor 360° (solo giro, solo el jarrón, modelo de LatheGeometry).

## Por qué
Jalil pidió hacer en Blender cada modelo de la página de alfarería y que el usuario lo pueda girar, acercar y alejar. Realista, no de videojuego.

## Cómo
- **Modelos** (`tools/blender/tierra-alta.py`, Blender 5.3): perfil de torno cerrado con grosor, labio redondeado y fondo; asas barridas; pico de la jarra jalado. Texturas por pieza (color, normales y rugosidad) calculadas con numpy en el espacio UV: barro bruñido con nubes de fuego y bandas/puntos de engobe; loza crema con orilla óxido y pie sin esmaltar; engobe oscuro con esgrafiado hundido; olivo mate que se aclara en los anillos y se escurre arriba del pie; tazas bruñidas con trazos de engobe e interior vidriado que se desborda. Pasos en `tools/blender/README.md`.
- **Visor** (`src/scene/tierra-alta-visor.ts`, chunk perezoso 3.2 KB + three/meshopt compartidos): GLB con meshopt (`readGlb`), 3 WebP, entorno de estudio PMREM, AgX y sombra de contacto. Dibuja solo cuando cambia la vista.
- **Controles** (`src/scripts/tierra-alta-motion.ts` + cuentas puras en `src/lib/tierra-alta-orbit.ts`): arrastre gira e inclina (en táctil solo gira, el vertical sigue siendo scroll), rueda y pellizco hacen zoom (en el tope la rueda vuelve a desplazar la página), botones Acercar / Alejar / Restablecer vista, teclado (flechas, + −, Inicio). `role="application"` con nombre, instrucciones y estado en `aria-live`.
- **Rendimiento**: arranca después de `load` + ocio y no antes de 1.3 s; sin WebGL2, con `deviceMemory ≤ 2` o Save-Data se queda la ilustración SVG y no se pide nada. Con reduced-motion sí hay visor (no se mueve solo; sin fundidos). Lighthouse móvil en la ficha de la jarra: 100/100 tres veces (LCP 0.8 s, TBT 0, CLS 0).

## Pesos
`public/models/tierra-alta/v1/`: GLB 85–134 KB por pieza; texturas 45–75 KB por pieza. Una ficha baja ≈ 150–200 KB después de cargar.

## Archivos
- Nuevos: `tools/blender/tierra-alta.py`, `tools/blender/tierra-alta-textures.mjs`, `src/lib/tierra-alta-orbit.ts` (+ test), `src/scene/tierra-alta-visor.ts`, `public/models/tierra-alta/v1/*`.
- Cambiados: `src/scripts/tierra-alta-motion.ts`, `src/pages/es/muestras/tierra-alta/producto/[slug].astro`, `src/styles/tierra-alta.css`, `public/_headers`, `e2e/tierra-alta.spec.ts`, `tools/blender/README.md`.

## Cómo probarla
`npx vitest run src/lib/tierra-alta-orbit.test.ts` · `npx playwright test e2e/tierra-alta.spec.ts`. A mano: abrir `/es/muestras/tierra-alta/producto/jarra-olivo`, arrastrar, usar la rueda y los botones.

## Pendientes
- Verla con GPU real (los anillos de la jarra pueden verse fuertes; se bajan en `tex_jug`).
- Textiles y cestería siguen con ilustración; la canasta y la charola se podrían modelar igual.
