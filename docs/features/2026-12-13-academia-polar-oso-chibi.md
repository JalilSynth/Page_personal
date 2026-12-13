---
feature: academia-polar-oso-chibi
fecha: 2026-12-13
estado: experimental   # vitest y e2e pasan; falta verlo en un teléfono real
reutilizada: sí        # cámara, arranque diferido, respaldo fijo y sombra de contacto de academia-polar-oso (2026-12-12)
---
## Qué
El osito del hero de Academia Polar (`/es/muestras/academia-polar`) se rehizo dos veces el mismo día, por pedido de Jalil:
1. Los brazos se veían como palos rígidos → esqueleto con articulaciones y saludo con principios de animación.
2. Nueva referencia (ilustración de un oso chibi saludando): **oso polar original de pie, sin ropa**, cabeza grande y redonda (más ancha en los cachetes), orejitas con interior rosado, ojos grandes con dos brillos, hocico crema, boca abierta con lengüita, mejillas rosas, barriga crema, extremidades cortas y suaves, **contorno oscuro** y sombreado plano de dos tonos. Pose de la referencia: una pata en la cadera y la otra libre; saluda con la palma (con cojinetes) al frente.

Animación (principios de animación de personajes):
- **Reposo vivo**: respira con volumen constante, pasa el peso de una pierna a la otra (la cadera se ladea, el pecho compensa, la cabeza llega tarde y una rodilla se afloja), parpadea (a veces doble) y la mirada se reparte entre cuello y cabeza.
- **Saludo** (3.1 s, al llegar y cada vez que lo tocan): anticipación, arco con el codo doblado, acción superpuesta (hombro → codo → muñeca con retraso; la pata llega floja), la palma gira al frente, ojitos felices, cabeza ladeada y rebote al terminar.
- **Secundario**: orejas con resortes.
- **Sin choques** (3.ª ronda, Jalil vio el brazo atravesar la cara): el saludo va con el brazo hacia afuera y la pata junto a la parte baja del cachete (la cabeza le cuelga encima al hombro: más arriba la atravesaría). El codo se dobla después que el hombro al subir y sigue doblado al bajar, y el meneo hacia adentro está acotado. La mano en la cadera y el brazo suelto quedan apoyados en el costado. `cinematica`/`alMundo`/`aReposo` (cinemática directa pura) y una prueba revisan 60 cuadros por segundo del reposo y el saludo contra las SDF de cabeza y cuerpo.

## Cómo
- **Modelo por código** (`src/lib/academia-polar-modelo.ts`): cada pieza (cabeza, cuerpo, 2 brazos, 2 piernas) es una SDF de elipsoides y conos redondeados con unión suave; en el navegador se malla con *surface nets* (un vértice por celda + un paso de Newton a la superficie). ~18 000 vértices, ~60 ms en escritorio, una pieza por tarea. Colores por vértice. Ojos, nariz, boca y cojinetes son esferas rígidas pegadas a la superficie (`alFrente`).
- **Esqueleto** (`src/lib/academia-polar-rig.ts`): 19 huesos; pesos calculados por vértice (cadenas con transiciones anchas: codos y rodillas se doblan en curva). `poseOso`, `brazoSaludo`, `resorte` son puros y probados.
- **Escena** (`src/scene/polar-oso-scene.ts`): `SkinnedMesh` + `MeshToonMaterial` con rampa de dos tonos; **contorno** con casco invertido (la misma malla inflada por la normal tras la piel, dibujada por dentro), que también marca brazo sobre cuerpo como en una ilustración. Sin tone mapping.
- **Sin descargas 3D**: se quitaron `oso.glb`, sus texturas, `glb-mini.ts` y el script de Blender (quedan en el historial).
- **Póster v3** = cuadro 0 de la escena: `CHROMIUM=/opt/pw-browsers/chromium node tools/academia-polar-oso/capturar.mjs poster`. `... capturar.mjs gif <carpeta>` saca los cuadros del GIF de revisión.
- `academia-polar-motion.ts`: tocar al oso lo hace saludar otra vez.

## Peso
Chunk `polar-oso-scene` 7.6 KB gz (antes 2.9 KB + 301 KB de modelo y texturas). Póster AVIF 12 KB (400) y 14 KB (600).

## Cómo probarla
- `npx vitest run src/lib/academia-polar` (malla cerrada y orientada, proporciones, colores, pesos, saludo, resorte, sin choques cuadro por cuadro).
- `npx playwright test e2e/academia-polar.spec.ts`: 22/22 aquí (Chromium sin interfaz, SwiftShader).

## Pendientes
- Verlo en un teléfono real (mallado en el hilo principal: ~200 ms estimados en gama media, repartidos en 6 tareas).
- Si se quiere más detalle: rayitas de dedos en los pies y un mechón en la cabeza.
