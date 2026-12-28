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

## Texturas de los planetas — Solar System Scope (CC BY 4.0)
- Fuente: https://www.solarsystemscope.com/textures/ · Licencia: https://creativecommons.org/licenses/by/4.0/
- Crédito en `/credits` (5 idiomas): «Solar System Scope (CC BY 4.0), basado en datos de la NASA», con enlace a la licencia y la aclaración de su propia página: algunas zonas son terreno ficticio y los colores están ajustados. Se indica que se modificaron (KTX2, empaque en pares, anillo promediado), como pide CC BY.
- Archivos (en `referencias/planetas/`, fuera de git): 8k_earth_daymap, 8k_earth_nightmap, 8k_earth_clouds, 8k_earth_specular_map.tif, 8k_mercury, 4k_venus_atmosphere, 8k_mars, 8k_jupiter (4096 px real), 8k_saturn (4096 px real), 8k_saturn_ring_alpha.png, 2k_uranus, 2k_neptune. Al repo solo van los KTX2 de `public/planets/v1/` (`tools/planets/`).
- Licencia verificada por Jalil (con Claude, app) el 2026-12-11: CC BY 4.0 sin excepción para la Tierra.

## Asteroides
- Hechos para este sitio con `tools/blender/asteroids.py` (procedurales). Decodificador meshoptimizer (MIT, Arseny Kapoulkine) servido en el chunk de rocas.

## Inmuebles dinámicos (demo `/demos/inmuebles-dinamicos`, ficha `/services/inmuebles-dinamicos`)
- Plano: departamento faf4f871 de «Swiss Dwellings», Archilyse AG, Zenodo, DOI 10.5281/zenodo.7070952, **CC BY 4.0**. Modificado (convertido a modelo 3D con `swiss_dwellings.py` del prototipo: muros recortados en los vanos, coordenadas desplazadas; amueblado). Atribución en la ficha, en la demo (menú, pantalla de carga y pie) y en `/credits`.
- Muebles: modelos de Poly Haven, **CC0** (side_table_01, modern_coffee_table_01, potted_plant_02, wooden_table_02, dining_chair_02, modern_ceiling_lamp_01). Se acredita aunque CC0 no lo exige.
- Exterior (v2): modelos y texturas de Poly Haven, **CC0** (street_lamp_01, outdoor_table_chair_set_01, planter_box_01, potted_plant_04, throw_pillows_01, ceramic_vase_01, texturas de muros, fachada, camino y grava) y cielo HDRI «kloofendal_48d_partly_cloudy_puresky» (Poly Haven, **CC0**), servido como `cielo.jpg`.
- Cuadros, pasto, deck y otras texturas propias: generadas por Jalil en la web de Higgsfield (plan ilimitado, sin créditos de API).
- Pisos y demás muebles: generados por el prototipo (sin licencias de terceros).

## Código y fuentes
| Recurso | Autor | Licencia | Dónde |
|---|---|---|---|
| three.js r187 | three.js authors | MIT | escena 3D |
| Transcodificador Basis Universal (`public/vendor/basis-r187/`) | Binomial LLC | Apache-2.0; su NOTICE va en `NOTICE.txt` junto al archivo y en `/credits` (§4(d)) | lector KTX2 (`src/scene/ktx2.ts`) |
| Astro | Astro | MIT | sitio |
| Tailwind CSS | Tailwind Labs | MIT | estilos |
| Saira, Saira Condensed (Fontsource) | Omnibus-Type | SIL OFL 1.1 | tipografía |
| IBM Plex Sans Arabic, IBM Plex Sans Devanagari (Fontsource; TTF de Expo Google Fonts en el build) | IBM | SIL OFL 1.1 | tipografía en árabe e hindi, y sus tarjetas OG |
| Sofia Sans, Sofia Sans Condensed (Fontsource) | Lettersoup | SIL OFL 1.1 | tipografía en ruso y sus tarjetas OG |
| Noto Sans SC, Noto Sans JP (Fontsource) | Adobe, Google | SIL OFL 1.1 | tarjetas OG en chino y japonés (solo en el build) |
| harfbuzzjs, bidi-js | HarfBuzz; Jason Johnston | MIT | composición de las tarjetas OG en árabe e hindi (solo en el build) |
| three.js addons (GLTFLoader, PointerLockControls, OrbitControls, RoomEnvironment, decodificador meshopt) | three.js authors / Arseny Kapoulkine | MIT | visor de Inmuebles dinámicos |
| Tiptap, ProseMirror y demás bibliotecas de `public/inkeleon/v1/app.js` | Tiptap GmbH, Marijn Haverbeke y otros | MIT (lista completa en `public/inkeleon/v1/THIRD_PARTY_NOTICES.txt`) | demo de Inkeleon |
| KaTeX | KaTeX | MIT | ecuaciones de la demo de Inkeleon |
| Bricolage Grotesque, Source Serif 4, Atkinson Hyperlegible | sus autores, Adobe, Braille Institute | SIL OFL 1.1 | fuentes de la demo de Inkeleon |
| Mammoth, markdown-it | Michael Williamson; Vitaly Puzrin y Alex Kocharin | BSD-2-Clause; MIT | importar archivos en la demo de Inkeleon |
| Elementos orbitales medios | E. M. Standish, NASA/JPL | NASA/JPL | posiciones de los planetas |

## Herramientas fuera de línea (no se distribuyen)
- Bake del cielo: Python con numpy (BSD-3) y Pillow (MIT-CMU); ffmpeg (LGPL/GPL) para leer el EXR.
- KTX2: encoder WASM de Basis Universal (Apache-2.0) — pendiente de decidir cómo se instala (ver la ficha `docs/features/2026-12-10-cielo-real.md`).

## Pendiente
- (nada)
