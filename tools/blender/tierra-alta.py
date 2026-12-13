"""
Las cinco piezas de cerámica de «Tierra Alta» (tienda ficticia, sitio de muestra), modeladas por código para el
visor 3D de cada ficha (girar, acercar y alejar). Cada pieza sale de un perfil de torno (pie, pared exterior, labio
redondeado, pared interior y fondo con su grosor real) más asas barridas; la jarra lleva el pico jalado a mano.

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \\
        -P tools/blender/tierra-alta.py -- --out referencias/tierra-alta/v1 [--size 1024] [--no-render] [--only jarra-olivo]

    (o con el módulo de Python: pip install bpy==5.3.1; python tools/blender/tierra-alta.py -- --out ...)

Salida en --out, por pieza (<slug> = el de src/lib/tierra-alta.ts):
- <slug>.glb: una malla con UV y sin materiales (la escena pone el material).
- <slug>.png (color), <slug>-n.png (normales, glTF/OpenGL: +Y = +V) y <slug>-r.png (rugosidad en gris).
- <slug>-preview.png: render de revisión con Cycles (no lo usa el sitio).

UV: u = vuelta del torno; v = longitud de arco del perfil, en [H0, 1]. La franja v < H0 es para las asas (mismo
material que la pared exterior). Texturas con numpy en el espacio UV (cada píxel sabe qué punto de la pieza es), sin
hornear: salen idénticas en cada corrida. Unidades: 1 = 10 cm. Blender: Z arriba, frente hacia −Y; el exportador lo
pasa a Y arriba (three.js). Asas a la derecha (+X); el pico de la jarra a la izquierda (−X).
"""
import argparse
import math
import os
import sys

import bpy  # primero: con el módulo de pip, bmesh y mathutils llegan con bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="referencias/tierra-alta/v1")
ap.add_argument("--size", type=int, default=1024)
ap.add_argument("--samples", type=int, default=48)
ap.add_argument("--no-render", action="store_true")
ap.add_argument("--only", default="")
a = ap.parse_args(argv)
a.out = os.path.abspath(a.out)
os.makedirs(a.out, exist_ok=True)
S = a.size
H0 = 0.05  # franja de las asas en la textura

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

FOOT, OUT, LIP, IN, FLOOR = 0, 1, 2, 3, 4


# ---------------------------------------------------------------- perfiles
def catmull(pts, n):
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for k in range(n + 1):
        s = k / n * (len(pts) - 1)
        i = min(len(pts) - 2, int(s))
        f = s - i
        p0, p1, p2, p3 = (np.array(P[i + q], float) for q in range(4))
        out.append(0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3))
    return [tuple(p) for p in out]


def vessel(foot, ctrl, wall, floor_y, n_out=48, n_in=40, w_in=0.6):
    """Perfil cerrado (radio, altura) del eje por fuera al eje por dentro, con la zona de cada punto.
    foot: puntos del pie, del eje hacia afuera (sin el primero de ctrl). ctrl: pared exterior de abajo arriba."""
    outer = catmull(ctrl, n_out)
    prof = [(p, FOOT) for p in foot] + [(p, OUT) for p in outer]
    # pared interior: la exterior desplazada hacia adentro por su normal
    o = np.array(outer)
    t = np.gradient(o, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    nrm = np.stack([t[:, 1], -t[:, 0]], 1)
    inner = o - wall * nrm
    # labio: media vuelta por arriba de la punta exterior a la interior
    po, pi = o[-1], inner[-1]
    c, rad = (po + pi) / 2, np.linalg.norm(po - pi) / 2
    a0 = math.atan2(po[1] - c[1], po[0] - c[0])
    for k in range(1, 10):
        ang = a0 + math.pi * k / 10
        prof.append(((c[0] + rad * math.cos(ang), c[1] + rad * 1.15 * math.sin(ang) * (1 if math.sin(ang) > 0 else 0.6)), LIP))
    keep = [p for p in inner[::-1] if p[1] > floor_y + 0.06]
    # re-muestreo uniforme de la pared interior
    ki = np.array(keep)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ki, axis=0), axis=1))])
    for s in np.linspace(0, d[-1], n_in):
        prof.append(((float(np.interp(s, d, ki[:, 0])), float(np.interp(s, d, ki[:, 1]))), IN))
    # fondo: curva suave hasta el piso interior y de ahí al eje
    last = np.array(prof[-1][0])
    end = np.array([max(0.02, last[0] - 0.09), floor_y])
    ctl = np.array([last[0] - 0.005, floor_y])
    for k in range(1, 7):
        s = k / 6
        q = (1 - s) ** 2 * last + 2 * (1 - s) * s * ctl + s * s * end
        prof.append(((float(q[0]), float(q[1])), FLOOR))
    for s in np.linspace(1, 0, 9)[1:]:
        prof.append(((float(end[0] * s), floor_y), FLOOR))
    pts = [p for p, _ in prof]
    zone = [z for _, z in prof]
    # v: longitud de arco con peso por zona (lo de adentro casi no se ve: le tocan menos píxeles)
    wz = {FOOT: 0.5, OUT: 1.0, LIP: 1.0, IN: w_in, FLOOR: w_in}
    d, dw = [0.0], [0.0]
    for i in range(1, len(pts)):
        step = math.dist(pts[i - 1], pts[i])
        d.append(d[-1] + step)
        dw.append(dw[-1] + step * wz[zone[i]])
    v = [H0 + (1 - H0) * x / dw[-1] for x in dw]
    return dict(pts=pts, zone=np.array(zone), v=np.array(v), arc=np.array(d), length=d[-1])


