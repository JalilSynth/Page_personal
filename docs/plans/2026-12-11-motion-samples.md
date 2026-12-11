# Plan · Motion sites para las muestras (Higgsfield + Blender + three.js)

- Fecha: 2026-12-11
- Aprobación: Jalil por Telegram (id 248): «este mensaje lo aprueba». Las fases 2 y 3 llegaron en el id 249, que el sistema marcó como de canal externo: se confirman con Jalil antes de empezarlas.
- Jalil confirmó los ids 246 y 249 como suyos (id 251), aprobó «Ultraviola», el lote 1, Blender y gltf-transform. Orden: lote 1 → hero-realista → Ultraviola desde el paso 2.
- Estado (2026-12-11, noche): página de Ultraviola hecha con un **modelo provisional** de Blender por código (pasos 5–7, 0 créditos); pasos 2–4 esperan la foto elegida y el sí a los créditos. `muestra-audio` incluye `hero-realista` (reusa su lector GLB): se fusiona después. Nada se fusiona a `main` sin el sí de Jalil.

## Reglas del encargo
- **Gasto:** antes de cada generación o lote, estimación en créditos y esperar el sí de Jalil. Tope total: **1,000 créditos**. Tabla de gasto abajo.
- **Video:** primero borrador a 480p, luego pixel-diff entre frames vecinos (un pico = corte oculto; un tramo plano = sin movimiento) y solo después el final a 1080p.
- **Higgsfield solo en el bake**, nunca desde el sitio; sin credenciales en el frontend. Originales en `referencias/` (ignorada por git); al repo solo van assets optimizados.
- **Marcas ficticias:** nombre y logo originales, revisados contra negocios y marcas reales en México; nada parecido a logos reales. Etiqueta «sitio de muestra · marca ficticia»; en créditos, «imágenes y video generados con IA (Higgsfield)». Sin Fraunces. Tipografía y paleta propias por marca.
- **Vista previa** en `personal-preview` (`wrangler.preview.jsonc`: sin routes, noindex, `/api` 503). Antes y después de cada deploy, confirmar que mrjalil.com sigue en el Worker `personal` (si no puedo leerlo, se lo pido a Jalil). Una rama por fase.
- **Rendimiento móvil (todas las fases):** Lighthouse móvil ≥ 90, LCP ≤ 2.5 s en 4G simulado y siempre una imagen póster, CLS ≤ 0.05, 60 fps con CPU 4x. DPR ≤ 1.5 en móvil, sin sombras ni postprocesado, render pausado fuera de pantalla y con la pestaña oculta. Solo transform y opacity; listeners pasivos; sin scroll suave en móvil. Gama baja (deviceMemory ≤ 4, hardwareConcurrency ≤ 4, Save-Data) → menos frames o versión estática. JS de cada muestra en su propio chunk; el chunk 3D del inicio no cambia (≤ 150 KB gz).
- **Cierre por fase:** build/check 0, vitest, e2e + axe, detector a 1280 y 390, Lighthouse móvil. Vista previa con URL, capturas 1280/390, GIF del scroll y tabla de créditos. Si algo falla 2 veces: a COORDINACION, se salta y se sigue.

## Fase 1 · Audífonos cyberpunk (rama `muestra-audio`)
**Marca (propuesta, revisada 2026-12-11):** «Ultraviola», audífonos over-ear con tira RGB en la diadema. Sin coincidencias de marca o negocio en México en la búsqueda; «Noctámbulo» se descartó (bar homónimo en Dubái, palabra común). Logo: SVG original hecho a mano (0 créditos). Tipografía y paleta propias (sin Fraunces), a definir con el estilo.

**Pasos**
1. Foto de estilo: vista frontal sobre fondo neutro con GPT Image 2.6 (high, 2K), 3 opciones. Jalil elige.
2. Las otras 3 vistas (perfil, 3/4, detrás) con la elegida como referencia, 2 opciones cada una.
3. Meshy 7.1 multi-image → GLB (PBR, ~30k triángulos).
4. Blender sin interfaz (`tools/blender/audio_clean.py`, reproducible): limpia, decima a ≤ 40k triángulos, separa la tira LED como material emisivo y hornea la oclusión ambiental. Renderiza el póster y las 4 imágenes estáticas (0 créditos).
5. gltf-transform: meshopt + texturas KTX2 (lector propio). GLB ≤ 2.5 MB.
6. Página `/es/muestras/ultraviola`: el modelo gira y se acerca con el scroll en 5 capítulos (diseño, almohadillas, drivers, batería, luces RGB). En el capítulo RGB la tira cicla colores en shader. Características en HTML real anclado a puntos del modelo (proyección 3D→2D), accesibles.
7. Respaldo: póster AVIF y secuencia de 4 imágenes con reduced-motion o sin WebGL.

**Herramientas que necesitan el sí de Jalil en la laptop**
- Blender 5.3 está instalado, pero no en el PATH: `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P tools/blender/audio_clean.py -- <args>`.
- gltf-transform no está instalado: `npm install -D --save-exact @gltf-transform/cli` (MIT).

## Tabla de gasto (créditos)
Estimaciones con `higgsfield generate cost` (2026-12-11). Saldo del workspace al empezar: 3,010.

| # | Fase | Qué | Estimado | Real | Aprobado |
|---|---|---|---|---|---|
| 1 | 1 | Foto de estilo frontal, 3 opciones (GPT Image 2.6 high 2K, 2 c/u) | 6 | 6 | sí (id 251) |
| 2 | 1 | Perfil, 3/4 y detrás, 2 opciones c/u (2 c/u) | 12 | — | pendiente |
| 3 | 1 | Meshy 7.1 multi-image → GLB (PBR) | 39.25 | — | pendiente |
| — | 1 | Reserva: un reintento de Meshy, solo con sí aparte | (39.25) | — | — |
| | | **Total fase 1** | **57.25** (máx. 96.5) | 6 | |
| 4 | 2 | Umbral Nori: recortes por capa, platillos armados y video del hero (detalle en `docs/plans/2026-12-11-muestras-hf.md`, rama `muestras-hf`) | 246.25 | — | pendiente |
| 5 | 3 | Muestras existentes: 63 imágenes (mismo archivo) | 83.25 | — | pendiente |
| | | **Acumulado del encargo** | | **6 / 1,000** | |
| | | **Estimado total (sin reservas)** | **386.75** | | |

## Fase 2 · Sushi de autor (rama `muestra-sushi`) y Fase 3 · Muestras existentes (rama `muestras-hf`)
Descritas en el mensaje de Telegram 249. Se detallan aquí (pasos y créditos) cuando Jalil confirme ese mensaje y la fase 1 esté cerrada.
