---
feature: placa-vidrio
fecha: 2026-11-30
estado: experimental
reutilizada: no
---
## Qué
La placa del hero es un panel de vidrio sobre la escena: fondo `--surface-glass` (86 % de `--color-surface`)
con `backdrop-filter: blur(10px)`. Lo que pasa detrás (el Sol, la Tierra, las rocas) se ve difuminado.

## Por qué
Decisión de Jalil vía coordinación (2026-11-30): en vez de extender el margen de Júpiter a todos los planetas
(los interiores se mueven y un solo giro de cámara no los esquiva), la placa deja ver lo que tiene detrás.

## Contraste
Opacidad elegida para AA con el peor fondo (blanco puro; el núcleo del Sol es `#fff3c4`): texto 9.9:1,
acento 4.9:1, primario 5.9:1, text-2 4.5:1. Filas en `docs/design/contraste.md`.

## Respaldo
- Sin soporte de `backdrop-filter` (`@supports`): fondo opaco `--color-surface`.
- `prefers-reduced-transparency: reduce`: fondo opaco y sin filtro (comprobado emulando la preferencia en Chromium).

## Archivos
- `src/styles/tokens.css`: token `--surface-glass`.
- `src/views/Home.astro`: estilos de `.hero__plate`.
- `docs/design/contraste.md`: filas del vidrio.

## Cómo probarla
`npm run dev`, abrir `/` en 16:10 y en 3:2 con `prefers-reduced-motion` (póster): la Tierra y las rocas se ven
difuminadas tras la placa y el texto se lee igual.
