# Crítica de diseño: Rivera & Ochoa (2026-12-03)

Revisión propia con los criterios de `impeccable`/`taste-skill`/`frontend-design` sobre capturas 1280 y 390 (inicio, calculadora, blog, artículo y asesoría) y el detector (`npx impeccable@4.12.0 detect --github src/`: sin hallazgos). No se ejecutó la skill `/impeccable critique` interactiva; es una revisión manual con los mismos criterios.

**P0: ninguno. P1: ninguno.**

## Lo que funciona
- Identidad propia, distinta de UNSC, Tierra Alta, Clínica Alba y Grupo Basalto: azul marino, marfil y bronce apagado, filetes finos y dobles, Libre Caslon Text para títulos (con cursiva para el énfasis) y Source Sans 3 para texto; numeración romana en el proceso, capitular en los artículos.
- Sin fotos de personas: monogramas dentro de un doble filete y portada con pórtico clásico en línea fina, todo por código. Las cédulas dicen «Ejemplo» y un texto visible aclara que no se afirma pertenencia a colegios o asociaciones.
- Todo dato inventado lleva «Ejemplo»: cifras, honorarios, testimonios, cédulas, teléfono y artículos del blog.
- La calculadora repite en tres lugares (aviso superior, resultado y tabla de tramos) «cálculo ilustrativo, no es asesoría fiscal; tasas de ejemplo». Valida con `aria-describedby`/`aria-invalid`, deja el foco en el campo con error, anuncia el resultado en una región viva y no hace peticiones ni usa localStorage (probado).
- Blog con contenido general, sin citas de ley ni consejos específicos (una prueba lo vigila) y con `BlogPosting`, autor y fecha.
- Agenda simulada con confirmación que dice que es demo; foco movido al encabezado de la confirmación.
- axe 0 violaciones en desktop y mobile (incluidos errores y resultados abiertos); Lighthouse móvil: inicio y artículo 100/100/100/100, calculadora 91/100/100/100; CLS 0.

## P2
1. Las tasas del ISR de ejemplo imitan la forma de un régimen real; aunque están rotuladas como inventadas, conviene confirmar que no se lean como cifras vigentes.
2. En móvil el monto grande del resultado («$495.00 MXN») parte «MXN» en una segunda línea.
3. En móvil la navegación envuelve a dos líneas; podría ser un menú compacto.
4. El botón flotante de WhatsApp tapa contenido a media página en móvil (se compensa con padding inferior).
5. `font-display: optional`: en una primera visita lenta se verá la tipografía de respaldo.
6. Calculadoras y agenda necesitan JS (con `noscript` que lo avisa); el resto se lee sin JS.
7. La portada es esquemática; un despacho real usaría fotos propias con permiso.
8. La agenda reutiliza los horarios deterministas de Clínica Alba (`clinica-alba-slots.ts`).
