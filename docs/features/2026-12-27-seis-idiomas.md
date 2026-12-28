---
feature: seis-idiomas
fecha: 2026-12-27
estado: experimental
reutilizada: no
---
## Qué
El sitio completo en mandarín (`/zh/`), japonés (`/ja/`), árabe estándar (`/ar/`), hindi (`/hi/`), indonesio (`/id/`) y ruso (`/ru/`), además de los cinco idiomas que ya tenía.

## Por qué
Jalil lo pidió el 27 de diciembre de 2026.

## Qué se traduce y qué no
- Sí: todas las páginas, servicios, proyectos, actividades, demos de KPI, pronóstico e inmuebles, títulos y descripciones para buscadores, datos estructurados, tarjetas para redes, textos alternativos, errores y selector de idioma.
- No: los ocho sitios de muestra (solo en español, como en todos los idiomas), el editor de Inkeleon (en inglés), los videos y el cuerpo de `llms.txt` (en y es).
- CV en PDF: desde el 2026-12-28 cada idioma enlaza al suyo (`public/cv/`). En árabe e hindi, cada código del PDF equivale a un carácter, para que el texto se copie y lo lean los programas de selección (`wpfix.py`, junto a la fuente de los CV).

## Cómo funciona
- `src/i18n/ui.ts` lista los idiomas; `EXTRA_LANGS` genera las rutas de `src/pages/[lang]/`. Los textos van en `src/i18n/locales/<idioma>.ts`, con la forma del inglés, y en `src/i18n/features/`. Los de servicios, proyectos y actividades van en sus YAML.
- `src/i18n/bundle.ts` da `htmlLang`, `dir()`, `decimal()` y `cv()`.
- Derecha a izquierda: `<html dir="rtl">` y propiedades lógicas de CSS (`margin-inline-start`…). En una regla nueva no se usa `left`/`right` para texto. Las flechas que apuntan a un lado llevan la clase `arrow`, que las voltea. Las cifras con moneda van aisladas con `isolate()` (`src/lib/text.ts`). Las gráficas y la escena del inicio no se voltean.
- Fuentes en `src/styles/idiomas.css`: IBM Plex Sans Arabic y Devanagari, Sofia Sans en ruso (con sus formas rusas), y las del sistema en chino y japonés, porque una fuente propia pesaría varios MB. Cada idioma descarga solo la suya.
- Tarjetas OG: HarfBuzz y bidi-js en árabe e hindi (`src/lib/og-shape.ts`), Noto Sans por tramos en chino y japonés.

## Agregar un texto
Va en los 11 idiomas o las pruebas fallan. Glosarios: `docs/i18n/glosario.md` y `docs/i18n/glosario-zh-ja-ar-hi-id-ru.md`.

## Pendiente
Que una persona nativa lea cada idioma. Las 16 frases más visibles están en `docs/i18n/revision.md` y las dudas, en la sección 7 del glosario nuevo.

## Cómo probarla
`npm test`, `npm run build` y `npx playwright test e2e/i18n.spec.ts`.