# ---------------------------------------------------------------- mallas
def lathe(bm, uv, prof, segs, xf=lambda p, th: p):
    """Torno dentro de bm. xf(p_blender, ángulo) deforma cada vértice (pico de la jarra, posición de la taza)."""
    pts, vs = prof["pts"], prof["v"]
    rings = []
    for (r, y) in pts:
        if r < 1e-6:
            rings.append([bm.verts.new(xf(Vector((0, 0, y)), 0.0))] * segs)
        else:
            row = []
            for i in range(segs):
                th = 2 * math.pi * i / segs
                row.append(bm.verts.new(xf(Vector((r * math.cos(th), r * math.sin(th), y)), th)))
            rings.append(row)
    for j in range(len(pts) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            quad = [(rings[j][i], i, j), (rings[j][i2], i + 1, j), (rings[j + 1][i2], i + 1, j + 1), (rings[j + 1][i], i, j + 1)]
            seen, face = set(), []
            for vv, ii, jj in quad:
                if vv in seen:
                    continue
                seen.add(vv)
                face.append((vv, ii, jj))
            if len(face) < 3:
                continue
            f = bm.faces.new([vv for vv, _, _ in face])
            for loop, (_, ii, jj) in zip(f.loops, face):
                loop[uv].uv = (ii / segs, vs[jj])


def sweep(bm, uv, path, w, t, m=14, u0=0.0, u1=1.0, xf=lambda p: p, power=2.0):
    """Asa: barrido de una superelipse (ancho w en Y, grueso t en el plano del asa) por path [(x, z)]; UV en la franja."""
    path = [np.array(p) for p in path]
    rows = []
    for k, p in enumerate(path):
        q = path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]
        tx, tz = q / np.linalg.norm(q)
        nx, nz = -tz, tx
        # se adelgaza un poco en los extremos, donde se pega
        s = k / (len(path) - 1)
        grow = 1 + 0.35 * (max(0, 0.12 - s) / 0.12) ** 2 + 0.35 * (max(0, s - 0.88) / 0.12) ** 2
        ring = []
        for j in range(m):
            ang = 2 * math.pi * j / m
            c, sn = math.cos(ang), math.sin(ang)
            cy = math.copysign(abs(c) ** (2 / power), c) * w / 2 * grow
            ct = math.copysign(abs(sn) ** (2 / power), sn) * t / 2 * grow
            ring.append(bm.verts.new(xf(Vector((p[0] + nx * ct, cy, p[1] + nz * ct)))))
        rows.append(ring)
    for k in range(len(rows) - 1):
        for j in range(m):
            j2 = (j + 1) % m
            f = bm.faces.new((rows[k][j], rows[k][j2], rows[k + 1][j2], rows[k + 1][j]))
            for loop, (kk, jj) in zip(f.loops, ((k, j), (k, j + 1), (k + 1, j + 1), (k + 1, j))):
                loop[uv].uv = (u0 + (u1 - u0) * kk / (len(rows) - 1), 0.004 + (H0 - 0.008) * jj / m)


