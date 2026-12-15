---
feature: umbral-nori
fecha: 2026-12-11
estado: experimental
---
# Umbral Nori: sushi de autor de muestra (fase 2, con ilustraciones provisionales)

- **Qué:** `/es/muestras/umbral-nori`. Carta completa (6 rollos: 3 en tempura y 3 crudos; 3 entradas:
  camarones roca, baby squids, kushiage de queso; 4 mochis) con nombres de autor, descripción, precio de
  ejemplo en MXN y alérgenos; leyenda de pescado crudo en los crudos. JSON-LD Restaurant + Menu.
- **Nombre verificado** (búsqueda web 2026-12-11): «Umbral Nori» no aparece como negocio ni marca; nada
  copiado de Novanta ni de otras marcas. Logo SVG propio, Young Serif + Karla (sin Fraunces), etiqueta
  «Sitio de muestra · marca ficticia».
- **Carta giratoria:** pestañas Rollos (filtro Todos/Tempura/Crudos), Entradas y Postres; carrusel en abanico
  con CSS transform (sin WebGL). Al elegir un platillo, **vista explosionada**: las capas se separan (rollos:
  topping, salsa, empanizado en los de tempura, arroz, nori, relleno; entradas: pieza y componentes; mochis:
  abierto con su relleno) con etiquetas HTML, precio y «Pedir» (simulado, anuncia en región viva).
- **Accesibilidad:** pestañas ARIA con flechas, carrusel con flechas y botones, aria-pressed, etiquetas como
  lista ordenada. Reduced-motion: sin giro ni explosión, lista con ingredientes. Solo la ilustración se
  atenúa en el abanico (el texto conserva AA) y los botones no se enciman (target-size).
- **Provisional:** ilustraciones por código (`src/lib/umbral-nori-art.ts`), en el lugar de los recortes con
  GPT Image 2.6 y del video del hero con Seedance, que esperan la aprobación del estilo y de los créditos.
- **Rendimiento (Playwright, 390 px, CPU 4x, 4G simulado):** LCP 0.7 s (el título), CLS 0, cuadros a 16.7 ms.

- **Sin JS (o si el script falla):** la carta completa como lista (cada platillo con capas, precio y
  alérgenos), sin pestañas, carrusel ni «Pedir» que no harían nada. Va con `@media (scripting: none)`, no con
  una clase del script, para que con JS no haya salto al cargar.
- **Recortes reales listos para llegar (0 créditos):** `scripts/umbral-nori-assets.mjs` toma
  `referencias/umbral-nori/recortes/<platillo>/<nombre>.png` (cuadrados, con alfa, alineados al viewBox
  400×400 en posición armada), valida, los pasa a WebP 800 px en `public/samples/umbral-nori/v1/` y escribe
  `src/data/umbral-nori-assets.json`. `dishSvg` usa el recorte donde exista (`full` para hero y carrusel;
  `<k>-<tipo>` por capa en la vista explosionada) y dibuja por código lo que falte. Nombres por platillo:
  `expectedAssetNames()` o `node scripts/umbral-nori-assets.mjs --dry-run`. Caché inmutable en `_headers`.
- **Lighthouse móvil (2026-12-11):** 99–100 / 100 / 100 / 100, LCP 0.9 s, CLS 0.

## Pruebas
- `e2e/umbral-nori.spec.ts`: carta completa con precio y alérgenos, leyenda de crudo, teclado (pestañas,
  filtro, carrusel), explosión, pedido simulado, axe; reduced-motion sin giro ni explosión; sin JS, lista
  completa con axe limpio.
- `src/lib/umbral-nori-art.test.ts`: manifiesto vacío = vectorial idéntico; `full` y capas parciales.

- **Fotos reales de los 13 platillos (2026-12-15, 0 créditos):** generadas en higgsfield.ai (Nano Banana,
  1:1, modo ilimitado) con prompts de solo texto («cutout on a plain pure white background … 35 degrees from
  above»), una foto `full` y una por capa. `scripts/umbral-nori-align.py` quita el fondo con rembg, aplana
  semillas/salsas/coberturas a la perspectiva 3/4 de los rollos y las centra en la posición armada. Arroz y
  nori de los rollos se reusan del Umbral. Crudas y recortes viven en `referencias/umbral-nori/` (git-ignorado).

## Pendiente
Video del hero (Seedance, ≤ 72 frames por capítulo).
