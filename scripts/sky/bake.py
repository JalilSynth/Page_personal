"""
Bake del cielo real del hero (plan docs/plans/2026-12-10-cielo-real.md).

Fuente: NASA/Goddard SVS, Deep Star Maps 2020 (https://svs.gsfc.nasa.gov/4851),
`starmap_2020_8k.exr`: plate carrée en ICRF/J2000, 0h al centro y la AR crece a
la izquierda; EXR half-float lineal. Va en `referencias/` (fuera de git).

Salidas (en --out, fuera del repo; `encode.mjs` las pasa a KTX2):
  cube-{1024,2048}/face{0..5}.rgba  caras del cubemap en el marco ECLÍPTICO,
                                     convención de OpenGL (+X, −X, +Y, −Y, +Z, −Z;
                                     fila 0 arriba), sRGB 8 bits, sin ganancia.
Salidas en --public (sí van al repo):
  still-eq-{2048,4096}.webp         equirectangular eclíptica (λ crece a la derecha,
                                     β = +90° arriba) para la vista fija (reduced-motion).
  poster-1920.webp                  vista en perspectiva de la cámara inicial, para el
                                     póster sin WebGL, ya con el fondo y la ganancia.
WebP y no AVIF: en estos campos de estrellas WebP pesó menos en todos los tamaños
(4096: WebP q70 368 KB, AVIF q50 427 KB; 2026-12-10).

La ganancia (exposición) de la escena va en el shader (skymap.ts); el póster la
trae horneada (POSTER_GAIN). Las fórmulas de rotación son las de src/lib/celestial.ts.

Uso (Python 3.12 con numpy y Pillow con AVIF; ffmpeg en el PATH para leer el EXR):
  python scripts/sky/bake.py --exr referencias/nasa-svs-4851/starmap_2020_8k.exr \
      --out <carpeta de trabajo> --public public/sky/v1 --camlon <grados>
Pruebas: python -m unittest scripts/sky/test_bake.py
"""
from __future__ import annotations

import argparse
import math
import os
import subprocess
import sys

import numpy as np

OBLIQUITY_DEG = 84381.406 / 3600  # IAU 2006, igual que celestial.ts
SRC_W, SRC_H = 8192, 4096

# Fondo de la página (--color-bg = #070b12) y exposición del póster.
BG_SRGB = (0x07, 0x0B, 0x12)
POSTER_GAIN = 0.45

# Cámara inicial de la escena (hero.ts): FOV vertical 38°, en (0, CAM_H, RC) mirando a target0.
FOV_DEG = 38.0
CAM_H = 2.6
RC = 6 * 2.7 ** 0.55


# ---------- colores ----------
def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(c: np.ndarray) -> np.ndarray:
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def quantize(srgb: np.ndarray, seed: int) -> np.ndarray:
    """8 bits con dither triangular de ±1 LSB: sin bandas en los negros."""
    rng = np.random.default_rng(seed)
    n = rng.random(srgb.shape) - rng.random(srgb.shape)
    return np.clip(np.round(srgb * 255 + n), 0, 255).astype(np.uint8)


# ---------- rotaciones (mismas que celestial.ts) ----------
def ecliptic_to_equatorial(v: np.ndarray) -> np.ndarray:
    """v (..., 3) en eclíptica → ecuatorial: transpuesta de la rotación +ε sobre x."""
    e = math.radians(OBLIQUITY_DEG)
    c, s = math.cos(e), math.sin(e)
    x, y, z = v[..., 0], v[..., 1], v[..., 2]
    return np.stack([x, c * y - s * z, s * y + c * z], axis=-1)


def scene_to_ecliptic(v: np.ndarray, camlon_deg: float) -> np.ndarray:
    """Inversa de eclipticToScene(camLon): filas [s, −c, 0], [0, 0, −1], [c, s, 0]."""
    p = math.radians(camlon_deg)
    c, s = math.cos(p), math.sin(p)
    x, y, z = v[..., 0], v[..., 1], v[..., 2]
    return np.stack([s * x + c * z, -c * x + s * z, -y], axis=-1)


