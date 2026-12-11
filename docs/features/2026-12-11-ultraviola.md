---
feature: ultraviola
fecha: 2026-12-11
estado: experimental
---
# Ultraviola: motion site de muestra (fase 1, con modelo provisional)

- **Qué:** `/es/muestras/ultraviola`, audífonos ficticios. Recorrido 3D en 5 capítulos (diseño,
  almohadillas, drivers, batería, luces) que avanza con el scroll; puntos anclados al modelo (HTML
  proyectado 3D→2D, aria-hidden: el texto completo está en cada capítulo); en el capítulo de luces la
  tira y los anillos ciclan colores en shader.
- **Marca:** «Ultraviola», logo SVG propio (`src/lib/ultraviola-art.ts`), Barlow Condensed + Lexend (sin
  Fraunces). Paleta: negro de estudio y un solo acento verde ácido (lo que brilla bajo luz UV); el violeta
  vive solo en el LED. La primera versión violeta/cian la marcó el detector de impeccable (paleta de IA,
  degradado en el título, eyebrow sobre el h1): ahora limpio en 1280 y 390. Etiqueta «Sitio de muestra · marca ficticia» en cabecera, portada y pie. Sin Higgsfield todavía:
  0 créditos gastados en esta página.
- **Modelo provisional** hecho por código en Blender (`tools/blender/ultraviola.py`, ver su README) y
  empacado con meshopt (`tools/gltf/pack-mesh.mjs`, 134 KB). El final (fotos → Meshy → limpieza) lo
  reemplaza con los mismos nombres de malla.
- **Rendimiento:** póster AVIF (10 KB, precargado) como LCP; la escena entra en tiempo libre. Chunk propio
  de 135 KB gz que importa three desde `three/src/Three.js` para no partir el chunk 3D del inicio (sigue en
  141.9 KB). DPR ≤ 1.5 en móvil, sin sombras ni postprocesado, dibuja solo cuando cambia el scroll (o en
  bucle en el capítulo de luces), pausa fuera de pantalla y con la pestaña oculta, listeners pasivos.
- **Respaldo fijo** (capítulos con su imagen): reduced-motion (también por CSS), sin WebGL, Save-Data o gama
  muy baja (deviceMemory ≤ 2); en celular la escena baja de calidad (DPR ≤ 1.5, sin antialias) en vez de quitarse.
- **Sin JS:** el mismo respaldo fijo por `@media (scripting: none)` (sin clase del script, sin salto al cargar).
- **Lighthouse móvil (2026-12-11):** 93–98 / 100 / 100 / 100, LCP 1.0 s, CLS 0.
- **Rama:** `muestra-audio`, que incluye `hero-realista` (reusa `src/lib/glb.ts` y el pipeline): se fusiona
  después de esa.

- **Look de estudio (2026-12-11, por «se ven sacados de un videojuego»):** `src/scene/studio-look.ts`, reutilizable.
  Entorno de softbox oscuro prefiltrado con PMREM (0 bytes, sin HDR que bajar), tone mapping AgX, materiales
  físicos (plástico soft-touch grafito con clearcoat leve, cuero sintético con sheen, aluminio cepillado con
  relieve anisótropo), microrrelieve por ruido 3D sin UV (sirve igual con el modelo final), sombra de contacto
  horneada en lienzo y LED como difusor lechoso en vez de neón. Se quitaron la luz de contra violeta y la
  verde. Chunk: 135.1 → 137.1 KB gz. El realismo de forma llega con el modelo basado en la foto C.

- **Modelo v1 (2026-12-11, a partir de la foto C):** `tools/blender/ultraviola_c.py`, procedural y sin
  servicios de pago: copas octagonales facetadas con molduras de metal, tornillos y ranuras, almohadillas
  gruesas con costura, horquillas con huecos trapezoidales y perilla, diadema segmentada y tira LED. 29.6k
  triángulos, GLB de 235 KB (`public/models/ultraviola/v1/`), imágenes fijas en `public/samples/ultraviola/v1/`.
  Misma escala y origen que el provisional (más angosto, como la foto); los puntos anclados se movieron a
  las piezas nuevas. Comparación con la foto: `referencias/capturas/ultraviola-realismo/comparacion-c.png`.

## Pruebas
- `e2e/ultraviola.spec.ts`: etiqueta, escena 3D y punto anclado del capítulo de drivers, sin chunk del hero,
  sin desborde; reduced-motion sin modelo ni chunk 3D y con imágenes fijas; sin WebGL; sin JS (imágenes fijas, sin huecos); axe en los dos modos.

## Pendiente
Modelo final (pasos 2–4 del plan, con créditos aprobados por Jalil).

- **Carga ligera del look de estudio:** plástico y metal con MeshStandardMaterial (sin clearcoat), shaders con `compileAsync` y el entorno PMREM generado en la primera interacción (o a los 8 s), con luz de relleno mientras. Lighthouse móvil 95/100/100/100 (TBT 250 ms; con todo al cargar era 73). LED en verde ácido de la marca. Textos actualizados al modelo nuevo (copas facetadas, sin anillos de luz).
