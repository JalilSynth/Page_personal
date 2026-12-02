---
feature: encuadre-jupiter
fecha: 2026-11-30
estado: experimental
reutilizada: no
---
## Qué
La cámara del hero se gira sobre su órbita en el cinturón (mismo radio, mismo FOV) para encuadrar a Júpiter
a la izquierda del Sol. Regla (`frameElongation`): tope en 90 % (`JUPITER_FRAME`) de la elongación máxima
visible; si con eso el borde de Júpiter queda a menos de un radio suyo (px de pantalla) de la placa del texto,
se acerca al Sol hasta cumplir el margen. Se calcula al cargar y al redimensionar, en la escena 3D y en el
póster. La fase sale de la geometría real; la luz no se toca.

## Por qué
Decisión de Jalil (2026-11-30): física real con sombra visible en Júpiter sin tapar el texto. Reemplaza la
regla «exteriores solo al otro lado del Sol» de la spec (`docs/design/2026-11-26-direccion-unsc.md`).

Fase: sin α = (r_cam / r_J) · sin ε, con r_cam = 10.36 y r_J = 14.86 (unidades comprimidas).
Medido en la escena 3D (Chromium, SwiftShader):

| Vista | ε | α | Sombra | Hueco a la placa / radio |
|---|---|---|---|---|
| 16:10 (1440×900) | 34.3° | 23.2° | ~4 % | 28.2 / 28.1 px |
| 16:9 (1600×900) | 45.8° | 30.0° | ~7 % | 47.2 / 31.2 px (manda el 90 %) |
| 3:2 (1200×800) | 12.6° | 8.7° | ~0.6 % | 23.5 / 22.5 px |
| Móvil (390×844) | 17.7° | 12.3° | ~1 % | placa debajo (manda el 90 %) |

## Archivos
- `src/lib/orbits.ts`: `longitude`, `orbitAngle(p, day, camLon)`, `phaseAngle`, `JUPITER_FRAME`,
  `frameElongation`, `distToRect`.
- `src/scene/hero.ts`: `frameJupiter()` en `fit()` con la proyección de la cámara y la placa
  (`.hero__plate`) medida en el DOM; el `ResizeObserver` también observa la placa.
- `src/lib/poster.ts` (nuevo): geometría del póster compartida por el build y el navegador; `posterCam`.
- `src/components/HeroPoster.astro`: build con la vista 16:10 (`VIEW_16_10`, se queda sin JS) y un script que
  reencuadra con `getScreenCTM()` del SVG recortado. Solo se mueven los planetas; el cinturón lejano se queda
  como salió del build (su distribución es uniforme en longitud).
- `src/lib/orbits.test.ts`: pruebas de `orbitAngle` con cámara, de la fase y de `frameElongation`.

## Cómo probarla
- `npm test`.
- `npm run dev` y abrir `/` en 16:10, 16:9, 3:2 y móvil, con y sin `prefers-reduced-motion` (póster):
  Júpiter a la izquierda del Sol y a por lo menos un radio de la placa.
