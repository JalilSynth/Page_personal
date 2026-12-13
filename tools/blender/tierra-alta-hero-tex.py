"""Texturas del jarrón del hero de «Tierra Alta» (el que se levanta en el torno con el scroll).

Solo numpy + Pillow (no hace falta Blender). El jarrón es un LatheGeometry de three.js: u = vuelta alrededor
del eje (0–1, tiene que empatar en la costura) y v = índice del punto del perfil / 77, así que la pared exterior
ocupa v ∈ [1/77, 64/77] y la interior el resto. El ruido se hace filtrando ruido blanco en Fourier: sale
periódico en las dos direcciones y no deja costura.

Salida (WebP, en --out):
  pot-hero.webp     detalle de color en gris (three lo multiplica por los colores por vértice del barro)
  pot-hero-n.webp   normales: anillos del torneado en espiral, surcos de los dedos y grano del barro
  pot-hero-r.webp   rugosidad (canal G): barro húmedo, más brillante en los valles
  wheel-hero.webp   cabeza del torno: madera con anillos de barbotina y salpicaduras de barro

  python tools/blender/tierra-alta-hero-tex.py --out public/models/tierra-alta/v1
"""
import argparse
import os

import numpy as np
from PIL import Image

rng = np.random.default_rng(13)
W, H = 1024, 512  # u alrededor (≈ 2.6× la altura en el jarrón terminado) × v a lo largo del perfil
OUTER_END = 64 / 77


def noise(h, w, scale, aniso=(1.0, 1.0), seed=None):
    """Ruido periódico de banda limitada: `scale` = tamaño típico en píxeles; aniso (y, x): el eje con el factor mayor queda más liso, o sea, las manchas se alargan en ese eje."""
    r = np.random.default_rng(seed) if seed is not None else rng
    f = np.fft.fft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * aniso[0]
    fx = np.fft.fftfreq(w)[None, :] * aniso[1]
    k = np.sqrt(fy ** 2 + fx ** 2) * scale
    out = np.real(np.fft.ifft2(f * np.exp(-(k ** 2))))
    return (out - out.mean()) / (out.std() + 1e-9)


