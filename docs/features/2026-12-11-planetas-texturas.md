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

## Pruebas
- `src/lib/exposure.test.ts`, `src/lib/ktx2-format.test.ts` (alfa).
- `e2e/planets.spec.ts`: llegan después del LCP sin errores; móvil solo 1K y < 2 MB; reduced-motion no baja nada.
- `e2e/hero.spec.ts`: deja sin respuesta las texturas de planetas (prueba la escena).

## Pendiente
Vista previa y capturas antes/después.
