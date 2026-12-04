# Crítica de diseño: Academia Polar (2026-12-03)

Revisión propia con los criterios de `impeccable`/`taste-skill`/`frontend-design` sobre capturas 1280 y 390 (inicio, cursos, inscripción) y el detector (`npx impeccable@4.12.0 detect --github src/`: sin hallazgos). No se ejecutó la skill `/impeccable critique` interactiva; es una revisión manual con los mismos criterios.

**P0: ninguno. P1: ninguno.**

## Lo que funciona
- Identidad propia, distinta de UNSC y de las otras demos: crema cálida, violeta, rosa, amarillo y verde azulado saturados, contornos gruesos de tinta, sombras duras y esquinas muy redondeadas; Fredoka para títulos y Lexend para texto (OFL, locales, font-display optional + preload). Contrastes AA calculados y comentados en el CSS.
- Ilustraciones hechas a mano por código: osito polar con birrete, íconos de cinco materias, marca de copo de nieve y cuatro avatares de profesores (sin fotos).
- Micro-animaciones solo con transform/opacity y curva ease-out (entrada escalonada, símbolos flotantes, parpadeo del osito, botones que se hunden al presionar, hover solo con puntero fino). Con `prefers-reduced-motion` quedan en `animation: none` y `transition: none` (probado).
- Todo dato inventado lleva «Ejemplo»: cifras, colegiaturas, testimonios, calendario, teléfono. No hay promesas de resultados ni afirmación de SEP o validez oficial; el FAQ y el pie lo dicen de forma explícita, y una prueba vigila las frases de garantía.
- Filtro por nivel y materia con chips (radio) accesibles, conteo en región viva y mensaje de vacío; admite `?nivel=` desde el inicio.
- Inscripción simulada con validación (`aria-describedby`/`aria-invalid`, foco en el primer error), curso y horario dependientes, foco en el encabezado de confirmación, aviso de que es demo y sin peticiones no-GET ni localStorage (probado).
- JSON-LD: EducationalOrganization + FAQPage en el inicio; Course con CourseInstance por curso en /cursos. `llms.txt` de ejemplo.
- axe 0 violaciones en desktop y mobile; Lighthouse móvil 100/100/100/100 en inicio, cursos e inscripción; CLS 0.

## P2
1. Las cifras («88 % de familias que recomiendan») están rotuladas y acompañadas de una nota de que nadie garantiza resultados; confirmar que Jalil prefiere cifras de este tipo.
2. El botón flotante de WhatsApp tapa contenido a media página en móvil (se compensa con padding inferior del pie).
3. `font-display: optional`: en una primera visita lenta se verá la tipografía de respaldo.
4. Filtro e inscripción necesitan JS (el filtro cae a mostrar todos los cursos sin JS; la inscripción tiene `noscript`).
5. Las fechas de inicio son de enero y febrero de 2027; habrá que renovarlas cuando pasen.
6. Los hover del calendario no existen: es solo lectura; un calendario real podría enlazar cada grupo a la inscripción.
7. El eje de color por materia se repite en las tarjetas del inicio por nivel con colores asignados arbitrariamente (primaria/secundaria/preparatoria).
