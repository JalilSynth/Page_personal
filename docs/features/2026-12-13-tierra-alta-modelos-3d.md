---
feature: tierra-alta-modelos-3d
fecha: 2026-12-13
estado: experimental   # probada en Chromium (SwiftShader) escritorio y Pixel 7, las 12 piezas; falta verla con GPU real
reutilizada: parcial   # src/lib/glb.ts, src/scene/studio-look.ts, tools/gltf/pack-mesh.mjs y el patrón de texturas de cafecito.py
---
## Qué
Las doce piezas de la muestra «Tierra Alta» modeladas en Blender y mostradas en un visor 3D en su ficha: se giran, se inclinan, se acercan y se alejan. Cerámica: Jarrón Ceniza, Cuenco Maíz, Plato Sol Bajo, Jarra Olivo, Par de tazas Barro. Cestería: Canasta Palma, Charola Carrizo. Textiles: Mantel Surco y Camino Trama (sobre una mesa), Rebozo Alba (colgado de una vara), Tapete Rombos, Funda Aurora (cojín). Reemplaza al visor 360° (solo giro, solo el jarrón, modelo de LatheGeometry).

## Por qué
Jalil pidió hacer en Blender cada modelo de la página de alfarería y que el usuario lo pueda girar, acercar y alejar. Realista, no de videojuego. Primero se hizo la cerámica; antes de publicar pidió modelar todo el catálogo.

## Cómo
- **Modelos** (`tools/blender/tierra-alta.py`, Blender 5.3): perfil de torno cerrado con grosor, labio redondeado y fondo; asas barridas; pico de la jarra jalado. Texturas por pieza (color, normales y rugosidad) calculadas con numpy en el espacio UV: barro bruñido con nubes de fuego y bandas/puntos de engobe; loza crema con orilla óxido y pie sin esmaltar; engobe oscuro con esgrafiado hundido; olivo mate que se aclara en los anillos y se escurre arriba del pie; tazas bruñidas con trazos de engobe e interior vidriado que se desborda. Cestería: rollos en espiral con puntadas y filas teñidas, asas de palma; charola de estacas radiales con tiras que pasan por arriba y por abajo y anillos teñidos. Textiles: simulación de tela de Blender (en metros, escalada ×10) sobre su soporte, grosor con solidify, flecos y rapacejo anudado como hilos; el cojín son dos caras infladas con arrugas desde las esquinas, cordón y botón de madera. Pasos en `tools/blender/README.md`.
- **Visor** (`src/scene/tierra-alta-visor.ts`, chunk perezoso ~3.5 KB + three/meshopt compartidos): GLB con meshopt (`readGlb`), 3 WebP, entorno de estudio PMREM, AgX y sombra de contacto. Textiles con `MeshPhysicalMaterial` (sheen) y la trama como mapa de normales que se repite (`LOOK` en `tierra-alta-orbit.ts`); la malla «prop» (mesa, vara) va en madera lisa. Dibuja solo cuando cambia la vista.
- **Controles** (`src/scripts/tierra-alta-motion.ts` + cuentas puras en `src/lib/tierra-alta-orbit.ts`): arrastre gira e inclina (en táctil solo gira, el vertical sigue siendo scroll), rueda y pellizco hacen zoom (en el tope la rueda vuelve a desplazar la página), botones Acercar / Alejar / Restablecer vista, teclado (flechas, + −, Inicio). `role="application"` con nombre, instrucciones y estado en `aria-live`.
- **Rendimiento**: arranca después de `load` + ocio y no antes de 1.3 s; sin WebGL2, con `deviceMemory ≤ 2` o Save-Data se queda la ilustración SVG y no se pide nada. Con reduced-motion sí hay visor (no se mueve solo; sin fundidos). Lighthouse móvil: 100/100 en las fichas de la jarra (3 corridas), el rebozo y la canasta (LCP 0.8 s, TBT 0, CLS 0). El visor arranca después de que Lighthouse termina de medir, así que el puntaje mide la página, no el 3D.

## Fotos del catálogo (2026-12-13, segunda parte)
A pedido de Jalil, las tarjetas de la página principal, la imagen inicial de cada ficha, las miniaturas del carrito y el `image` del JSON-LD dejan la ilustración SVG y usan una foto de Cycles de cada modelo, con la vista inicial del visor (`tools/blender/tierra-alta.py --stills`, piso que solo atrapa la sombra) puesta sobre el color de fondo de su paleta (`tools/blender/tierra-alta-fotos.mjs`): AVIF y WebP de 400 y 800 px en `public/samples/tierra-alta/v1/` (275 KB las 48). Componente `src/components/tierra-alta/Photo.astro`; en la ficha va con `fetchpriority="high"` (es el LCP). El vuelo al carrito clona la foto. Las SVG siguen para el hero, el telar y la ruta `img/<slug>.svg`.
Lighthouse móvil: ficha de la canasta 100 (LCP 1.1 s); portada de la muestra 92–96, igual que antes del cambio (90–93): el TBT de 200–400 ms es del jarrón 3D del hero con GPU por software, no de las fotos.

## Pesos
`public/models/tierra-alta/v1/`: GLB 35–134 KB por pieza; texturas 793 KB las 36 (15–185 KB por pieza; la trama de las telas es de 256 px y la de canasta y charola de 512). Una ficha baja ≈ 90–300 KB después de cargar.

## Archivos
- Nuevos: `tools/blender/tierra-alta.py` (las 12 piezas), `tools/blender/tierra-alta-textures.mjs`, `src/lib/tierra-alta-orbit.ts` (+ test), `src/scene/tierra-alta-visor.ts`, `public/models/tierra-alta/v1/*`.
- Cambiados: `src/scripts/tierra-alta-motion.ts`, `src/pages/es/muestras/tierra-alta/producto/[slug].astro`, `src/styles/tierra-alta.css`, `public/_headers`, `e2e/tierra-alta.spec.ts`, `tools/blender/README.md`.

## Cómo probarla
`npx vitest run src/lib/tierra-alta-orbit.test.ts` · `npx playwright test e2e/tierra-alta.spec.ts`. A mano: abrir `/es/muestras/tierra-alta/producto/jarra-olivo`, arrastrar, usar la rueda y los botones.

## Pendientes
- Verla con GPU real (los anillos de la jarra pueden verse fuertes; se bajan en `tex_jug`).
- Las tarjetas del catálogo siguen con su ilustración SVG (12 visores en una página serían demasiado para el celular).

## Textura del jarrón del hero (2026-12-13)
El jarrón que se levanta en el torno con el scroll era de color liso. Ahora lleva mapas horneados con
`tools/blender/tierra-alta-hero-tex.py` (numpy + Pillow, sin Blender): detalle de color en gris (chamote, manchas de
humedad alargadas por el giro), normales con los anillos del torneado en espiral y las pasadas de los dedos, rugosidad
de barro mojado (valles más brillantes) y la tapa del torno con anillos de barbotina y salpicaduras. El ruido es
periódico (filtrado en Fourier), así que no hay costura en u. La UV es la de `LatheGeometry`: al subir el barro la
textura se estira con él. Entorno de estudio (`studio-look.ts`) a 0.35 para el brillo húmedo. Peso: 87 KB en
`public/models/tierra-alta/v1/{pot,wheel}-hero*.webp`; se piden después de load y el canvas espera a tenerlas (máx.
2.5 s) para no cambiar de liso a texturizado a la vista.
