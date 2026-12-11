# Fondo de las secciones

Rama `fondo-secciones` (sale de `sol-clic`). Pedido de Jalil: «el fondo de abajo es negro y aburrido».

## Qué hace

El cielo del hero sigue detrás del contenido en todas las páginas con `Base.astro` (5 idiomas):

- **Cielo real**: recorte del mismo equirectangular del hero, con la Vía Láctea, ya atenuado
  (`public/backdrop/v1/sky-1348.webp`, 26 KB, `scripts/backdrop-sky.py`). Mismos créditos que el hero.
- **Nebulosas**: dos brillos muy tenues en CSS con la paleta del sitio (ámbar `#c8a24a` y acero `#5d7a94`).
- **Estrellas en 3 capas** (canvas 2D, se dibujan una vez). El parallax solo mueve cada capa con
  `transform`: lejos 0.04, media 0.09, cerca 0.16 del scroll. Cada capa es un mosaico de 2× el alto
  de la ventana que cicla sin costura (`src/lib/backdrop.ts`, probado).
- **Titileo**: dos lienzos a media resolución con 9 estrellas cada uno; su `opacity` late desfasada.
- **Estrella fugaz**: rara, la primera a los 8–15 s y luego cada 35–90 s, 0.6–1.1 s de vida (WAAPI,
  transform/opacity). El reloj solo corre con la pestaña visible y el fondo a la vista.

## Legibilidad

- Desde 1024 px una máscara baja el fondo al 50 % detrás de la columna de contenido; en móvil todo
  el fondo va al 80 %.
- Las tarjetas son opacas. El peor caso de texto secundario (`#8fa3b5`) sobre el punto más claro de
  la Vía Láctea queda arriba de 4.5:1. axe limpio en todas las páginas.

## Rendimiento

- Componente `src/components/Backdrop.astro`; la lógica va en un chunk aparte
  (`src/scene/backdrop.ts`, 2.2 KB gz) que llega después de `load` y en un momento ocioso. En el
  inicio espera al primer scroll (o 7 s), para no competir con la escena 3D. El chunk del hero no cambia
  (146.9 KB gz).
- Se pausa con la pestaña oculta y mientras el hero tapa la ventana (`.is-covered`).
- Con reduced-motion, Save-Data o equipos de ≤2 núcleos o ≤2 GB: un cuadro fijo, sin parallax, titileo
  ni fugaces (`data-mode="static"`).
- 60 fps con CPU 4x haciendo scroll en `/services/` y bajo el hero, a 1280 y en Pixel 7.
- Lighthouse móvil del inicio: el modo simulado de Lighthouse es bimodal en el inicio, con o sin
  fondo (75 o 95 según dónde caiga el arranque de la escena 3D). En una A/B intercalada de 6 corridas
  por lado, sin fondo da mediana 75.5 y con fondo 81.5
  (`referencias/capturas/fondo-secciones/lighthouse-ab.txt`). Con throttling aplicado (devtools) da 96. CLS 0.

## Pruebas

- `src/lib/backdrop.test.ts`: densidad y rangos por capa, mosaico sin costura, recorrido del cielo,
  frecuencia de las fugaces y modo estático.
- `e2e/backdrop.spec.ts`: se monta en 6 páginas de los 5 idiomas, es decorativo, el chunk llega después
  de `load`, la imagen es la propia (≤ 40 KB), el parallax va a distinto paso por capa, una fugaz entra y
  sale, y con reduced-motion queda fijo.
