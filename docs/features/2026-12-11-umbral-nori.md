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

## Pruebas
- `e2e/umbral-nori.spec.ts`: carta completa con precio y alérgenos, leyenda de crudo, teclado (pestañas,
  filtro, carrusel), explosión, pedido simulado, axe; reduced-motion sin giro ni explosión.

## Pendiente
Rollo de estilo con GPT Image (espera el sí de Jalil al estilo y a los créditos), recortes por capa, video del
hero (Seedance, ≤ 72 frames por capítulo), Lighthouse móvil.
