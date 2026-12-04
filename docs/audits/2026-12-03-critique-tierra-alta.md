# Crítica de diseño: Tierra Alta (2026-12-03)

Revisión propia siguiendo `impeccable`/`taste-skill` sobre las capturas 1280 y 390 (inicio, ficha, carrito) y el detector (`detect --github src/`: sin hallazgos). No se ejecutó la skill `/impeccable critique` interactiva; es una revisión manual con los mismos criterios.

**P0: ninguno. P1: ninguno.**

## Lo que funciona
- Identidad claramente distinta del sitio UNSC: arena, terracota y olivo, serif (Young Serif) con sans (DM Sans), mucho aire y jerarquía editorial.
- Ilustraciones propias coherentes (misma paleta por tono); sin fotos de terceros.
- Todo dato inventado está marcado («Ejemplo», nombres «ficticio»); el pago de prueba lo dice dos veces.
- Accesibilidad: axe 0 violaciones en desktop y mobile, foco visible, objetivos de 44 px, estados no solo por color; CLS 0 y Lighthouse 100 en las cuatro categorías.

## P2
1. Las ilustraciones son esquemáticas; en un cliente real irían fotos propias del cliente.
2. En móvil el botón de WhatsApp tapa parte de la última línea de texto al hacer scroll (se compensa con padding inferior, pero cubre contenido a media página).
3. La navegación móvil envuelve a dos líneas; podría ser un menú compacto.
4. `font-display: optional`: en una primera visita lenta se verá la tipografía de respaldo (sin salto de maquetación).
5. Los filtros no hacen nada sin JS.
6. El recuadro «Qué incluye» queda al final en móvil; podría ofrecerse un enlace de ancla al inicio.