def finish(name, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def smooth01(a_, b_, x):
    t = min(1.0, max(0.0, (x - a_) / (b_ - a_)))
    return t * t * (3 - 2 * t)


def r_at(prof, y):
    """Radio exterior a una altura (para pegar las asas a la pared)."""
    pts = [p for p, z in zip(prof["pts"], prof["zone"]) if z == OUT]
    ys = [p[1] for p in pts]
    return float(np.interp(y, ys, [p[0] for p in pts]))


# ---------------------------------------------------------------- las cinco piezas
PIECES = {}

# Jarrón Ceniza: 28 cm, barro bruñido, panza baja y cuello angosto con boca abierta (la silueta del hero).
vase = vessel(
    foot=[(0.0, 0.012), (0.5, 0.0), (0.56, 0.012)],
    ctrl=[(0.58, 0.04), (0.82, 0.3), (1.06, 0.78), (1.13, 1.16), (1.02, 1.56), (0.74, 1.95), (0.47, 2.25), (0.39, 2.47), (0.43, 2.66), (0.55, 2.8)],
    wall=0.07, floor_y=0.14, n_out=64, n_in=48, w_in=0.25)
PIECES["jarron-ceniza"] = dict(prof=vase, segs=96)

# Cuenco Maíz: 14 cm de diámetro, pie anular, paredes que abren.
bowl = vessel(
    foot=[(0.0, 0.05), (0.22, 0.05), (0.25, 0.008), (0.27, 0.0), (0.3, 0.0), (0.315, 0.02)],
    ctrl=[(0.32, 0.06), (0.4, 0.11), (0.53, 0.22), (0.63, 0.37), (0.685, 0.52), (0.7, 0.66)],
    wall=0.042, floor_y=0.11, n_out=40, n_in=36, w_in=0.9)
PIECES["cuenco-maiz"] = dict(prof=bowl, segs=96)

# Plato Sol Bajo: 26 cm, llano con ala y pie anular.
plate = vessel(
    foot=[(0.0, 0.03), (0.66, 0.03), (0.7, 0.004), (0.73, 0.0), (0.78, 0.0), (0.8, 0.018)],
    ctrl=[(0.81, 0.03), (0.92, 0.06), (1.02, 0.1), (1.14, 0.15), (1.24, 0.19), (1.3, 0.215)],
    wall=0.055, floor_y=0.085, n_out=34, n_in=30, w_in=1.2)
PIECES["plato-sol-bajo"] = dict(prof=plate, segs=128)

# Jarra Olivo: 1.2 L, 21 cm, panza, cuello y boca con pico; asa de cinta ancha.
jug = vessel(
    foot=[(0.0, 0.012), (0.5, 0.0), (0.55, 0.014)],
    ctrl=[(0.57, 0.05), (0.7, 0.3), (0.78, 0.7), (0.74, 1.1), (0.6, 1.48), (0.52, 1.74), (0.55, 1.94), (0.62, 2.08)],
    wall=0.05, floor_y=0.12, n_out=56, n_in=44, w_in=0.35)


def spout(p, th):
    """Pico jalado a mano hacia −X: la boca sale y sube; a los lados se aprieta un poco."""
    w = smooth01(1.86, 2.1, p.z)
    if w == 0:
        return p
    d = (th - math.pi + math.pi) % (2 * math.pi) - math.pi  # distancia angular a −X
    g = math.exp(-(d / 0.42) ** 2)
    pinch = math.exp(-((abs(d) - 0.78) / 0.28) ** 2)
    r = math.hypot(p.x, p.y)
    k = 1 + (0.32 * g - 0.07 * pinch) * w ** 1.6
    return Vector((p.x * k, p.y * k, p.z + 0.07 * g * w ** 2))


JUG_HANDLE = catmull([(r_at(jug, 1.82) - 0.03, 1.82), (0.78, 1.9), (1.0, 1.72), (1.06, 1.36), (0.98, 0.98), (0.84, 0.74), (r_at(jug, 0.66) - 0.03, 0.62)], 40)
PIECES["jarra-olivo"] = dict(prof=jug, segs=96, xf=spout, handles=[dict(path=JUG_HANDLE, w=0.24, t=0.075, power=3.2)])

# Par de tazas Barro: 280 ml, 10 cm, troncocónicas; dos tazas, una girada.
mug = vessel(
    foot=[(0.0, 0.01), (0.3, 0.0), (0.335, 0.012)],
    ctrl=[(0.345, 0.03), (0.36, 0.2), (0.385, 0.5), (0.415, 0.8), (0.44, 1.0)],
    wall=0.042, floor_y=0.1, n_out=36, n_in=30, w_in=0.5)
MUG_HANDLE = catmull([(r_at(mug, 0.84) - 0.03, 0.84), (0.6, 0.86), (0.7, 0.7), (0.68, 0.48), (0.58, 0.34), (r_at(mug, 0.3) - 0.03, 0.28)], 32)


def placed(x, y, rot, s=1.0):
    m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(s, 4)
    return lambda p, th=0.0: m @ p


MUGS = [placed(-0.5, 0.18, math.radians(-25)), placed(0.52, -0.2, math.radians(40), 0.985)]
PIECES["taza-barro-par"] = dict(prof=mug, segs=80, copies=MUGS, handles=[dict(path=MUG_HANDLE, w=0.1, t=0.07, power=2.2)])


def build(slug):
    P = PIECES[slug]
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for place in P.get("copies", [lambda p, th=0.0: p]):
        base = P.get("xf", lambda p, th: p)
        lathe(bm, uv, P["prof"], P["segs"], lambda p, th, base=base, place=place: place(base(p, th)))
        for h in P.get("handles", []):
            sweep(bm, uv, h["path"], h["w"], h["t"], m=16, power=h.get("power", 2.0), xf=place)
    return finish(slug, bm)


# ---------------------------------------------------------------- texturas (numpy, espacio UV)
def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def vnoise(x, y, px=None, seed=0):
    r = np.random.default_rng(seed)
    nx = int(px) if px else int(np.ceil(x.max())) + 2
    ny = int(np.ceil(y.max())) + 2
    lat = r.random((ny + 1, nx + 1))
    if px:
        lat[:, nx] = lat[:, 0]
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    if px:
        xi = xi % nx
    xi1 = xi + 1
    yi = np.clip(yi, 0, ny - 1)
    g = lambda yy, xx: lat[yy, xx]
    return (g(yi, xi) * (1 - fx) + g(yi, xi1) * fx) * (1 - fy) + (g(yi + 1, xi) * (1 - fx) + g(yi + 1, xi1) * fx) * fy


def fbm(x, y, px=None, oct=4, seed=0):
    s, amp, tot = 0, 1, 0
    for o in range(oct):
        f = 2 ** o
        s = s + amp * vnoise(x * f, y * f, px * f if px else None, seed + o)
        tot += amp
        amp *= 0.5
    return s / tot


def speckles(wx, wy, cell=0.03, dens=0.5, rmin=0.002, rmax=0.006, seed=3):
    """Motas (hierro, desgrasante) con tamaño en el mundo; una por celda, al azar."""
    out = np.zeros_like(wx)
    for ox in (0, 1):
        for oy in (0, 1):
            cx = np.floor(wx / cell) + ox - 0.5
            cy = np.floor(wy / cell) + oy - 0.5
            h = (np.sin(cx * 127.1 + cy * 311.7 + seed) * 43758.5453) % 1.0
            h2 = (np.sin(cx * 269.5 + cy * 183.3 + seed) * 43758.5453) % 1.0
            h3 = (np.sin(cx * 419.2 + cy * 371.9 + seed) * 43758.5453) % 1.0
            px_, py_ = (cx + h) * cell, (cy + h2) * cell
            rad = rmin + (rmax - rmin) * h3 ** 2
            d = np.hypot(wx - px_, wy - py_)
            out = np.maximum(out, (h3 < dens) * np.clip((rad - d) / (rad * 0.5), 0, 1))
    return out


def wavy(U, amp, freq, seed):
    return amp * (fbm(U * freq, np.zeros_like(U) + seed * 3.1, freq, 3, seed) - 0.5) * 2


def drips(U, seed, n=7, lmin=0.03, lmax=0.1, wmin=0.006, wmax=0.014):
    r = np.random.default_rng(seed)
    out = np.zeros_like(U)
    for c, ln, w in zip(r.random(n), lmin + r.random(n) * (lmax - lmin), wmin + r.random(n) * (wmax - wmin)):
        d = np.minimum(np.abs(U - c), 1 - np.abs(U - c))
        out = np.maximum(out, ln * np.clip(1 - (d / w) ** 2, 0, 1) ** 0.35)
    return out


def mix(a_, b_, m):
    """Mezcla; con colores (vectores de 3 o imágenes RGB) la máscara 2D se extiende a los canales."""
    m = np.asarray(m)
    if m.ndim == 2 and (np.ndim(a_) in (1, 3) or np.ndim(b_) in (1, 3)):
        m = m[..., None]
    return a_ * (1 - m) + b_ * m


def save(name, rgb):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    px = np.ones((h, w, 4), dtype=np.float32)
    px[..., :3] = np.clip(rgb, 0, 1) if rgb.ndim == 3 else np.clip(rgb, 0, 1)[..., None]
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = os.path.join(a.out, name + ".png")
    img.file_format = "PNG"
    img.save()
    return img


class Field:
    """Lo que cada píxel sabe de la pieza: ángulo, altura, radio, zona y coordenadas en el mundo."""

    def __init__(self, prof):
        U, V = np.meshgrid((np.arange(S) + 0.5) / S, (np.arange(S) + 0.5) / S)
        self.U, self.V = U, V
        vs = prof["v"]
        pts = np.array(prof["pts"])
        self.r = np.interp(V, vs, pts[:, 0])
        self.y = np.interp(V, vs, pts[:, 1])
        zi = np.clip(np.searchsorted(vs, V) - 1, 0, len(vs) - 1)
        self.zone = np.where(V < H0, -1, prof["zone"][zi])
        self.handle = V < H0
        self.length = prof["length"]
        # coordenadas «desenrolladas» en el mundo para ruido y motas con tamaño real
        self.wx = U * 2 * math.pi * np.maximum(self.r, 0.05)
        self.wy = np.interp(V, vs, prof["arc"])
        self.th = U * 2 * math.pi
        # tamaño de un píxel en el mundo (para el mapa de normales)
        self.dx = 2 * math.pi * np.maximum(self.r, 0.05) / S
        self.dy = np.maximum(np.gradient(self.wy, axis=0), 1e-5)
        self.dx = np.where(self.handle, 1.0 / S, self.dx)
        self.dy = np.where(self.handle, 0.15 / S, self.dy)

    def z(self, *zs):
        return np.isin(self.zone, zs).astype(float)


def normal_from(F, h, k=1.0):
    gy, gx = np.gradient(h)
    nx, ny = -gx / F.dx * k, -gy / F.dy * k
    nz = np.ones_like(nx)
    l = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    return np.stack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5], -1)


