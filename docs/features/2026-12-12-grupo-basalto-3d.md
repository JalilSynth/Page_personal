---
feature: grupo-basalto-3d
fecha: 2026-12-12
estado: experimental
reutilizada: no   # sigue el patrón de tierra-alta-dinamica y ultraviola (studio-look.ts)
---
## Qué
La sección `#obra` de «Grupo Basalto» (`/es/muestras/grupo-basalto`) ahora tiene una escena 3D: un edificio de seis niveles que se arma mientras bajas. Primero la losa de cimentación y las estacas de trazo; luego columnas y losas de concreto que suben nivel por nivel (escala y traslado desde abajo, con ease-out); al final, paneles de piedra y vidrio oscuro con repisones y remate amarillo seguridad. Una grúa torre de celosía (cajas delgadas) sale del piso, gira la pluma y lleva el gancho al nivel en obra. La cámara rodea el predio despacio, sobre un piso con retícula de plano y sombra de contacto. El alzado SVG de antes se queda como póster del edificio terminado.

## Por qué
La muestra necesitaba una pieza protagonista en 3D, como Tierra Alta y Ultraviola, sin modelos externos ni herramientas de pago, y sin perder LCP, accesibilidad ni el estado final sin JS.

## Cómo
- Lógica pura en `src/lib/grupo-basalto-obra.ts`: retícula (15 columnas, crujías de 4 m), fachada por nivel (piedra en los extremos, vidrio al centro), calendario de cada nivel sobre el avance (`obraAt`, alineado con `stageName`: terreno < 0.2 ≤ estructura < 0.62 ≤ fachada y vidrio), `riseIn`, punto de trabajo del gancho (`hookTarget`, continuo), `jibAim`, órbita de cámara (`cameraAt`), celosías (`latticeMembers`), suavizado (`approach`) y la decisión `wants3d`.
- Escena en `src/scene/grupo-basalto-obra.ts`: importa de `three/src/Three.js`; todo con una caja unitaria e `InstancedMesh` (unas 50 llamadas de dibujo); `MeshStandardMaterial`; AgX, hemisferio + luz clave, niebla al carbón del fondo, sombra de contacto horneada (`studio-look.ts`). El entorno PMREM del estudio (reflejos del vidrio) entra con la primera interacción o a los 8 s; `compileAsync` antes del primer cuadro y después del entorno.
- Arranque en `src/scripts/grupo-basalto-motion.ts` (el chunk perezoso de siempre, que el script principal pide tras `load` + `requestIdleCallback` y solo sin movimiento reducido). Respaldo fijo (póster) SOLO sin WebGL2, con `deviceMemory ≤ 2` o con Save-Data; con movimiento reducido ni siquiera se pide el chunk de movimiento. No mira `hardwareConcurrency`. En `(max-width: 48rem)`: DPR ≤ 1.5, sin antialias y celosías más sencillas.
- Scroll: listeners pasivos solo con la sección cerca (IntersectionObserver, 200 px), un rAF por cambio; el valor mostrado alcanza al del scroll con suavizado (~0.5 s) y deja de pedir cuadros al llegar. Pausa fuera de pantalla y con la pestaña oculta. `[data-build]` expone `data-render` (`3d` / `static`), `data-build-progress` (0..1) y `data-stage` (`terreno` / `estructura` / `acabados`, el paso «Fachada y vidrio»).
- El canvas (`aria-hidden`) se funde sobre el póster (`.build__fig.is-3d`) un cuadro después del primer dibujo. `pagehide`, cambio a movimiento reducido o contexto perdido: se liberan geometrías, materiales, texturas y renderer, y vuelve el póster. `@media (prefers-reduced-motion: reduce), (scripting: none)` oculta el canvas.
- Se quitó la animación 2D: `stagesAt` y sus pruebas, las variables `--b-*`, las clases `bs-*`/`k*` y `pathLength` del SVG.

## Archivos
- `src/lib/grupo-basalto-obra.ts` + `src/lib/grupo-basalto-obra.test.ts` (nuevos), `src/scene/grupo-basalto-obra.ts` (nuevo)
- `src/lib/grupo-basalto-motion.ts`, `src/lib/grupo-basalto-art.ts` (`buildSvg` = póster), `src/lib/grupo-basalto.test.ts`
- `src/scripts/grupo-basalto-motion.ts`, `src/scripts/grupo-basalto.ts`, `src/styles/grupo-basalto.css`, `src/pages/es/muestras/grupo-basalto/index.astro`
- `e2e/grupo-basalto.spec.ts`

## Cómo probarla
- `npx vitest run` (361 pruebas, 33 archivos) · `npx astro check` · `npx astro build`.
- `npx playwright test e2e/grupo-basalto.spec.ts` (sin correr aquí): canvas `is-3d` con movimiento, `data-build-progress` y `data-stage` siguen al scroll, 4 GB + 4 núcleos sí monta, 2 GB se queda con el póster sin pedir el chunk 3D, movimiento reducido sin canvas ni chunk 3D, sin JS solo con locators.

## Tamaños (gzip -9)
- Chunk de la escena `grupo-basalto-obra.*.js`: 5,085 B (13.6 KB sin comprimir). Lo acompañan el núcleo de three.js compartido con Tierra Alta y Ultraviola (`WebGLRenderer.*.js`, 133,227 B) y `studio-look.*.js` (1,391 B): 139,703 B en total, lo que baja la primera vez que se monta la escena.
- Script principal `GrupoBasalto.astro_astro_type_script_index_0_lang.*.js`: 2,017 B. Chunk de movimiento `grupo-basalto-motion.*.js`: 3,498 B (antes 1,470 B; ahora lleva la lógica de la obra).

## Decisiones y pendientes
- Sin capturas: la escena no se revisó visualmente aquí (no se levantaron servidores). Hay que verla en el navegador y ajustar, si hace falta, la exposición, el encuadre de la grúa en móvil y el brillo del amarillo bajo AgX.
- El suavizado hace que `data-build-progress` siga al scroll de inmediato y la escena llegue ~0.5 s después.
