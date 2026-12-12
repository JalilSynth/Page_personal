---
feature: academia-polar-3d
fecha: 2026-12-12
estado: experimental   # e2e escritos pero sin correr (los corre Jalil); pasa a viable cuando pasen
reutilizada: no        # sigue el patrón de tierra-alta-pot y ultraviola-scene; reutiliza src/scene/studio-look.ts
---
## Qué
Escena 3D protagonista en la sección «La ruta, de estrella en estrella» de Academia Polar (`/es/muestras/academia-polar`): un iceberg low-poly flota en agua tranquila bajo un cielo nocturno azul tinta con estrellas y dos cintas de aurora (menta y lila de la marca). La ruta del temario (primaria → secundaria → preparatoria → examen de ingreso) es un camino de estrellas que sube en espiral alrededor del hielo y se enciende estrella por estrella al bajar, mientras la cámara orbita despacio (unos 110°) y sube hasta mirar la cima, donde flota la estrella de la meta. Las estrellas de las tarjetas de la lista se encienden a la vez que las del camino 3D.

## Por qué
Darle a la muestra una pieza 3D con la misma receta que Tierra Alta y Ultraviola, sin perder el tono de la marca: brillante y amable (hielo blanco-azul, amarillo de la marca, cielo con la tinta de la marca), nada oscuro ni de «modo dramático».

## Cómo
- **Todo procedimental** en `src/lib/academia-polar-iceberg.ts` (puro, probado con vitest): caras del iceberg (anillos con ruido determinista, orientadas hacia afuera, color por altura), camino en espiral (`puntoRuta`), estrellas (4 grandes en los hitos y 4 chicas entre cada par), estrella «inflada» de 20 caras, tubo del camino (`tuboRuta`, en vez de TubeGeometry + curvas de three, que pesaban), cámara por avance (`camaraRuta`), cielo, aurora y una proyección en perspectiva.
- **Póster = estado final.** `posterSvg()` hace un mini render a SVG con la cámara de p = 1 (caras visibles ordenadas por profundidad con sombreado plano, agua translúcida sobre la parte sumergida, aurora en bandas, camino y estrellas encendidas). Hay dos pósters (8:5 en una columna y 4:5 a dos columnas, la misma proporción fija del escenario), así el canvas se funde encima (`.is-3d`, 600 ms de opacidad) sin salto de encuadre. ~13 KB cada uno en el HTML (≈3.6 KB gz).
- **Escena** (`src/scene/polar-iceberg-scene.ts`): MeshStandardMaterial con caras planas para el hielo, estrellas y camino; agua y cielo planos del color del póster (MeshBasicMaterial y color de fondo, sin tone mapping); aurora con ShaderMaterial de color único y opacidad que cae hacia arriba. Look de estudio: AgX (exposición 2), hemisferio suave + luz principal + contraluz lila, sombra de contacto horneada de `studio-look.ts` y su entorno de softbox (PMREM) diferido a la primera interacción o a los 8 s. Las estrellas y el trazo amarillo no pasan por el tone mapping para que el amarillo de la marca no se vuelva beige. Al encenderse, cada estrella cambia de lila a amarillo y da un saltito de 420 ms.
- **Scroll**: la «punta» de lectura (65 % de la ventana) recorre las estrellas de la lista; `avanceTramos` (en `academia-polar-ruta.ts`) da un avance por tramos que vale exactamente k/3 al llegar a la tarjeta k, así la estrella 3D y la de la tarjeta se encienden juntas aunque las tarjetas midan distinto. Listeners pasivos, un rAF por cuadro, se dibuja solo si cambia el avance o mientras dura un saltito. El avance se expone en `data-progress` del escenario (`1` en el HTML).
- **Diseño**: a dos columnas (≥ 56rem) el escenario va a la derecha, fijo (`position: sticky`) mientras se lee la lista; en una columna va arriba de la lista y solo se vuelve sticky cuando hay 3D. Con 3D, el trazo SVG de la lista se retira (opacidad 0).
- **Carga**: el script de la página carga `academia-polar-motion.ts` tras `load` y en reposo; ese módulo decide y hace `import()` de la escena (chunk `polar-iceberg-scene.*.js`) y compila con `compileAsync` antes del primer cuadro.
- **Respaldo fijo** (no se pide el chunk): `prefers-reduced-motion`, sin WebGL2, `navigator.deviceMemory ≤ 2` o Save-Data (`data-modo="fijo"`). No se mira `hardwareConcurrency` ni deviceMemory 4. Celular también tiene 3D: `setPixelRatio(min(dpr, 1.5))` y sin antialias con `(max-width: 48rem)`. El respaldo es el póster más el trazo SVG de la lista, completo.
- **Pausa y limpieza**: fuera de pantalla (IntersectionObserver) o con la pestaña oculta no se dibuja; en `pagehide` (sin bfcache), al activar «reducir movimiento» o al perder el contexto WebGL se liberan geometrías, materiales, entorno y renderer, se quita el canvas y todo vuelve al estado final.
- **Sin JS** (`@media (scripting: none)`): el póster y la lista completa. **Accesibilidad**: el canvas es `aria-hidden`; el póster es `role="img"` con descripción; no hay controles nuevos.