def rings(F, amp, period=0.075, seed=0):
    """Anillos del torno: ondulación de la pared según la altura, no del todo regular."""
    ph = fbm(F.U * 5, F.y * 3, 5, 2, seed) * 2.5
    return amp * np.sin(2 * math.pi * F.y / period + ph) * (0.6 + 0.4 * fbm(F.U * 9, F.y * 9, 9, 2, seed + 3))


# --- Jarrón Ceniza: terracota bruñida, dos bandas de engobe, hilera de puntos, cuello oscuro, nubes de fuego.
def tex_vase(F):
    TERRA, TERRA_L, TERRA_D = hexrgb("#a9532f"), hexrgb("#c16a3e"), hexrgb("#7a3a1e")
    SLIP, NECK, SMOKE = hexrgb("#e6c49c"), hexrgb("#6e3219"), hexrgb("#2e1d14")
    n = fbm(F.U * 6, F.wy * 2.2, 6, 4, 11)
    col = mix(TERRA_D, TERRA_L, np.clip(0.35 + 0.7 * (n - 0.5) + 0.5, 0, 1) * 0.6 + 0.2)
    col = mix(col, TERRA, 0.45)
    # nubes de fuego: manchas oscuras difusas donde la pieza tocó la leña
    cloud = np.clip((fbm(F.U * 3, F.wy * 0.8, 3, 4, 17) - 0.5) * 3.2, 0, 1) * F.z(OUT, LIP)
    col = mix(col, SMOKE, cloud * 0.6)
    # tono más cálido en la panza, donde pegó más el fuego
    warm = np.exp(-((F.y - 1.1) / 0.5) ** 2) * fbm(F.U * 4, F.wy, 4, 3, 19)
    col = mix(col, TERRA_L, warm * 0.35)
    # cuello y boca más oscuros (engobe rojo oscuro)
    neck = np.clip((F.y - 2.2 - wavy(F.U, 0.04, 8, 4)) / 0.03, 0, 1) * F.z(OUT, LIP)
    col = mix(col, NECK, neck * 0.9)
    col = mix(col, hexrgb("#c99a74"), F.z(LIP) * 0.25)
    # bandas de engobe pintadas a pincel: no del todo parejas
    band = np.zeros_like(F.U)
    for yc, w, s in ((0.72, 0.075, 1), (0.95, 0.045, 2)):
        e = F.y - yc - wavy(F.U, 0.012, 6, s)
        edge = w / 2 + wavy(F.U, 0.006, 22, s + 9)
        band = np.maximum(band, np.clip((edge - np.abs(e)) / 0.006, 0, 1))
    band *= F.z(OUT) * (0.82 + 0.18 * fbm(F.U * 40, F.y * 30, 40, 2, 21))
    col = mix(col, SLIP, band)
    # hilera de puntos de engobe (14 alrededor)
    dots = np.zeros_like(F.U)
    for i in range(14):
        c = (i + 0.5) / 14
        du = np.minimum(np.abs(F.U - c), 1 - np.abs(F.U - c)) * 2 * math.pi * F.r
        dv = F.y - (1.32 + 0.02 * ((i % 2) - 0.5))
        rr = 0.05 * (1 + 0.15 * math.sin(i * 7.1))
        dots = np.maximum(dots, np.clip((rr - np.hypot(du, dv)) / 0.008, 0, 1))
    dots *= F.z(OUT)
    col = mix(col, SLIP, dots * 0.92)
    # interior: barro crudo, más claro y sin bruñir; el fondo queda en sombra
    raw = mix(hexrgb("#9d5434"), hexrgb("#b9714a"), fbm(F.U * 20, F.wy * 6, 20, 3, 31))
    inside = F.z(IN, FLOOR)
    deep = np.clip((F.V - 0.86) / 0.14, 0, 1)
    col = mix(col, raw * (1 - 0.55 * deep[..., None]), inside)
    # pie sin bruñir
    col = mix(col, hexrgb("#b26a45"), F.z(FOOT) * 0.8)
    sp = speckles(F.wx, F.wy, seed=5) * 0.6
    col = mix(col, hexrgb("#3a2216"), sp)
    # bruñido: rayas de la piedra (casi verticales), más brillo donde pasó más veces
    streak = fbm(F.U * 180, F.wy * 3, 180, 2, 41)
    rough = 0.34 + 0.22 * (streak - 0.5) + 0.12 * (n - 0.5)
    rough = np.where(band > 0.5, 0.62, rough)
    rough = np.where(dots > 0.5, 0.6, rough)
    rough = mix(rough, 0.85 + 0.0 * F.U, np.maximum(inside, F.z(FOOT)))
    h = 0.0012 * (streak - 0.5) * F.z(OUT) + 0.0016 * (band + dots) + rings(F, 0.006, 0.09, 7) * inside
    h += 0.0015 * fbm(F.U * 90, F.wy * 30, 90, 2, 51) * (inside + F.z(FOOT))
    return col, rough, h