def pot():
    v = (np.arange(H)[:, None] + 0.5) / H  # fila 0 = v 0 (abajo); al guardar se voltea
    u = (np.arange(W)[None, :] + 0.5) / W
    wall = np.clip(v / OUTER_END, 0, 1)  # altura relativa en la pared exterior

    # Anillos del torneado: espiral de una vuelta (empata en la costura), con ondulación lenta en u y paso
    # que cambia un poco con la altura. Perfil asimétrico: cresta afilada, valle ancho, como los deja el dedo.
    wob = 0.0012 * noise(1, W, 60, seed=1)[0][None, :] + 0.0006 * noise(H, W, 80, seed=2)
    rings = 42 * v + 3 * np.sin(v * 5.1) + u + wob * 42
    ph = rings % 1.0
    ridge = np.where(ph < 0.7, ph / 0.7, (1 - ph) / 0.3)  # diente de sierra suave
    ridge = ridge ** 1.6
    amp = 0.55 + 0.45 * np.clip(0.5 + 0.35 * noise(H, W, 70, (0.6, 1), seed=3), 0, 1)
    # Surcos más hondos y espaciados (las pasadas de los dedos al subir la pared).
    ph2 = (11 * v + u + 0.6 * wob * 11) % 1.0
    groove = np.exp(-((ph2 - 0.5) ** 2) / 0.004)
    grain = noise(H, W, 1.4, seed=4)
    pits = (noise(H, W, 0.9, seed=5) > 2.6).astype(float)
    height = 0.45 * ridge * amp - 0.7 * groove * (0.5 + 0.5 * amp) + 0.04 * grain - 0.35 * pits
    # La base (donde se recorta con el alambre) casi lisa; el labio, liso y redondeado.
    height *= np.clip(wall / 0.06, 0, 1) * (1 - 0.8 * np.clip((wall - 0.96) / 0.04, 0, 1))

    # Normales desde la altura (pendiente en píxeles; la escala vertical pesa más porque los anillos son finos).
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5
    s = 0.7
    n = np.stack([-dx * s, -dy * s, np.ones_like(height)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    nrm = ((n * 0.5 + 0.5) * 255).round().astype(np.uint8)

    # Color (gris ~0.92 de media; la escena compensa): manchas húmedo/seco, chamote oscuro, crestas más claras
    # (barbotina que se seca antes) y valles más oscuros (agua).
    mott = noise(H, W, 26, (0.5, 1.8), seed=6)  # manchas alargadas a lo ancho (el giro las estira)
    speck = noise(H, W, 0.8, seed=7)
    col = 0.92 + 0.025 * mott + 0.03 * (ridge * amp - 0.5) - 0.05 * groove + 0.01 * grain
    col -= 0.22 * np.clip((speck - 2.3) / 0.6, 0, 1)  # puntitos de chamote
    col += 0.06 * np.clip((noise(H, W, 1.2, seed=8) - 2.4) / 0.5, 0, 1)  # granos de arena claros
    col = np.clip(col, 0, 1)

    # Rugosidad: barro mojado en el torno (0.42–0.75); valles y surcos más húmedos, crestas y chamote más secos.
    rough = 0.6 + 0.08 * ridge * amp - 0.16 * groove + 0.05 * mott + 0.06 * np.clip(speck - 1.5, 0, 1)
    rough = np.clip(rough, 0.35, 0.85)
    return col, nrm, rough


def wheel(size=512):
    """Tapa de la cabeza del torno (UV de CylinderGeometry: círculo completo inscrito en el cuadro)."""
    y, x = (np.mgrid[0:size, 0:size] + 0.5) / size * 2 - 1
    r = np.hypot(x, y)
    base = np.array([138, 106, 80], float) / 255  # madera curtida por el barro (el #8a6a50 de antes)
    slip = np.array([176, 120, 86], float) / 255  # barro aguado
    dark = np.array([98, 72, 54], float) / 255
    # Anillos concéntricos que deja el barro al girar, con su variación de ancho.
    ring_n = noise(size, size, 3, seed=9)
    conc = 0.5 + 0.5 * np.sin(r * 140 + 2.5 * noise(size, size, 40, seed=10))
    film = np.clip(0.3 + 0.25 * noise(size, size, 40, seed=11) + 0.2 * conc, 0, 1) * (r < 0.98)
    # Bat (disco de trabajo) más oscuro en el centro: r < 0.91 / 1.27 del radio de la cabeza.
    bat = 1 - np.clip((r - 0.712) / 0.01, 0, 1)
    # Salpicaduras: manchas sueltas, más en la orilla (el barro sale disparado hacia fuera).
    blobs = np.clip((noise(size, size, 5, seed=12) - 2.1) / 0.4, 0, 1) * np.clip((r - 0.45) / 0.4, 0, 1)
    c = base[None, None] * (1 + 0.05 * ring_n[..., None])
    c = c * (1 - film[..., None] * 0.55) + slip[None, None] * film[..., None] * 0.55
    c = c * (1 - 0.12 * bat[..., None])
    c = c * (1 - blobs[..., None] * 0.7) + slip[None, None] * blobs[..., None] * 0.7 * 0.9
    # Muesca circular del borde y sombra suave hacia la orilla.
    edge = np.exp(-((r - 0.93) ** 2) / 0.0004)
    c = c * (1 - 0.35 * edge[..., None]) + dark[None, None] * 0.35 * edge[..., None]
    c *= (1 - 0.08 * np.clip((r - 0.7) / 0.3, 0, 1))[..., None]
    return np.clip(c, 0, 1)


def save(arr, path, quality, size=None, grey=False):
    img = Image.fromarray(arr)
    if size:
        img = img.resize(size, Image.LANCZOS)
    if grey:
        img = img.convert('L')
    img.save(path, 'WEBP', quality=quality, method=6)
    print(f'{path}: {os.path.getsize(path) / 1024:.1f} KB')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)
    col, nrm, rough = pot()
    flip = lambda a: a[::-1]  # fila 0 = v 0 → abajo en la imagen (three voltea al subirla)
    save(flip((col * 255).round().astype(np.uint8)), os.path.join(o.out, 'pot-hero.webp'), 82, grey=True)
    save(flip(nrm), os.path.join(o.out, 'pot-hero-n.webp'), 88)
    save(flip((rough * 255).round().astype(np.uint8)), os.path.join(o.out, 'pot-hero-r.webp'), 80, (512, 256), grey=True)
    save((wheel() * 255).round().astype(np.uint8), os.path.join(o.out, 'wheel-hero.webp'), 80)


if __name__ == '__main__':
    main()
