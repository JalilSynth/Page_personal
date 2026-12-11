---
feature: planetas-texturas
fecha: 2026-12-11
estado: experimental
---
# Planetas con texturas reales (segundo paso de hero-realista)

- **Qué:** los 8 planetas cambian, al cargar, de color plano a los mapas de Solar System Scope (CC BY 4.0,
  basados en datos de la NASA). Créditos en `/credits` (5 idiomas) y `docs/credits.md`.
- **Pipeline:** `tools/planets/bake.py` (remuestreo en luz lineal, empaque) → `tools/planets/encode.mjs`
  (ETC1S con mipmaps, encoder compartido) → `public/planets/v1/` (caché inmutable en `_headers`).
- **Peso:** móvil (todo 1K) 788 KB; escritorio grande 1.97 MB (2K solo Tierra, Marte, Júpiter, Saturno).
  La regla de 2K vive en `src/lib/texres.ts`, compartida con el cielo.
- **Materiales** (`src/scene/planets.ts`, chunk perezoso 2.2 KB gz):
  - Tierra: día + máscara especular (alfa) y noche + nubes (alfa): 2 texturas. Nubes giran aparte,
    luces solo del lado de noche, brillo del Sol en el océano, borde azul de atmósfera.
  - Venus (atmósfera) y gigantes con oscurecimiento del limbo; Saturno con anillo de alfa real y la sombra
    del planeta sobre el anillo.
  - Exposición por distancia `src/lib/exposure.ts`: 1/√a (orden de brillo real, Neptuno visible).
  - Luz del Sol: el tinte del estilo, 70 % hacia el blanco. Lo mismo para las rocas.
- **Lector KTX2:** elige formato con alfa (ETC2 RGBA, BC3, BC7) cuando el archivo trae alfa.
- **Depuración:** `PUBLIC_HERO_DEBUG=1 npm run build` expone `window.__heroDebug.focus('earth', 4)` para
  acercar la cámara; el build normal lo elimina (probado: 0 apariciones).

## Sol realista (Jalil, 2026-12-11: realista, con libertad en el brillo)
- Fotosfera en `hero.ts`: oscurecimiento del limbo (Eddington-Barbier, u = 0.6, más rojo al borde),
  granulación de ±5 % que hierve, fáculas y manchas con umbra y penumbra (distancia de cuerda: con `dot`
  en mediump salían poligonales). Centro en blanco cálido de pantalla, no una estrella cegadora.
- Corona: resplandor aditivo que cae rápido (el limbo siempre brilla más) y protuberancias tenues; termina
  en `HALO_REACH`, así que el ajuste para no entrar a la placa sigue igual. Con reduced-motion, quieto.
- El póster (sin WebGL) no cambia.

## Sol naranja estilizado (Jalil, 2026-12-11; reemplaza al realista)
- Disco: núcleo amarillo-naranja a borde naranja profundo, con el limbo de Eddington-Barbier, la
  granulación (±8 %), las fáculas y las manchas del realista. Licencia artística declarada en `/credits` ×5
  («visto desde el espacio, el Sol es blanco»).
- Corona naranja aditiva que respira (±12 %, ~9 s), espículas en el limbo y llamaradas procedurales: 11
  sectores con ciclos de 12–22 s; en cada ciclo ~6 de 10 encienden con altura (≤ 0.48 R), inclinación y
  forma nuevas, suben, se deshilachan con fbm y se disuelven. Mismo plano que mira a la cámara, sin
  partículas ni texturas. Todo dentro de `HALO_REACH` (el ajuste para no entrar a la placa no cambia).
- Corona pintada desde r = 0.9 bajo el disco: con perspectiva la silueta de la esfera no cae justo en r = 1 y
  quedaba una media luna sin corona en el limbo.
- Luz sobre planetas y rocas sin cambio (`--scene-sun-light` 70 % hacia el blanco).
- Póster: tokens `--scene-sun*` y `--scene-corona` en naranja. Reduced-motion: póster (y Sol quieto si la
  preferencia cambia con la escena abierta).

## Tormentas solares (Jalil, 2026-12-11: «que haya tormentas solares, lo veo muy aburrido»)
- Programador puro en `src/lib/storms.ts` (sin three, con pruebas en `storms.test.ts`): 4 arcos
  magnéticos vivos a la vez (nacen, crecen, brillan y colapsan; siempre queda al menos uno), una
  fulguración cada 6–15 s y una CME cada 20–40 s (la primera a los 7–11 s). Nunca todo a la vez: una
  fulguración no empieza a menos de 2.5 s del arranque de una CME. hero.ts copia el estado a uniforms.
- Disco: plages que laten alrededor de las manchas, manchas que derivan (rotación diferencial) y
  fulguraciones de dos cintas con núcleo cegador en la mancha que mejor se ve; la corona pulsa con ellas.
- Corona: llamaradas más altas (≤ 0.56 R) y frecuentes, intensidad que varía por zonas, arcos de 3 hebras
  con plasma que corre por ellas, y CME de tres partes (frente difuso con filamentos, cavidad, núcleo).
- La CME es lo único que pasa de `HALO_REACH`: hasta `uCmeMax` = min(2.0 R, 1.8 en móvil, espacio libre
  hasta la placa − 16 px) que calcula `fitHalo`; se desvanece del todo antes de ese borde.
- Reduced-motion: reloj del Sol quieto ⇒ eventos congelados (el cuadro fijo ya trae arcos).

## Textura dinámica del Sol (Jalil, 2026-12-11: «le falta una textura dinámica, se ve fuera de lugar»)
- Referencia: el diagrama clásico del sistema solar (Sol de fuego muy texturizado). Procedural, sin
  textura horneada: celdas de Voronoi 3D animadas (los puntos orbitan) sobre coordenadas con domain
  warping de fbm, carriles naranja-rojizo entre celdas brillantes, vetas de plasma (fbm crestado), grano
  fino y manchas grandes de temperatura. Limbo oscurecido con un filo amarillo y bruma en el borde;
  manchas irregulares. Tormentas sin cambio (el pulso de la fulguración ya no ensancha el halo).
- Póster SVG: `feTurbulence` sobre el disco para el mismo aspecto sin WebGL.

## Clic en el Sol (Jalil, 2026-12-11: «que un clic en el sol provocara una reacción»)
- Clic o toque (evento `click` en el hero, sin `preventDefault`: el scroll y la atracción de las rocas
  siguen igual) → rayo contra la esfera del Sol. Fulguración inmediata y más fuerte en el punto tocado,
  con pulso de la corona; si el punto está en el último cuarto del radio (μ < 0.68), además una CME
  rápida (5.5 s) y un arco que brotan en esa dirección.
- `storms.trigger(t, ángulo, μ)`: cooldown de 1.5 s y ningún evento aleatorio en los 4 s siguientes
  (pruebas en `storms.test.ts`). Enlaces, botones y la placa del texto tienen prioridad.
- Mano sobre el Sol en escritorio. Con reduced-motion no reacciona. El canvas sigue `aria-hidden` (es
  decorativo): el clic es un extra, no hay contenido que solo se alcance con él.

## Pruebas
- `src/lib/exposure.test.ts`, `src/lib/ktx2-format.test.ts` (alfa).
- `e2e/planets.spec.ts`: llegan después del LCP sin errores; móvil solo 1K y < 2 MB; reduced-motion no baja nada.
- `e2e/hero.spec.ts`: deja sin respuesta las texturas de planetas (prueba la escena).

## Pendiente
Nada del Sol; fusión a main con el sí de Jalil.
