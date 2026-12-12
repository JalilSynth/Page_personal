---
feature: clinica-alba-3d
fecha: 2026-12-12
estado: experimental
reutilizada: parcial   # patrón de Tierra Alta (canvas + contexto propio, dispose) y de Ultraviola (cámara por puntos, AgX); contactShadow de src/scene/studio-look.ts
---
## Qué
Recorrido 3D por una maqueta de arquitecto de «Clínica Alba» en `#espacios` (portada): planta con muros cortados a media altura, mostrador de recepción, sala de espera, consultorio con escritorio y cama de exploración, plantas. Blanco mate tibio con el teal de la marca solo en pocos detalles (panel del mostrador, colchón de la cama, dos cojines y la silla del médico). Al bajar, la cámara se desliza recepción → sala de espera → consultorio, con pausas en cada punto y suavizado; abajo del escenario, tres pasos marcan el cuarto actual. Sustituye al acercamiento lento (Ken Burns) de las ilustraciones, que ahora son fijas.

## Por qué
Una escena protagonista calmada que explique la distribución de la clínica, sin video ni modelos externos y sin cargar la portada.

## Cómo
- Geometría por código en `src/lib/clinica-alba-maqueta.ts` (puro, con pruebas): piezas (caja, maceta prismática, follaje facetado) → caras con normales planas → una malla por material. Los muros van en tramos de ≤ 1 m.
- El **póster** (`/es/muestras/clinica-alba/maqueta.svg`, endpoint estático) sale de las mismas caras con la misma cámara del último punto (consultorio), proyección igual a la de three.js y orden del pintor: es el estado final y el respaldo. `<img loading="lazy">` con tamaño fijo: no toca el LCP (el hero) y el CLS sigue en 0.
- `src/scripts/clinica-alba.ts` marca `data-modo="fijo"` (sin pedir nada) con movimiento reducido, Save-Data o `deviceMemory ≤ 2`. No mira `hardwareConcurrency` ni 4 GB.
- `src/scripts/clinica-alba-motion.ts` (chunk después de `load` + `requestIdleCallback`) crea el canvas y el contexto WebGL2 (sin antialias en `max-width: 48rem`); sin WebGL2 → `fijo`. Luego pide `src/scene/clinica-alba-maqueta.ts` (three desde `three/src/Three.js`).
- Escena: AgX, hemisferio suave + luz principal cálida (la misma dirección que el sombreado del póster), sombra de contacto horneada, `compileAsync` antes del primer cuadro. DPR ≤ 1.5 en celular (≤ 2 en escritorio). El canvas se funde (`.is-3d`) un cuadro después del primer dibujo.
- Scroll: oyente pasivo + IntersectionObserver + rAF. El avance (`data-progress` en el escenario) es 0 cuando el centro del escenario está al 90 % de la ventana y 1 al 25 %; la cámara lo alcanza con un amortiguado de ~0.2 s y solo se dibuja mientras cambia. `data-room` (0–2) marca el paso actual.
- Pausa fuera de pantalla y con la pestaña oculta. En `pagehide`, al pasar a movimiento reducido o si se pierde el contexto: se liberan geometrías, materiales, textura, renderer y se quita el canvas (queda el póster). `@media (scripting: none)` y movimiento reducido ocultan el canvas por CSS. Canvas `aria-hidden`; sin controles interactivos.

## Archivos
`src/lib/clinica-alba-maqueta.ts` (+ `.test.ts`), `src/scene/clinica-alba-maqueta.ts`, `src/pages/es/muestras/clinica-alba/maqueta.svg.ts` (nuevos); `src/scripts/clinica-alba.ts`, `src/scripts/clinica-alba-motion.ts` (se quitó el Ken Burns), `src/pages/es/muestras/clinica-alba/index.astro`, `src/styles/clinica-alba.css`, `e2e/clinica-alba.spec.ts`.

## Cómo probarla
- `npx vitest run` (361 pruebas, 12 nuevas de la maqueta), `npx astro check`, `npx astro build`.
- `npx playwright test e2e/clinica-alba.spec.ts`: canvas con `is-3d`, `data-progress` cambia con el scroll, 4 GB/4 núcleos sí monta, 2 GB y movimiento reducido se quedan en el póster sin pedir el chunk 3D, sin JS solo el póster, axe.
- A mano: abrir la portada y bajar despacio por «Así son nuestros espacios».

## Resultados
- Chunk 3D: `clinica-alba-maqueta` 3.5 KB gz + `WebGLRenderer` compartido 133.2 KB gz + `studio-look` 1.4 KB gz = **137 711 B gz (134.5 KB)**, bajo el tope de 140 KB.
- Script principal de la clínica 1.8 KB gz (antes ~1.6); chunk de movimiento 1.3 KB gz (antes 1.2). Póster SVG 62 KB (7.8 KB gz).

## Decisiones y pendientes
- El póster es el consultorio (estado final); al montar el 3D con la sección aún abajo, el primer cuadro es la recepción y el cambio se cubre con el fundido de 600 ms.
- Sin entorno PMREM: con materiales mate casi no aporta y ahorra trabajo; la luz es hemisferio + principal.
- Pruebas e2e escritas pero sin correr en esta tanda; la escena 3D no se revisó en un navegador (solo el póster, rasterizado).
