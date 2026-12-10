# Créditos y licencias del sitio

Fuente de verdad de lo que se muestra en `/credits` (`src/views/Credits.astro`, 5 idiomas).
Los créditos de los sitios de muestra van aparte, en `/samples/credits` (`src/lib/samples.ts`).

## Cielo del hero — NASA/Goddard SVS, Deep Star Maps 2020
- Fuente: https://svs.gsfc.nasa.gov/4851 (desde el 2026-12-16 el SVS se muda a science.nasa.gov; los enlaces viejos redirigen).
- Archivo: `starmap_2020_8k.exr` (plate carrée ICRF/J2000, 0h al centro, la AR crece a la izquierda, EXR half-float lineal). Se guarda en `referencias/nasa-svs-4851/` (fuera de git). Al repo solo van las texturas convertidas (`public/sky/v1/`).
- Catálogos: Hipparcos-2, Tycho-2 y Gaia DR2 (huecos con UCAC3 y Yale BSC). La Vía Láctea sale de los mismos catálogos.
- Licencia: «All of our content is in the public domain (unless otherwise noted)» (SVS, ayuda). Lineamientos de medios de la NASA: reconocer a la NASA como fuente, **no sugerir respaldo** y **no usar el logo** (meatball/worm), que no es de dominio público.
- Crédito literal que pide la página (se reproduce tal cual, en inglés):
  > NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC. Constellation figures based on those developed for the IAU by Alan MacRobert of Sky and Telescope magazine (Roger Sinnott and Rick Fienberg).

  No usamos las figuras de constelaciones (son otro archivo), pero la línea va completa porque así la pide la fuente.
- Nota en la página: «Its use does not imply any endorsement, review or approval by NASA.»
- Revisado: 2026-12-10 (página 4851 y ayuda del SVS; Images and Media de nasa.gov).

## Gaia DR2 — ESA/Gaia/DPAC
- Crédito: «ESA/Gaia/DPAC», según https://gea.esac.esa.int/archive/documentation/GDR2/Miscellaneous/sec_credit_and_citation_instructions/ (enlazado desde la 4851).

## Código y fuentes
| Recurso | Autor | Licencia | Dónde |
|---|---|---|---|
| three.js r187 | three.js authors | MIT | escena 3D |
| Transcodificador Basis Universal (`public/vendor/basis-r187/`) | Binomial LLC | Apache-2.0; su NOTICE va en `NOTICE.txt` junto al archivo y en `/credits` (§4(d)) | lector KTX2 (`src/scene/ktx2.ts`) |
| Astro | Astro | MIT | sitio |
| Tailwind CSS | Tailwind Labs | MIT | estilos |
| Saira, Saira Condensed (Fontsource) | Omnibus-Type | SIL OFL 1.1 | tipografía |
| Elementos orbitales medios | E. M. Standish, NASA/JPL | NASA/JPL | posiciones de los planetas |

## Herramientas fuera de línea (no se distribuyen)
- Bake del cielo: Python con numpy (BSD-3) y Pillow (MIT-CMU); ffmpeg (LGPL/GPL) para leer el EXR.
- KTX2: encoder WASM de Basis Universal (Apache-2.0) — pendiente de decidir cómo se instala (ver la ficha `docs/features/2026-12-10-cielo-real.md`).

## Pendiente
- Texturas de los planetas (plan hero-realista): se agregan aquí y en `/credits` cuando entren.
