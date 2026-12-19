---
feature: botones-placa-3d
fecha: 2026-12-19
estado: experimental
reutilizada: no
---
## Qué
Rediseño de `Button3D` como placa mecanizada: bisel real en lados y chaflanes, superficie
con luz cenital y rayado fino, reflejo especular que sigue al cursor (light.ts), franja de
energía abajo, destello que barre la placa al pasar el cursor y sombra de contacto que
crece al subir y se aprieta al hundirse. Las teclas del HUD del hero (pausar, ver escena,
controles, +/−, flechas, volver a 10 s, ocultar) pasan a teclas 3D de la misma familia.
## Por qué
Jalil nunca se convenció de los botones: se veían como un rectángulo plano con una franja
desplazada abajo. Referencias: botón de capas de Josh Comeau (frente/canto/sombra) y los
botones con luz direccional de Jhey Tompkins.
## Archivos
- src/components/Button3D.astro (misma API: href, type, variant, external)
- src/views/Home.astro (teclas del HUD)
## Cómo probarla
`npm run dev`, abrir `/es/`, pasar el cursor por «Ver proyectos» y «Contacto», presionar y
abrir «Controles». Con `prefers-reduced-motion` no hay inclinación, barrido ni desplazamientos.
Solo se animan transform y opacity.
