# Crítica de diseño: Grupo Basalto (2026-12-03)

Revisión propia con los criterios de `impeccable`/`taste-skill`/`frontend-design` sobre capturas 1280 y 390 (inicio, portafolio, ficha y cotización) y el detector (`npx impeccable@4.12.0 detect --github src/`: sin hallazgos). No se ejecutó la skill `/impeccable critique` interactiva; es una revisión manual con los mismos criterios.

**P0: ninguno. P1: ninguno.**

## Lo que funciona
- Identidad propia, distinta de UNSC, Tierra Alta y Clínica Alba: gris concreto y amarillo seguridad, retícula de líneas de 2 px, títulos en Barlow Condensed en mayúsculas, sombras duras en botones, franja de precaución como divisor.
- Imágenes a sangre sin fotos de terceros: portada con alzado en plano (retícula, cotas, grúa) y 10 dibujos de proyecto por código; el estado cambia el dibujo (sólido, grúa en obra, trazo punteado en proyecto).
- Todo dato inventado lleva «Ejemplo»: cifras, superficies, duraciones, tarifas, testimonios y teléfono. Las certificaciones son genéricas («Certificación de ejemplo») y un texto visible aclara que la empresa no posee ninguna; no hay logos ni nombres de certificadoras.
- La cotización dice que es demo antes y después, valida con mensajes asociados por `aria-describedby`/`aria-invalid`, mueve el foco a la confirmación y no hace peticiones ni usa localStorage (probado).
- Filtros con enlace real de cada tarjeta (sin JS se ven los 10 proyectos), contador en región viva y estado vacío.
- axe 0 violaciones en desktop y mobile; Lighthouse móvil 100/100/100/100 (inicio y cotización) y 100 en las cuatro del portafolio tras corregir el orden de encabezados; CLS 0.

## P2
1. Los dibujos son esquemáticos; en una constructora real irían fotos propias de obra con permiso del cliente.
2. En móvil el botón flotante de WhatsApp tapa contenido a media página (se compensa con padding inferior).
3. La navegación móvil envuelve a dos líneas; podría ser un menú compacto.
4. `font-display: optional`: en una primera visita lenta se verá la tipografía de respaldo.
5. Filtros y cotización necesitan JS (el formulario avisa con `noscript`; el portafolio se ve completo sin JS).
6. El texto del héroe se apoya en un degradado sobre el dibujo; con otra imagen habría que revisar el contraste.
7. Las tarifas por m² y el recargo por plazo son inventados y simplificados; no sirven como referencia de costos.
