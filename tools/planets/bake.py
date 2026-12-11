"""
Texturas de los planetas del hero: de los originales de Solar System Scope (CC BY 4.0, basados en
datos de la NASA; en referencias/planetas/, ignorada por git) a RGBA crudo listo para KTX2.

    python tools/planets/bake.py --src referencias/planetas --out referencias/planetas-bake
    node tools/planets/encode.mjs --in referencias/planetas-bake --out public/planets/v1

Requiere Pillow y numpy. Equirectangulares 2:1 (fila 0 = polo norte). El remuestreo del color se hace
en luz lineal (decodifica sRGB, promedia, vuelve a sRGB); los datos (especular, nubes) tal cual.

Empaque de la Tierra (dos texturas en lugar de cuatro):
  earth-day:   RGB = superficie de día, A = máscara especular (océano brillante)
  earth-night: RGB = luces nocturnas,    A = nubes (se muestrean con su propio giro)
Anillo de Saturno: la tira radial (8192×500) promediada a 1024×4, RGBA con alfa real.
"""
import argparse
import json
import os

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

# nombre: (fuente, alfa de, tamaños). Los chicos en pantalla se quedan en 1K también en escritorio.
PLAN = {
    "mercury": ("8k_mercury.jpg", None, [1024]),
    "venus": ("4k_venus_atmosphere.jpg", None, [1024]),
    "earth-day": ("8k_earth_daymap.jpg", "8k_earth_specular_map.tif", [1024, 2048]),
    "earth-night": ("8k_earth_nightmap.jpg", "8k_earth_clouds.jpg", [1024, 2048]),
    "mars": ("8k_mars.jpg", None, [1024, 2048]),
    "jupiter": ("8k_jupiter.jpg", None, [1024, 2048]),
    "saturn": ("8k_saturn.jpg", None, [1024, 2048]),
    "uranus": ("2k_uranus.jpg", None, [1024]),
    "neptune": ("2k_neptune.jpg", None, [1024]),
}
RING = "8k_saturn_ring_alpha.png"


def to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def resize(chan, w, h):
    """Un canal float (0–1) remuestreado con Lanczos."""
    return np.asarray(Image.fromarray(chan.astype(np.float32), mode="F").resize((w, h), Image.Resampling.LANCZOS))


def color(path, w, h):
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255
    lin = to_lin(rgb)
    out = np.stack([resize(lin[..., k], w, h) for k in range(3)], axis=-1)
    return to_srgb(out)


def data(path, w, h):
    g = np.asarray(Image.open(path).convert("L"), dtype=np.float32) / 255
    return np.clip(resize(g, w, h), 0, 1)


def u8(a):
    return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="referencias/planetas")
    ap.add_argument("--out", default="referencias/planetas-bake")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    meta = {}
    for name, (src, alpha, sizes) in PLAN.items():
        for w in sizes:
            h = w // 2
            rgb = color(os.path.join(a.src, src), w, h)
            al = data(os.path.join(a.src, alpha), w, h) if alpha else np.ones((h, w), np.float32)
            rgba = np.concatenate([u8(rgb), u8(al)[..., None]], axis=-1)
            key = f"{name}-{w // 1024}k"
            rgba.tofile(os.path.join(a.out, f"{key}.rgba"))
            Image.fromarray(rgba, "RGBA").save(os.path.join(a.out, f"{key}.png"))
            meta[key] = [w, h]
            print(key, w, h)
    # anillo: promedio vertical de la tira, premultiplicado para no oscurecer los bordes
    ring = np.asarray(Image.open(os.path.join(a.src, RING)).convert("RGBA"), dtype=np.float32) / 255
    al = ring[..., 3:4]
    pm = to_lin(ring[..., :3]) * al
    w, h = 1024, 4
    col = np.stack([resize(pm[..., k], w, 1)[0] for k in range(3)], axis=-1)
    alp = np.clip(resize(al[..., 0], w, 1)[0], 0, 1)
    rgb = to_srgb(np.where(alp[:, None] > 1e-4, col / np.maximum(alp[:, None], 1e-4), 0))
    row = np.concatenate([u8(rgb), u8(alp)[:, None]], axis=-1)
    rgba = np.repeat(row[None], h, axis=0)
    rgba.tofile(os.path.join(a.out, "saturn-ring.rgba"))
    Image.fromarray(np.repeat(rgba, 16, axis=0), "RGBA").save(os.path.join(a.out, "saturn-ring.png"))
    meta["saturn-ring"] = [w, h]
    with open(os.path.join(a.out, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    print("listo:", a.out)


if __name__ == "__main__":
    main()
