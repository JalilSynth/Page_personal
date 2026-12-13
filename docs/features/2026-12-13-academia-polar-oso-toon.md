---
feature: academia-polar-oso-toon
fecha: 2026-12-13
estado: experimental   # vitest y e2e del osito corren; falta verlo en un teléfono real
reutilizada: sí        # modelo, cámara, arranque diferido y respaldo fijo de academia-polar-oso (2026-12-12)
---
## Qué
El osito del hero de Academia Polar (`/es/muestras/academia-polar`) se rehízo porque sus brazos se veían como palos rígidos:
- **Esqueleto de 22 huesos**: raíz (cadera) → columna → pecho → cuello → cabeza → orejas y borla del birrete; hombro → codo → muñeca en los dos brazos; cadera → rodilla → pie en las dos piernas; dos huesos en la punta de la bufanda.
- **Saludo con todo el cuerpo** (3.1 s) siguiendo los principios de animación: anticipación (se encoge y recoge el brazo), estirar y apretar con volumen constante, arcos (el codo va doblado al subir y bajar, nunca pasa estirado), acción superpuesta (hombro → codo → muñeca con retraso: la pata se deja llevar), ojitos felices entrecerrados, cabeza ladeada hacia la pata, pataleo chiquito y rebote al terminar.
- **Movimiento secundario con resortes**: orejas que rebotan tras la cabeza, bufanda y borla como péndulos.
- **Reposo vivo**: respira con volumen constante, se mece despacio y la mirada se reparte entre cuello y cabeza.
- **Estilo caricatura pintada** (dirección de Jalil, en el espíritu de los juegos con cel shading; oso original): `MeshToonMaterial` con rampa de dos tonos de borde suave, sombras frías por la luz de cielo lila y un borde de luz en la silueta. Sin texturas.
- Tocar o hacer clic en el osito lo hace saludar otra vez.

## Cómo
- `src/lib/academia-polar-rig.ts` (puro, con pruebas): huesos, pesos por vértice calculados al cargar (cadenas con transiciones anchas, máscaras suaves para el brazo izquierdo y las piernas que están fundidos con el cuerpo, orejas, bufanda y borla), `poseOso`, `brazoSaludo` y `resorte`.
- `src/scene/polar-oso-scene.ts`: las mallas con piel se descuantizan y pasan a `SkinnedMesh` con un `Skeleton` compartido; ojos y rasgos van rígidos en el hueso de la cabeza (el parpadeo sigue aplastando los ojos). Sin AgX (`NoToneMapping`): colores planos.
- El GLB es el mismo (`public/models/academia-polar/v1/oso.glb`); se quitaron `pelo.webp` y `pelo-n.webp` (~59 KB menos).
- Póster nuevo (`public/samples/academia-polar/v2/`) = cuadro 0 de la misma escena, así el canvas se funde sin salto: `CHROMIUM=/opt/pw-browsers/chromium node tools/academia-polar-oso/capturar.mjs poster` (levanta su propio Vite y usa `tools/academia-polar-oso/escena.html`). `... capturar.mjs gif <carpeta>` saca los cuadros del GIF de revisión.
- `academia-polar-motion.ts`: `pointerdown` en el canvas reinicia el saludo si no está saludando.

## Peso
JS de la escena sube unos KB por el skinning y el rig (three ya incluye `SkinnedMesh`). Descarga 3D: solo el GLB (242 KB). Póster AVIF: 13 KB (400) y 16 KB (600).

## Cómo probarla
- `npx vitest run src/lib/academia-polar` (rig: pesos normalizados, sin saltos en el codo, saludo, desfase muñeca/codo, resorte).
- `npx playwright test e2e/academia-polar.spec.ts`: 19 de 22 pasan aquí. Fallan 2 que ya fallaban antes del cambio (mismo resultado con `main`): «osito 3D del hero…» no ve el pedido del chunk en `asked`, y «sin gesto arranca solo a los ~4 s» es intermitente (contexto destruido por navegación).

## Pendientes
- Verlo en un teléfono real (skinning de ~6 000 vértices: barato, pero no medido).
- Si se quiere más «pincel», una textura de trazos suaves de 64 px sobre el color de vértice costaría poco.