# --- Cuenco Maíz: loza con vidriado crema brillante, orilla óxido, pie sin esmaltar.
def tex_bowl(F):
    CREAM, CREAM_D, OXIDE, BISQUE = hexrgb("#f1e6cf"), hexrgb("#ddc9a4"), hexrgb("#8f4a22"), hexrgb("#cfa47a")
    n = fbm(F.U * 6, F.wy * 8, 6, 4, 61)
    col = mix(CREAM, CREAM_D, np.clip((n - 0.35) * 1.4, 0, 1) * 0.6)
    # el vidriado se junta más grueso (y más tostado) en el fondo
    pool = np.clip((F.V - 0.9) / 0.1, 0, 1) * F.z(FLOOR, IN)
    col = mix(col, hexrgb("#d3b98c"), pool * 0.45)
    # orilla óxido: más intensa en el labio y se desvanece hacia abajo por los dos lados
    rim_d = np.abs(F.y - 0.66)
    oxide = np.clip(1 - (rim_d - 0.012 - wavy(F.U, 0.01, 11, 3)) / 0.03, 0, 1) * F.z(OUT, LIP, IN)
    col = mix(col, OXIDE, oxide * 0.85)
    col = mix(col, hexrgb("#c58a54"), np.clip(oxide * (1 - oxide) * 3, 0, 1) * 0.35)  # transición miel
    # el esmalte termina arriba del pie con orilla irregular y algunas gotas
    edge = 0.115 + wavy(F.U, 0.012, 9, 1) - drips(F.U, 7, 6, 0.01, 0.035)
    glazed_out = np.clip((F.y - edge) / 0.006, 0, 1)
    glazed = np.where(F.zone == OUT, glazed_out, np.where(F.zone == FOOT, 0, 1))
    bis = BISQUE * (0.92 + 0.16 * fbm(F.U * 80, F.wy * 80, 80, 2, 63))[..., None]
    col = mix(bis, col, glazed)
    # engrosamiento del esmalte en su orilla (un hilo más oscuro)
    thick = np.exp(-((F.y - edge - 0.008) / 0.006) ** 2) * (F.zone == OUT)
    col = mix(col, hexrgb("#c9ad80"), thick * 0.5)
    sp = speckles(F.wx, F.wy, cell=0.028, dens=0.45, rmin=0.0015, rmax=0.0045, seed=65)
    col = mix(col, hexrgb("#5b3a22"), sp * (0.75 * glazed + 0.4))
    rough = mix(0.82 + 0.0 * F.U, 0.07 + 0.04 * n, glazed)
    h = rings(F, 0.0009, 0.07, 8) * glazed + 0.003 * thick + 0.002 * fbm(F.U * 100, F.wy * 100, 100, 2, 67) * (1 - glazed)
    return col, rough, h