## Peso
- Escena: chunk propio `polar-iceberg-scene` 4.6 KB gz + `studio-look` 1.4 KB + `prng` 0.2 KB + el chunk compartido de three (`WebGLRenderer`, el mismo de Tierra Alta y Ultraviola) 133.2 KB = **139.4 KB gz** (139 399 bytes) al pedir el 3D.
- Movimiento (`academia-polar-motion`): 3.4 KB gz. Script de la página: 1.7 KB gz.

## Archivos
- `src/lib/academia-polar-iceberg.ts`, `src/lib/academia-polar-iceberg.test.ts` (nuevos)
- `src/scene/polar-iceberg-scene.ts` (nuevo)
- `src/lib/academia-polar-ruta.ts` (`avanceTramos` sustituye a `avanceRuta`, `hitoEncendido` y `desfaseTrazo`), `src/lib/academia-polar-dinamica.test.ts`
- `src/scripts/academia-polar-motion.ts` (la animación del trazo SVG se sustituye por el montaje de la escena 3D)
- `src/components/academia-polar/Ruta.astro` (escenario con los dos pósters), `src/styles/academia-polar-motion.css`
- `src/pages/es/muestras/academia-polar/index.astro` (texto de la sección)
- `e2e/academia-polar.spec.ts`

## Cómo probarla
- `npx vitest run`, `npx astro check`, `npx astro build`.
- `npx playwright test e2e/academia-polar.spec.ts` (la corre Jalil): canvas con `is-3d`, `data-progress` que cambia al bajar, reduced-motion y deviceMemory 2 sin chunk, deviceMemory 4 + 4 núcleos con 3D, sin JS solo póster.
- A mano: bajar por la ruta y ver la cámara rodear el iceberg; activar «reducir movimiento» con la página abierta (vuelve el póster).

## Decisiones y pendientes
- El trazo SVG de la lista ya no se anima: con 3D se oculta y sin 3D queda completo (respaldo fijo). Las estrellas de las tarjetas siguen encendiéndose, ahora al ritmo del camino 3D.
- Revisado a ojo solo con capturas fuera del sitio (SwiftShader, sin servidor): encuadre, colores y estados p = 0 / 0.5 / 1. No se vio en un teléfono real ni el fundido sobre el póster en el navegador.
- El presupuesto de 140 KB gz queda justo (139.4 KB): casi todo es el chunk compartido de three. Añadir otra clase de three a esta escena lo rebasaría.

## Nota 2026-12-12 (osito 3D del hero)
Ver `2026-12-12-academia-polar-oso.md`. El iceberg ya no usa `studio-look` ni el entorno PMREM: renderer y sombra de contacto vienen de `src/scene/polar-comun.ts`, compartido con el osito. El iceberg tampoco monta durante la carga: arranca después del osito, con el primer gesto o a los 4 s y en un momento ocioso. Peso nuevo del iceberg: 4.4 + 0.5 + 0.2 + 133.2 = 138.4 KB gz.