def radec_to_pixel(v: np.ndarray, w: int, h: int) -> tuple[np.ndarray, np.ndarray]:
    """Dirección ecuatorial → píxel continuo del mapa (0h al centro, AR crece a la izquierda)."""
    ra = np.arctan2(v[..., 1], v[..., 0])
    dec = np.arcsin(np.clip(v[..., 2], -1, 1))
    u = np.mod(0.5 - ra / (2 * math.pi), 1.0)
    vv = 0.5 - dec / math.pi
    return u * w - 0.5, vv * h - 0.5


# ---------- cubemap (OpenGL) ----------
def face_dirs(face: int, n: int, a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """a, b ∈ [−1, 1]: columna (izq→der) y fila (arriba→abajo) de la cara."""
    one = np.ones_like(a)
    d = {
        0: (one, -b, -a),  # +X
        1: (-one, -b, a),  # −X
        2: (a, one, b),  # +Y
        3: (a, -one, -b),  # −Y
        4: (a, -b, one),  # +Z
        5: (-a, -b, -one),  # −Z
    }[face]
    v = np.stack(d, axis=-1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def dir_to_face(v: np.ndarray) -> tuple[int, float, float]:
    """Inversa de face_dirs para una dirección (tabla de caras de la especificación de OpenGL)."""
    x, y, z = v
    ax, ay, az = abs(x), abs(y), abs(z)
    if ax >= ay and ax >= az:
        face, sc, tc, ma = (0, -z, -y, ax) if x > 0 else (1, z, -y, ax)
    elif ay >= az:
        face, sc, tc, ma = (2, x, z, ay) if y > 0 else (3, x, -z, ay)
    else:
        face, sc, tc, ma = (4, x, -y, az) if z > 0 else (5, -x, -y, az)
    return face, sc / ma, tc / ma


# ---------- muestreo ----------
class Source:
    def __init__(self, planes: np.ndarray):
        # planes: (3, H, W) en orden R, G, B, lineal.
        self.p = planes
        self.h, self.w = planes.shape[1], planes.shape[2]

    def sample(self, v_eq: np.ndarray) -> np.ndarray:
        """Bilineal, con vuelta en AR; v_eq (..., 3) → (..., 3) RGB lineal."""
        x, y = radec_to_pixel(v_eq, self.w, self.h)
        x0 = np.floor(x).astype(np.int64)
        y0 = np.floor(y).astype(np.int64)
        fx, fy = x - x0, y - y0
        x1 = (x0 + 1) % self.w
        x0 = x0 % self.w
        y1 = np.clip(y0 + 1, 0, self.h - 1)
        y0 = np.clip(y0, 0, self.h - 1)
        out = np.empty(v_eq.shape[:-1] + (3,), dtype=np.float32)
        for c in range(3):
            p = self.p[c]
            out[..., c] = (
                p[y0, x0] * (1 - fx) * (1 - fy) + p[y0, x1] * fx * (1 - fy) + p[y1, x0] * (1 - fx) * fy + p[y1, x1] * fx * fy
            )
        return out


def supersampled(src: Source, dirs_of, rows: int, cols: int, ss: int, chunk: int = 64) -> np.ndarray:
    """Promedio en lineal de ss×ss muestras por texel (conserva el flujo de las estrellas)."""
    out = np.zeros((rows, cols, 3), dtype=np.float32)
    offs = (np.arange(ss) + 0.5) / ss
    for r0 in range(0, rows, chunk):
        r1 = min(rows, r0 + chunk)
        acc = np.zeros((r1 - r0, cols, 3), dtype=np.float32)
        for oy in offs:
            for ox in offs:
                cc, rr = np.meshgrid(np.arange(cols) + ox, np.arange(r0, r1) + oy)
                acc += src.sample(dirs_of(rr, cc))
        out[r0:r1] = acc / (ss * ss)
    return out


def load_source(exr: str, work: str) -> Source:
    raw = os.path.join(work, "starmap_8k_gbrpf32.raw")
    if not os.path.exists(raw):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", exr, "-pix_fmt", "gbrpf32le", "-f", "rawvideo", raw], check=True)
    g_b_r = np.memmap(raw, dtype="<f4", mode="r", shape=(3, SRC_H, SRC_W))
    planes = np.stack([g_b_r[2], g_b_r[0], g_b_r[1]])  # gbrp → RGB
    return Source(planes)


# ---------- salidas ----------
def bake_cube(src: Source, n: int, out_dir: str) -> None:
    os.makedirs(out_dir, exist_ok=True)
    ss = 3 if n <= 1024 else 2
    for face in range(6):
        def dirs_of(rr, cc, face=face):
            a = 2 * cc / n - 1
            b = 2 * rr / n - 1
            return ecliptic_to_equatorial(face_dirs(face, n, a, b))

        lin = supersampled(src, dirs_of, n, n, ss)
        rgb = quantize(linear_to_srgb(lin), seed=face + n)
        rgba = np.concatenate([rgb, np.full((n, n, 1), 255, np.uint8)], axis=-1)
        rgba.tofile(os.path.join(out_dir, f"face{face}.rgba"))
        print(f"cubo {n}: cara {face} lista", flush=True)


def bake_equirect(src: Source, w: int) -> np.ndarray:
    h = w // 2

    def dirs_of(rr, cc):
        lam = 2 * math.pi * cc / w
        beta = math.pi / 2 - math.pi * rr / h
        v = np.stack([np.cos(beta) * np.cos(lam), np.cos(beta) * np.sin(lam), np.sin(beta)], axis=-1)
        return ecliptic_to_equatorial(v)

    return supersampled(src, dirs_of, h, w, 3 if w <= 2048 else 2)


def poster_dirs(w: int, h: int, camlon: float):
    """Rayos de la cámara inicial (16:10) en la escena → eclíptica."""
    pos = np.array([0.0, CAM_H, RC])
    half_v = math.radians(FOV_DEG / 2)
    half_h = math.atan(math.tan(half_v) * 16 / 10)
    target = np.array([-RC * math.tan(half_h * 0.52), -1.2, 0.0])
    fwd = target - pos
    fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, [0.0, 1.0, 0.0])
    right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    th = math.tan(half_v)

    def dirs_of(rr, cc):
        x = (2 * cc / w - 1) * th * w / h
        y = (1 - 2 * rr / h) * th
        v = fwd[None, None, :] + x[..., None] * right[None, None, :] + y[..., None] * up[None, None, :]
        v = v / np.linalg.norm(v, axis=-1, keepdims=True)
        return ecliptic_to_equatorial(scene_to_ecliptic(v, camlon))

    return dirs_of


def save_webp(lin_rgb: np.ndarray, base: str, *, gain: float, with_bg: bool, seed: int, quality: int) -> None:
    from PIL import Image

    lin = lin_rgb * gain
    if with_bg:
        lin = lin + srgb_to_linear(np.array(BG_SRGB) / 255)[None, None, :]
    # Dither solo con el fondo y la ganancia horneados (póster): a rango completo
    # (el shader aplica la ganancia) sobran códigos y el ruido no comprime.
    srgb = linear_to_srgb(lin)
    px = quantize(srgb, seed) if with_bg else np.clip(np.round(srgb * 255), 0, 255).astype(np.uint8)
    Image.fromarray(px).save(base + ".webp", quality=quality, method=6)
    print(f"{base}.webp: {os.path.getsize(base + '.webp') / 1024:.0f} KB", flush=True)


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--exr", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--public", required=True)
    ap.add_argument("--camlon", type=float, required=True, help="longitud de cámara del póster (grados)")
    ap.add_argument("--only", choices=["cube", "still", "poster"], action="append")
    a = ap.parse_args(argv)
    only = set(a.only or ["cube", "still", "poster"])
    os.makedirs(a.out, exist_ok=True)
    os.makedirs(a.public, exist_ok=True)
    src = load_source(a.exr, a.out)
    if "cube" in only:
        for n in (1024, 2048):
            bake_cube(src, n, os.path.join(a.out, f"cube-{n}"))
    if "still" in only:
        for w in (2048, 4096):
            save_webp(bake_equirect(src, w), os.path.join(a.public, f"still-eq-{w}"), gain=1.0, with_bg=False, seed=w, quality=50)
    if "poster" in only:
        w, h = 1920, 1200
        lin = supersampled(src, poster_dirs(w, h, a.camlon), h, w, 3)
        save_webp(lin, os.path.join(a.public, f"poster-{w}"), gain=POSTER_GAIN, with_bg=True, seed=w + 7, quality=70)


if __name__ == "__main__":
    main(sys.argv[1:])
