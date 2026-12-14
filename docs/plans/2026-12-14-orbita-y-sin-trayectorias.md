# Plan: órbita alrededor del planeta enfocado y escena sin trayectorias

- Fecha: 2026-12-14 · Rama: `claude/project-thread-igsqn1` · Pedidos de Jalil en el proyecto de Claude:
  «al enfocar un cuerpo celeste con la cámara, que se pueda mover la cámara alrededor del cuerpo celeste» y
  «Elimina las trayectorias de los planetas».

## Qué se hace

1. **Órbita**: con un planeta enfocado, arrastrar sobre la escena gira la cámara a su alrededor (azimut libre,
   elevación acotada a ±1.2 rad). Con el dedo solo cuenta el gesto horizontal (`touch-action: pan-y`), para no romper
   el scroll. En el menú, cuatro botones ↑ ← → ↓ como alternativa sin arrastre (WCAG 2.5.7) y con teclado. Cambiar de
   planeta o volver a la vista general reinicia la órbita.
2. **Panel en escritorio**: se abre a la izquierda de los botones para que el planeta enfocado siga a la vista.
3. **Sin trayectorias**: fuera las líneas de órbita de la escena 3D, del póster calculado y de los SVG sin WebGL.
