"""Cielo del fondo de secciones: recorte del equirectangular del hero con la Vía Láctea, ya atenuado.

Uso (desde la raíz): python scripts/backdrop-sky.py
Entrada: public/sky/v1/still-eq-2048.webp (mismo cielo y créditos que el hero).
Salida: public/backdrop/v1/sky-1348.webp (~26 KB). Si cambia, sube la carpeta a v2.
"""
from PIL import Image, ImageEnhance

src = Image.open('public/sky/v1/still-eq-2048.webp').convert('RGB')
# x 700–2048: la banda brillante queda en el 60–80 % del ancho (background-position 74 %).
out = ImageEnhance.Brightness(src.crop((700, 0, 2048, 1024))).enhance(0.55)
out.save('public/backdrop/v1/sky-1348.webp', 'WEBP', quality=72, method=6)