# --- Plato Sol Bajo: engobe oscuro con esgrafiado (círculos, rayos) que deja ver el barro claro.
def tex_plate(F):
    DARK, CLAY, ACC, ACC2 = hexrgb("#3f251a"), hexrgb("#d6b48e"), hexrgb("#a3452a"), hexrgb("#8e3a22")
    n = fbm(F.U * 6, F.wy * 6, 6, 4, 71)
    top = F.z(IN, FLOOR, LIP)
    r = F.r
    # engobe con pinceladas
    brush = fbm(F.U * 120, F.wy * 2, 120, 2, 73)
    slip = DARK * (0.88 + 0.2 * n + 0.1 * (brush - 0.5))[..., None]
    clay = CLAY * (0.9 + 0.15 * fbm(F.U * 70, F.wy * 70, 70, 2, 75))[..., None]
    jit = 0.004 * (fbm(F.U * 60, F.wy * 10, 60, 2, 77) - 0.5)
    lines = np.zeros_like(r)
    for rc, w in ((1.115, 0.018), (0.94, 0.012)):
        lines = np.maximum(lines, np.clip((w / 2 - np.abs(r - rc + jit)) / 0.003, 0, 1))
    # rayos entre el disco y los anillos
    for i in range(16):
        th0 = (i + 0.25 * math.sin(i * 3.3) * 0.1) / 16 * 2 * math.pi
        d = (F.th - th0 + math.pi) % (2 * math.pi) - math.pi
        dist = np.abs(d) * r
        lim = np.clip((r - 0.75) / 0.01, 0, 1) * np.clip((1.065 - r) / 0.01, 0, 1)
        lines = np.maximum(lines, np.clip((0.01 - dist + jit) / 0.003, 0, 1) * lim)
    disk = np.clip((0.715 - r + jit * 2) / 0.004, 0, 1)
    ring2 = np.clip((0.013 - np.abs(r - 0.48 + jit)) / 0.003, 0, 1)
    center = np.clip((0.18 - r + jit) / 0.004, 0, 1)
    scraped = np.maximum(lines, disk) * top
    col = mix(slip, clay, scraped)
    col = mix(col, ACC, ring2 * top * 0.95)
    col = mix(col, ACC2 * (0.95 + 0.1 * n[..., None]), center * top)
    # revés: barro claro con escurridos del engobe cerca de la orilla
    under = F.z(OUT, FOOT)
    spill = np.clip((F.y - 0.17 - wavy(F.U, 0.02, 8, 5) + drips(F.U, 9, 9, 0.01, 0.05)) / 0.006, 0, 1) * (F.zone == OUT)
    col = mix(col, mix(clay, slip, spill), under)
    sp = speckles(F.wx, F.wy, seed=79) * 0.5
    col = mix(col, hexrgb("#2a1a10"), sp * (1 - scraped))
    rough = np.where(top > 0.5, 0.48 + 0.12 * (brush - 0.5), 0.8)
    rough = mix(rough, 0.72 + 0.0 * F.U, scraped)
    # el esgrafiado queda hundido unas décimas de milímetro, con orilla levantada
    h = -0.0009 * scraped + 0.0004 * np.clip(np.gradient(scraped, axis=0) ** 2 * 50, 0, 1)
    h += 0.0004 * (brush - 0.5) * top + 0.0018 * fbm(F.U * 80, F.wy * 80, 80, 2, 81) * under
    return col, rough, h


