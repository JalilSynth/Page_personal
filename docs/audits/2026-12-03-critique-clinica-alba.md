# Crítica de diseño: Clínica Alba (2026-12-03)

Revisión propia siguiendo `impeccable`/`taste-skill` sobre capturas 1280 y 390 (inicio, agenda, privacidad) y el detector (`detect --github src/`: sin hallazgos). No se ejecutó la skill `/impeccable critique` interactiva; es una revisión manual con los mismos criterios.

**P0: ninguno. P1: ninguno.**

## Lo que funciona
- Identidad propia, distinta de UNSC y de Tierra Alta: azul-verde suave sobre casi blanco, Nunito (sans redondeada) y formas de esquinas amplias; fachada ilustrada coherente con la paleta.
- Confianza y neutralidad: copy informativo, sin promesas de curación, diagnósticos ni cifras clínicas; aviso «En una emergencia llama al 911» visible arriba en todas las páginas y en el pie.
- Todo dato inventado está marcado «Ejemplo» (cédulas, precios, cifras, testimonios, teléfono); avatares ilustrados, sin fotos de personas.
- La agenda dice dos veces que es demostración, no guarda ni envía nada (probado: sin peticiones no-GET ni localStorage), mueve el foco a la confirmación y anuncia con región viva.
- axe 0 violaciones en desktop y mobile; Lighthouse móvil 100/100/100/100, CLS 0.

## P2
1. Ilustraciones y avatares esquemáticos; en una clínica real irían fotos propias con consentimiento.
2. En móvil el botón de WhatsApp flotante tapa contenido a media página (se compensa con padding inferior).
3. La navegación móvil envuelve a dos líneas; podría ser un menú compacto.
4. `font-display: optional`: en una primera visita lenta se verá la tipografía de respaldo.
5. La agenda necesita JS (se avisa con `noscript`).
6. Los horarios «ocupados» son pseudoaleatorios deterministas; no reflejan agenda real.