# --- Jarra Olivo: vidriado verde olivo mate que se aclara en los filos y anillos; pie de barro.
def tex_jug(F):
    OLIVE, OLIVE_L, OLIVE_D, BREAK = hexrgb("#5f6d33"), hexrgb("#8a8f4d"), hexrgb("#3f4a22"), hexrgb("#9b7a45")
    BISQUE = hexrgb("#b88259")
    n = fbm(F.U * 7, F.wy * 4, 7, 4, 91)
    rg = rings(F, 1.0, 0.085, 93)
    col = mix(OLIVE, OLIVE_D, np.clip((n - 0.4) * 1.6, 0, 1) * 0.6)
    # donde el esmalte es delgado (crestas de los anillos, labio) se ve más claro y tostado
    thin = np.clip(0.5 + 0.6 * rg, 0, 1) * 0.14
    col = mix(col, OLIVE_L, thin)
    lip = F.z(LIP) + np.exp(-((F.y - 2.08) / 0.05) ** 2) * F.z(OUT, IN) * 0.6
    col = mix(col, BREAK, np.clip(lip, 0, 1) * 0.6)
    # el vidriado se escurre: termina arriba del pie en gotas
    edge = 0.2 + wavy(F.U, 0.02, 9, 2) - drips(F.U, 13, 9, 0.02, 0.08)
    glazed = np.where(F.zone == OUT, np.clip((F.y - edge) / 0.008, 0, 1), np.where(F.zone == FOOT, 0, 1.0))
    glazed = np.where(F.handle, 1.0, glazed)
    roll = np.exp(-((F.y - edge - 0.012) / 0.01) ** 2) * (F.zone == OUT)
    col = mix(col, OLIVE_D * 0.8, roll * 0.7)
    bis = BISQUE * (0.9 + 0.18 * fbm(F.U * 80, F.wy * 80, 80, 2, 95))[..., None]
    col = mix(bis, col, glazed)
    # adentro un poco más brillante y oscuro
    col = mix(col, col * 0.85, F.z(IN, FLOOR) * np.clip((F.V - 0.6) / 0.4, 0, 1))
    sp = speckles(F.wx, F.wy, cell=0.03, dens=0.55, seed=97)
    col = mix(col, hexrgb("#2f2814"), sp * 0.6)
    rough = mix(0.82 + 0.0 * F.U, 0.5 + 0.12 * (n - 0.5) - 0.12 * thin, glazed)
    rough = np.where(F.zone >= IN, rough - 0.15, rough)
    h = 0.0011 * rg * glazed + 0.0025 * roll + 0.0018 * fbm(F.U * 90, F.wy * 90, 90, 2, 99) * (1 - glazed)
    h += 0.0007 * fbm(F.U * 60, F.wy * 40, 60, 2, 101)  # piel de naranja del vidriado
    return col, rough, h


# --- Par de tazas Barro: barro rojo bruñido, trazos de engobe, interior vidriado café que se asoma por el labio.
def tex_mug(F):
    RED, RED_L, RED_D = hexrgb("#8f4024"), hexrgb("#a95533"), hexrgb("#6a2c17")
    SLIP, GLAZE, GLAZE_D = hexrgb("#d6a670"), hexrgb("#5a2a15"), hexrgb("#38180b")
    n = fbm(F.U * 6, F.wy * 4, 6, 4, 111)
    col = mix(RED, RED_L, np.clip((n - 0.45) * 1.5, 0, 1) * 0.6)
    col = mix(col, RED_D, np.clip((0.5 - n) * 1.5, 0, 1) * 0.5)
    # trazos verticales de engobe (18 alrededor) en la franja media
    st = np.zeros_like(F.U)
    for i in range(18):
        c = (i + 0.5) / 18 + 0.004 * math.sin(i * 5.3)
        du = np.minimum(np.abs(F.U - c), 1 - np.abs(F.U - c)) * 2 * math.pi * F.r
        y0, y1 = 0.4 + 0.012 * math.sin(i * 2.1), 0.66 + 0.012 * math.cos(i * 1.7)
        w = 0.026 * (1 - 0.35 * np.clip((F.y - y0) / (y1 - y0), 0, 1))  # el pincel se adelgaza al subir
        inside = np.clip((F.y - y0) / 0.01, 0, 1) * np.clip((y1 - F.y) / 0.02, 0, 1)
        st = np.maximum(st, np.clip((w - du) / 0.005, 0, 1) * inside)
    st *= F.z(OUT) * (0.8 + 0.2 * fbm(F.U * 50, F.y * 40, 50, 2, 113))
    # línea fina abajo
    line = np.clip((0.009 - np.abs(F.y - 0.24 - wavy(F.U, 0.006, 6, 4))) / 0.003, 0, 1) * F.z(OUT)
    col = mix(col, SLIP, st)
    col = mix(col, RED_D * 0.8, line)
    # vidriado interior que se desborda por el labio
    edge = 0.93 + wavy(F.U, 0.012, 8, 6) - drips(F.U, 17, 5, 0.01, 0.04)
    g_out = np.where(F.zone == OUT, np.clip((F.y - edge) / 0.005, 0, 1), 0)
    glazed = np.maximum(g_out, F.z(LIP, IN, FLOOR))
    gl = mix(GLAZE, GLAZE_D, np.clip((F.V - 0.75) / 0.25, 0, 1) * 0.7 + 0.15 * (n - 0.5))
    col = mix(col, gl, glazed)
    sp = speckles(F.wx, F.wy, seed=115) * 0.55
    col = mix(col, hexrgb("#2b140a"), sp * (1 - glazed))
    streak = fbm(F.U * 150, F.wy * 3, 150, 2, 117)
    rough = 0.38 + 0.2 * (streak - 0.5)
    rough = np.where(st > 0.5, 0.6, rough)
    rough = mix(rough, 0.1 + 0.0 * F.U, glazed)
    rough = np.where(F.zone == FOOT, 0.85, rough)
    h = 0.001 * (streak - 0.5) * (1 - glazed) + 0.0012 * st + rings(F, 0.0018, 0.07, 119) * glazed
    return col, rough, h


TEX = {"jarron-ceniza": tex_vase, "cuenco-maiz": tex_bowl, "plato-sol-bajo": tex_plate, "jarra-olivo": tex_jug, "taza-barro-par": tex_mug}

# ---------------------------------------------------------------- render de revisión
def mat(slug):
    m = bpy.data.materials.new(slug)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(a.out, slug + ".png"))
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    r = nt.nodes.new("ShaderNodeTexImage")
    r.image = bpy.data.images.load(os.path.join(a.out, slug + "-r.png"))
    r.image.colorspace_settings.name = "Non-Color"
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(r.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nm_t = nt.nodes.new("ShaderNodeTexImage")
    nm_t.image = bpy.data.images.load(os.path.join(a.out, slug + "-n.png"))
    nm_t.image.colorspace_settings.name = "Non-Color"
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(nm_t.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def render(ob, slug):
    for o in list(scene.collection.objects):
        o.hide_render = o is not ob and o.name not in ("floor", "key", "fill", "rim", "cam")
    ob.data.materials.clear()
    ob.data.materials.append(mat(slug))
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    lo = Vector((min(p.x for p in bb), min(p.y for p in bb), min(p.z for p in bb)))
    hi = Vector((max(p.x for p in bb), max(p.y for p in bb), max(p.z for p in bb)))
    c = (lo + hi) / 2
    rad = (hi - lo).length / 2
    dist = rad / math.sin(math.radians(15)) * 1.05
    el, az = math.radians(22), math.radians(-28)
    pos = c + Vector((dist * math.cos(el) * math.sin(az), -dist * math.cos(el) * math.cos(az), dist * math.sin(el)))
    cam = bpy.data.objects["cam"]
    cam.location = pos
    cam.rotation_euler = (c - pos).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(a.out, slug + "-preview.png")
    bpy.ops.render.render(write_still=True)


def setup_render():
    floor = bpy.data.meshes.new("floor")
    bmf = bmesh.new()
    bmesh.ops.create_grid(bmf, x_segments=1, y_segments=1, size=30)
    bmf.to_mesh(floor)
    bmf.free()
    fl = bpy.data.objects.new("floor", floor)
    fm = bpy.data.materials.new("floor")
    fm.use_nodes = True
    b_ = next(nd for nd in fm.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
    b_.inputs["Base Color"].default_value = (0.62, 0.5, 0.38, 1)
    b_.inputs["Roughness"].default_value = 0.9
    fl.data.materials.append(fm)
    scene.collection.objects.link(fl)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.angle = math.radians(30)
    scene.collection.objects.link(cam)
    scene.camera = cam
    for name, energy, size, pos in (("key", 900, 4, (-4, -5, 6)), ("fill", 250, 6, (6, -3, 3)), ("rim", 500, 3, (2, 6, 5))):
        L = bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA"))
        L.data.energy, L.data.size = energy, size
        L.location = pos
        L.rotation_euler = (Vector((0, 0, 1)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(L)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    next(nd for nd in w.node_tree.nodes if nd.type == "BACKGROUND").inputs["Color"].default_value = (0.5, 0.42, 0.34, 1)
    scene.world = w
    scene.render.engine = "CYCLES"
    scene.cycles.samples = a.samples
    scene.cycles.device = "CPU"
    scene.render.resolution_x, scene.render.resolution_y = 720, 720
    scene.view_settings.view_transform = "AgX"


# ---------------------------------------------------------------- todo
slugs = [s for s in PIECES if not a.only or s in a.only.split(",")]
objs = {}
for slug in slugs:
    ob = build(slug)
    objs[slug] = ob
    F = Field(PIECES[slug]["prof"])
    col, rough, h = TEX[slug](F)
    save(slug, col)
    save(slug + "-r", np.clip(rough, 0.03, 1))
    save(slug + "-n", normal_from(F, h))
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, slug + ".glb"), export_format="GLB", use_selection=True,
                              export_materials="NONE", export_yup=True, export_apply=True)
    print(f"tierra-alta: {slug}: {len(ob.data.polygons)} caras, {len(ob.data.vertices)} vértices")

if not a.no_render:
    setup_render()
    for slug, ob in objs.items():
        render(ob, slug)
print("tierra-alta: listo en", a.out)
