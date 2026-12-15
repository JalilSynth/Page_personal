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
ap.add_argument("--stills", action="store_true", help="fotos de catálogo <slug>-foto.png (fondo transparente con sombra)")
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
    """Devuelve [pieza, prop?]. Torno + asas, o una tela/cojín (cloth)."""
    P = PIECES[slug]
    if "cloth" in P:
        return P["cloth"]()
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    copies = P.get("copies", [lambda p, th=0.0: p])
    for k, place in enumerate(copies):
        base = P.get("xf", lambda p, th: p)
        if k == 0 or not P.get("one_lathe"):
            lathe(bm, uv, P["prof"], P["segs"], lambda p, th, base=base, place=place: place(base(p, th)))
        for h in P.get("handles", []):
            sweep(bm, uv, h["path"], h["w"], h["t"], m=16, power=h.get("power", 2.0), xf=place)
    return [finish(slug, bm)]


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

# ---------------------------------------------------------------- cestería y textiles
# Unidades iguales que la cerámica (1 = 10 cm). La tela se simula en metros (la gravedad de Blender es real) y se
# escala ×10 al final. Los textiles llevan la trama en un mapa de normales chico que se repite (REPEAT); el color y
# la rugosidad van una sola vez sobre la pieza. Los soportes (mesa, vara) son una malla aparte llamada «prop».
REPEAT = {}
WEAVE = {}


def flat_uv_strip(me, flip=False):
    """UV de la rejilla (0–1) → franja de la pieza [H0, 1] en v."""
    uv = me.uv_layers.active.data
    for d in uv:
        u, v = d.uv
        d.uv = (u, H0 + (1 - H0) * v)


def grid(name, w, l, nx, ny, z):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=nx, y_subdivisions=ny, size=1, location=(0, 0, z))
    ob = bpy.context.object
    ob.name = name
    ob.scale = (w, l, 1)
    bpy.ops.object.transform_apply(scale=True)
    return ob


def collider(ob, thick=0.004):
    ob.modifiers.new("col", "COLLISION")
    ob.collision.thickness_outer = thick
    ob.collision.cloth_friction = 8


def simulate(cl, frames, mass=0.3, tension=40, bending=2.0, quality=8, dist=0.005):
    m = cl.modifiers.new("cloth", "CLOTH")
    s = m.settings
    s.quality, s.mass, s.tension_stiffness, s.compression_stiffness = quality, mass, tension, tension
    s.bending_stiffness, s.air_damping = bending, 2.0
    m.collision_settings.distance_min = dist
    m.collision_settings.use_self_collision = False
    m.point_cache.frame_end = frames
    scene.frame_start, scene.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(cl.evaluated_get(dg))
    cl.modifiers.clear()
    old = cl.data
    cl.data = me
    bpy.data.meshes.remove(old)
    scene.frame_set(1)
    return cl


def thicken(ob, t):
    m = ob.modifiers.new("solid", "SOLIDIFY")
    m.thickness, m.offset, m.use_even_offset = t, 0.0, True
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)


def to_units(ob, smooth=True):
    """Metros → 1 = 10 cm, con la pieza apoyada en z = 0. Los soportes (cajas) van con caras planas."""
    ob.scale = (10, 10, 10)
    ob.location = (ob.location.x * 10, ob.location.y * 10, ob.location.z * 10)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, scale=True, rotation=True)
    if not smooth and ob.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    ob.data.shade_flat() if not smooth else ob.data.shade_smooth()
    return ob


def box(name, size, loc, bm=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return ob


def join(objs, name):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.object
    ob.name = name
    ob.data.name = name
    return ob


def table(w, l, h, name="prop"):
    """Mesa de madera sencilla: cubierta con canto redondeado y cuatro patas. Devuelve (mesa, colisionador)."""
    top = box("top", (w, l, 0.035), (0, 0, h - 0.0175))
    bev = top.modifiers.new("bev", "BEVEL")
    bev.width, bev.segments = 0.008, 3
    bpy.context.view_layer.objects.active = top
    bpy.ops.object.modifier_apply(modifier="bev")
    legs = [box("leg", (0.05, 0.05, h - 0.035), (sx * (w / 2 - 0.07), sy * (l / 2 - 0.07), (h - 0.035) / 2)) for sx in (-1, 1) for sy in (-1, 1)]
    col = box("col", (w, l, 0.035), (0, 0, h - 0.0175))
    collider(col)
    t = join([top] + legs, name)
    if not t.data.uv_layers:
        t.data.uv_layers.new(name="UVMap")
    return t, col


def strands(anchors, dirs, length, n_seg=6, r=0.0022, sag=0.0, floor=None, seed=1, knot=0.0):
    """Flecos: hilos de 4 caras desde cada ancla en su dirección, con caída (sag) y un nudo opcional cerca del
    inicio. UV en la franja de abajo (v < H0). Devuelve un objeto."""
    rng = np.random.default_rng(seed)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for k, (p0, d) in enumerate(zip(anchors, dirs)):
        p0, d = np.array(p0, float), np.array(d, float)
        d /= np.linalg.norm(d)
        ln = length * (0.88 + 0.24 * rng.random())
        sway = rng.normal(0, 0.12, 3)
        pts = []
        for i in range(n_seg + 1):
            s = i / n_seg
            q = p0 + d * ln * s + np.array([0, 0, -sag * s * s]) + sway * ln * 0.12 * s * s
            if floor is not None:
                q[2] = max(q[2], floor)
            pts.append(q)
        rows = []
        for i, q in enumerate(pts):
            t = pts[min(i + 1, n_seg)] - pts[max(i - 1, 0)]
            t /= np.linalg.norm(t)
            a_ = np.cross(t, [0, 0, 1.0]) if abs(t[2]) < 0.9 else np.cross(t, [1.0, 0, 0])
            a_ /= np.linalg.norm(a_)
            b_ = np.cross(t, a_)
            s = i / n_seg
            rr = r * (1 + (2.2 if knot and abs(s - knot) < 0.08 else 0)) * (1 - 0.4 * s ** 3)
            rows.append([bm.verts.new(Vector(q + rr * (math.cos(j * math.pi / 2) * a_ + math.sin(j * math.pi / 2) * b_))) for j in range(4)])
        u0 = rng.random() * 0.9
        for i in range(n_seg):
            for j in range(4):
                j2 = (j + 1) % 4
                f = bm.faces.new((rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]))
                for loop, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                    loop[uv].uv = (u0 + 0.08 * ii / n_seg, 0.004 + (H0 - 0.008) * jj / 4)
    return finish("fringe", bm)


def edge_points(ob, pick):
    """Vértices de un borde de la tela simulada (pick(u, v) sobre la UV original de la rejilla)."""
    me = ob.data
    uvl = me.uv_layers.active.data
    seen = {}
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            u, v = uvl[li].uv
            if pick(u, (v - H0) / (1 - H0)):
                seen[vi] = (u, me.vertices[vi].co.copy())
    return [c for _, c in sorted(seen.values(), key=lambda x: x[0])]


def cloth_piece(slug, w, l, nx, ny, setup, frames, thick=0.003, fringe=None, **sim):
    """Tela de w × l metros (u a lo ancho, v a lo largo) simulada sobre lo que arme setup(); devuelve [tela, prop]."""
    prop, cols = setup()
    cl = grid(slug, w, l, nx, ny, sim.pop("z", 1.0))
    if sim.pop("rot90", False):
        cl.rotation_euler = (0, 0, math.pi / 2)
        bpy.ops.object.transform_apply(rotation=True)
    simulate(cl, frames, **sim)
    flat_uv_strip(cl.data)
    parts = [cl]
    if fringe:
        for end in (0, 1):
            pts = edge_points(cl, lambda u, v, end=end: abs(v - end) < 1e-4)
            pts = pts[:: max(1, len(pts) // fringe["n"])]
            if len(pts) < 2:
                continue
            dirs = [(0, 0, -1)] * len(pts) if fringe.get("hang") else None
            if dirs is None:  # sigue la tela hacia afuera, sobre el piso
                c = sum(pts, Vector()) / len(pts)
                out = (c - cl.matrix_world.translation)
                out.z = 0
                dirs = [tuple(out.normalized())] * len(pts)
            parts.append(strands([tuple(p) for p in pts], dirs, fringe["len"], r=fringe.get("r", 0.0022), sag=fringe.get("sag", 0),
                                 floor=fringe.get("floor"), seed=end + 3, knot=fringe.get("knot", 0)))
    thicken(cl, thick)
    ob = join(parts, slug) if len(parts) > 1 else parts[0]
    for c in cols:
        bpy.data.objects.remove(c)
    return [to_units(ob)] + ([to_units(prop, smooth=False)] if prop else [])


def setup_table(w, l, h):
    return lambda: (lambda t: (t[0], [t[1]]))(table(w, l, h))


def setup_rod():
    def f():
        bpy.ops.mesh.primitive_cylinder_add(radius=0.016, depth=1.0, vertices=32, location=(0, 0, 1.2), rotation=(0, math.pi / 2, 0))
        rod = bpy.context.object
        caps = []
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.028, segments=24, ring_count=12, location=(sx * 0.5, 0, 1.2))
            caps.append(bpy.context.object)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.02, depth=1.0, vertices=24, location=(0, 0, 1.2), rotation=(0, math.pi / 2, 0))
        col = bpy.context.object
        collider(col, 0.003)
        p = join([rod] + caps, "prop")
        if not p.data.uv_layers:
            p.data.uv_layers.new(name="UVMap")
        return p, [col]
    return f


def setup_floor():
    def f():
        g = grid("piso", 4, 4, 1, 1, 0)
        collider(g)
        return None, [g]
    return f


# Mantel Surco: 150 × 220 cm sobre una mesa de 100 × 160 cm.
PIECES["mantel-surco"] = dict(cloth=lambda: cloth_piece("mantel-surco", 1.5, 2.2, 54, 80, setup_table(1.0, 1.6, 0.75), 70, z=0.8, mass=0.25, bending=1.2),
                              size=(1.5, 2.2), tile=0.024)
# Camino Trama: 35 × 160 cm con fleco corto, sobre una mesa de 80 × 120 cm.
PIECES["camino-trama"] = dict(cloth=lambda: cloth_piece("camino-trama", 0.35, 1.6, 14, 72, setup_table(0.8, 1.2, 0.75), 70, z=0.79, mass=0.2, bending=2.5,
                                                         fringe=dict(n=26, len=0.035, hang=True, r=0.0016)), size=(0.35, 1.6), tile=0.024)
# Rebozo Alba: 70 × 220 cm colgado de una vara, rapacejo anudado de 25 cm.
PIECES["rebozo-alba"] = dict(cloth=lambda: cloth_piece("rebozo-alba", 0.7, 2.2, 26, 90, setup_rod(), 90, z=1.26, mass=0.12, bending=0.6, tension=30,
                                                        fringe=dict(n=40, len=0.25, hang=True, r=0.0018, knot=0.12)), size=(0.7, 2.2), tile=0.018)
# Tapete Rombos: 120 × 180 cm en el piso, con fleco en los extremos y una esquina levantada.
PIECES["tapete-rombos"] = dict(cloth=lambda: rug(), size=(1.2, 1.8), tile=0.06)


def rug():
    w, l = 1.2, 1.8
    cl = grid("tapete-rombos", w, l, 48, 72, 0.006)
    for v in cl.data.vertices:
        x, y = v.co.x, v.co.y
        # esquina que se levanta un poco y ondulación suave de tapete recién extendido
        dc = math.hypot(x - w / 2, y - l / 2)
        v.co.z += 0.05 * max(0, 1 - dc / 0.28) ** 2.2 + 0.004 * math.sin(x * 9 + y * 4) * math.sin(y * 6)
    flat_uv_strip(cl.data)
    parts = [cl]
    for end in (0, 1):
        pts = edge_points(cl, lambda u, v, end=end: abs(v - end) < 1e-4)[::2]
        d = (0, 1 if end else -1, 0)
        parts.append(strands([tuple(p) for p in pts], [d] * len(pts), 0.07, r=0.003, floor=0.002, seed=end + 9))
    thicken(cl, 0.012)
    ob = join(parts, "tapete-rombos")
    return [to_units(ob)]


def cushion():
    """Cojín de 45 × 45 cm: dos caras infladas unidas por un cordón; parado y un poco inclinado."""
    n, W, Hh = 44, 0.45, 0.075
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rng = np.random.default_rng(4)
    for side in (1, -1):
        rows = []
        for j in range(n + 1):
            row = []
            for i in range(n + 1):
                x, y = -1 + 2 * i / n, -1 + 2 * j / n
                # los lados se meten un poco al centro (orejas en las esquinas)
                px = x * W / 2 * (1 - 0.07 * (1 - y * y))
                py = y * W / 2 * (1 - 0.07 * (1 - x * x))
                puff = (max(0, 1 - abs(x) ** 2.4) * max(0, 1 - abs(y) ** 2.4)) ** 0.55
                # arrugas: pliegues que salen de las esquinas y un hundido suave en medio
                corner = sum(math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 0.5) * math.sin(14 * ((x - cx) * cy - (y - cy) * cx) + side) for cx in (-1, 1) for cy in (-1, 1))
                crease = 0.18 * corner * (1 - puff) * puff ** 0.3 + 0.06 * math.sin(4 * x - 3 * y + 2 * side) * puff - 0.07 * math.exp(-(x * x + y * y) / 0.08)
                z = side * Hh * (puff + crease)
                row.append(bm.verts.new((px, py, z)))
            rows.append(row)
        v0 = H0 + (1 - H0) * (0 if side > 0 else 0.5)
        for j in range(n):
            for i in range(n):
                q = (rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])
                f = bm.faces.new(q if side > 0 else q[::-1])
                ids = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
                for loop, (ii, jj) in zip(f.loops, ids if side > 0 else ids[::-1]):
                    loop[uv].uv = (ii / n, v0 + (1 - H0) * 0.5 * jj / n)
    # las dos caras comparten la orilla: así la malla queda cerrada y las normales apuntan hacia afuera
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    body = finish("funda-aurora", bm)
    # cordón de la costura (barrido por el contorno) y botón de madera atrás: en la franja
    edge = []
    for k in range(4 * n):
        s = k / (4 * n) * 4
        side, t = int(s), s - int(s)
        x, y = [(-1 + 2 * t, -1), (1, -1 + 2 * t), (1 - 2 * t, 1), (-1, 1 - 2 * t)][side]
        edge.append((x * W / 2 * (1 - 0.07 * (1 - y * y)), y * W / 2 * (1 - 0.07 * (1 - x * x))))
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    m = 8
    rows = []
    for k, (x, y) in enumerate(edge):
        x2, y2 = edge[(k + 1) % len(edge)]
        tx, ty = x2 - x, y2 - y
        l_ = math.hypot(tx, ty)
        nx_, ny_ = ty / l_, -tx / l_
        rows.append([bm.verts.new((x + nx_ * 0.004 * math.cos(2 * math.pi * j / m), y + ny_ * 0.004 * math.cos(2 * math.pi * j / m), 0.004 * math.sin(2 * math.pi * j / m))) for j in range(m)])
    for k in range(len(rows)):
        for j in range(m):
            f = bm.faces.new((rows[k][j], rows[k][(j + 1) % m], rows[(k + 1) % len(rows)][(j + 1) % m], rows[(k + 1) % len(rows)][j]))
            for loop, (kk, jj) in zip(f.loops, ((k, j), (k, j + 1), (k + 1, j + 1), (k + 1, j))):
                loop[uv].uv = (0.5 + 0.4 * kk / len(rows), 0.004 + (H0 - 0.008) * jj / m)
    pipe = finish("cordon", bm)
    yb = 0.13 / (W / 2)
    back = -Hh * (max(0, 1 - abs(yb) ** 2.4)) ** 0.55
    bpy.ops.mesh.primitive_cylinder_add(radius=0.013, depth=0.008, vertices=24, location=(0, 0.13, back - 0.001))
    btn = bpy.context.object
    for li, d in enumerate(btn.data.uv_layers.active.data):
        d.uv = (0.93 + 0.05 * (li % 4) / 4, H0 * 0.5)
    ob = join([body, pipe, btn], "funda-aurora")
    # parado, un poco hacia atrás y girado, apoyado en z = 0
    ob.rotation_euler = (math.radians(74), 0, math.radians(-18))
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(rotation=True)
    zmin = min(v.co.z for v in ob.data.vertices)
    ob.location.z = -zmin
    return [to_units(ob)]


PIECES["funda-aurora"] = dict(cloth=cushion, size=(0.45, 0.9), tile=0.02)

# Canasta Palma: 32 cm, tejida en espiral, con asas laterales.
basket = vessel(
    foot=[(0.0, 0.02), (1.1, 0.0), (1.22, 0.04)],
    ctrl=[(1.26, 0.1), (1.4, 0.8), (1.52, 1.7), (1.56, 2.6), (1.54, 3.2)],
    wall=0.1, floor_y=0.1, n_out=48, n_in=40, w_in=0.7)
BASKET_HANDLE = catmull([(r_at(basket, 2.75) - 0.06, 2.75), (1.78, 2.84), (1.98, 2.7), (1.98, 2.4), (1.78, 2.26), (r_at(basket, 2.33) - 0.06, 2.33)], 30)
PIECES["canasta-palma"] = dict(prof=basket, segs=96, handles=[dict(path=BASKET_HANDLE, w=0.3, t=0.1, power=2.6)],
                               copies=[lambda p, th=0.0: p, lambda p, th=0.0: Matrix.Rotation(math.pi, 4, "Z") @ p], one_lathe=True)
# Charola Carrizo: 38 cm de diámetro, fondo plano y orilla reforzada.
tray = vessel(
    foot=[(0.0, 0.0), (1.6, 0.0), (1.66, 0.02)],
    ctrl=[(1.68, 0.05), (1.76, 0.18), (1.84, 0.3), (1.9, 0.36)],
    wall=0.09, floor_y=0.07, n_out=16, n_in=14, w_in=1.6)
PIECES["charola-carrizo"] = dict(prof=tray, segs=144)


# --- texturas de fibras
def weave_tile(kind, n=256):
    """Mapa de normales que se repite: tafetán (algodón) o sarga gruesa (lana). 16 hilos por lado."""
    t = (np.arange(n) + 0.5) / n * 16
    X, Y = np.meshgrid(t, t)
    ix, iy = np.floor(X).astype(int), np.floor(Y).astype(int)
    fx, fy = X - ix, Y - iy
    warp = np.sin(np.pi * fx) ** 0.7  # hilo vertical (sección redonda)
    weft = np.sin(np.pi * fy) ** 0.7
    if kind == "sarga":
        over = ((ix - iy) % 4) < 2
    else:
        over = ((ix + iy) % 2) == 0
    # el hilo que pasa por arriba sube en medio de su tramo
    h = np.where(over, warp * (0.6 + 0.4 * np.sin(np.pi * fy)), weft * (0.6 + 0.4 * np.sin(np.pi * fx)))
    r = np.random.default_rng(5)
    h = h + 0.15 * (r.random((n, n)) - 0.5)
    gy, gx = np.gradient(h)
    k = 6.0 if kind == "sarga" else 4.0
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    l = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    return np.stack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5], -1)


class Flat:
    def __init__(self, w, l):
        U, V = np.meshgrid((np.arange(S) + 0.5) / S, (np.arange(S) + 0.5) / S)
        self.U, self.V = U, V
        self.t = np.clip((V - H0) / (1 - H0), 0, 1)  # a lo largo de la tela
        self.x, self.y = U * w, self.t * l             # en metros
        self.strip = V < H0
        self.w, self.l = w, l


def threads(F, pitch=0.0015, seed=0):
    """Variación hilo por hilo (urdimbre y trama) y nudos del hilado: a 1024 px solo se ve como vetas finas."""
    a_ = fbm(F.U * 300, F.t * 4, 300, 2, seed)
    b_ = fbm(F.U * 6, F.t * 400, None, 2, seed + 1)
    return 0.6 * (a_ - 0.5) + 0.4 * (b_ - 0.5)


def tex_mantel(F):
    CRUDO, TERRA, TERRA_D = hexrgb("#e9dcc4"), hexrgb("#a9502e"), hexrgb("#7d3a1f")
    xs = F.x
    # franjas anchas a lo largo, alternadas a mano: anchos de 30, 14 y 8 cm como en la ilustración
    pattern = [(0.0, 0.0), (0.09, 0.24, TERRA), (0.42, 0.53, TERRA_D), (0.66, 0.70, TERRA), (0.80, 1.04, TERRA),
               (1.17, 1.28, TERRA_D), (1.36, 1.40, TERRA)]
    col = CRUDO + 0 * F.U[..., None]
    for p in pattern[1:]:
        m = np.clip((xs - p[0]) / 0.002, 0, 1) * np.clip((p[1] - xs) / 0.002, 0, 1)
        col = mix(col, p[2], m)
    th = threads(F, seed=3)
    col = col * (1 + 0.12 * th[..., None])
    hem = np.clip(1 - np.minimum(F.t * F.l, (1 - F.t) * F.l) / 0.02, 0, 1)  # dobladillo un poco más oscuro
    col = col * (1 - 0.08 * hem[..., None])
    rough = 0.88 + 0.05 * th
    return col, rough


def tex_camino(F):
    ARENA, OLIVO, OLIVO_D = hexrgb("#e8dfc8"), hexrgb("#6b7a3c"), hexrgb("#46522a")
    col = ARENA + 0 * F.U[..., None]
    for c, w, k in ((0.06, 0.03, OLIVO), (0.12, 0.008, OLIVO_D), (0.175, 0.05, OLIVO), (0.23, 0.008, OLIVO_D), (0.29, 0.03, OLIVO)):
        m = np.clip((w / 2 - np.abs(F.x - c)) / 0.0015, 0, 1)
        col = mix(col, k, m)
    th = threads(F, seed=5)
    col = col * (1 + 0.12 * th[..., None])
    col = np.where(F.strip[..., None], ARENA * (0.95 + 0.1 * fbm(F.U * 80, F.V * 40, 80, 2, 7))[..., None], col)
    return col, 0.9 + 0.04 * th


def tex_rebozo(F):
    ANIL, ANIL_D, ORO, OXIDO, CRUDO = hexrgb("#33456a"), hexrgb("#1f2c48"), hexrgb("#d9b26e"), hexrgb("#a8472a"), hexrgb("#e6d8bd")
    # trama en dos tonos: añil con jaspe (hilo amarrado antes de teñir: manchas alargadas claras)
    jaspe = np.clip((fbm(F.U * 40, F.t * 3, 40, 3, 11) - 0.62) * 6, 0, 1) * (np.sin(F.y * 2 * math.pi / 0.05) > 0.3)
    col = mix(ANIL, ANIL_D, np.clip(fbm(F.U * 8, F.t * 30, 8, 3, 13), 0, 1) * 0.6)
    col = mix(col, hexrgb("#8a9bbd"), jaspe * 0.6)
    # bandas de oro y óxido cerca de cada punta
    d = np.minimum(F.t, 1 - F.t) * F.l
    for c, w, k in ((0.06, 0.02, ORO), (0.09, 0.006, OXIDO), (0.11, 0.012, ORO), (0.135, 0.006, OXIDO)):
        col = mix(col, k, np.clip((w / 2 - np.abs(d - c)) / 0.0015, 0, 1))
    # orilla (cenefa) a lo largo
    e = np.minimum(F.x, F.w - F.x)
    col = mix(col, ORO, np.clip((0.008 - np.abs(e - 0.012)) / 0.0015, 0, 1) * 0.9)
    th = threads(F, seed=15)
    col = col * (1 + 0.1 * th[..., None])
    # rapacejo: hilos de los mismos colores
    stripe = (np.floor(F.U * 60) % 5)
    fr = np.where(stripe[..., None] == 0, ORO, np.where(stripe[..., None] == 1, CRUDO, ANIL))
    col = np.where(F.strip[..., None], fr * (0.9 + 0.15 * fbm(F.U * 200, F.V * 40, 200, 2, 17))[..., None], col)
    return col, 0.82 + 0.05 * th


def tex_tapete(F):
    CLARO, NOGAL, GRANA, ANIL = hexrgb("#d8c3a0"), hexrgb("#4a2b1e"), hexrgb("#9e3a24"), hexrgb("#3a4a66")
    # campo de rombos (3 × 4) dentro de una cenefa
    bx, by = 0.11, 0.11
    inner = (F.x > bx) & (F.x < F.w - bx) & (F.y > by) & (F.y < F.l - by)
    cx = (F.x - bx) / (F.w - 2 * bx) * 4
    cy = (F.y - by) / (F.l - 2 * by) * 5
    fx, fy = cx - np.floor(cx) - 0.5, cy - np.floor(cy) - 0.5
    dist = np.abs(fx) + np.abs(fy)
    # escalonado de telar: el rombo se dibuja por pasos de hilo
    step = 0.03
    dist = np.floor(dist / step) * step
    par = ((np.floor(cx) + np.floor(cy)) % 2).astype(bool)
    col = NOGAL + 0 * F.U[..., None]
    col = np.where(((dist < 0.46) & inner)[..., None], np.where(par[..., None], GRANA, ANIL), col)
    col = np.where(((dist < 0.22) & inner)[..., None], CLARO, col)
    col = np.where(((dist < 0.1) & inner)[..., None], np.where(par[..., None], ANIL, GRANA), col)
    # cenefa: líneas claras y greca sencilla
    e = np.minimum(np.minimum(F.x, F.w - F.x), np.minimum(F.y, F.l - F.y))
    col = np.where(((e > 0.03) & (e < 0.045))[..., None], CLARO, col)
    col = np.where(((e > 0.075) & (e < 0.085))[..., None], GRANA, col)
    # lana: tinte natural disparejo (abrash) en franjas a lo largo
    abrash = fbm(F.U * 3, F.t * 10, 3, 3, 21)
    col = col * (0.86 + 0.24 * abrash[..., None])
    th = threads(F, seed=23)
    col = col * (1 + 0.14 * th[..., None])
    col = np.where(F.strip[..., None], CLARO * (0.9 + 0.15 * fbm(F.U * 200, F.V * 40, 200, 2, 25))[..., None], col)
    return col, 0.95 + 0.03 * th


def tex_funda(F):
    CREMA, ANIL, CURCUMA = hexrgb("#efe5cf"), hexrgb("#3b5277"), hexrgb("#d6a23c")
    # cada cara usa media textura: q va de 0 a 1 dentro de su cara
    q = (F.t * 2) % 1
    col = CREMA + 0 * F.U[..., None]
    # bandas teñidas (orillas suaves: el tinte se corre en la tela)
    for c, w, k in ((0.22, 0.06, CURCUMA), (0.4, 0.025, ANIL), (0.58, 0.1, ANIL), (0.78, 0.03, CURCUMA)):
        soft = 0.012 + 0.01 * fbm(F.U * 20, q * 3, 20, 2, 31)
        m = np.clip((w / 2 - np.abs(q - c - 0.01 * (fbm(F.U * 6, q, 6, 2, 33) - 0.5))) / soft, 0, 1)
        col = mix(col, k, m * 0.92)
    dye = fbm(F.U * 5, q * 5, 5, 3, 35)
    col = col * (0.92 + 0.14 * dye[..., None])
    th = threads(F, seed=37)
    col = col * (1 + 0.1 * th[..., None])
    strip = np.where((F.U > 0.9)[..., None], hexrgb("#8a6440"), CREMA * 0.92)  # botón de madera / cordón crudo
    col = np.where(F.strip[..., None], strip, col)
    return col, 0.88 + 0.05 * th


def tex_canasta(F):
    PALMA, PALMA_L, ROJO, CAFE = hexrgb("#c99c62"), hexrgb("#e2c08a"), hexrgb("#9b4a2a"), hexrgb("#5e2e19")
    # espiral: una fila de rollo cada 9 mm; puntadas inclinadas que se alternan entre filas
    row = 0.09
    s = F.wy / row
    ri = np.floor(s)
    fr = s - ri
    coil = np.sin(np.pi * fr) ** 0.6
    per = np.maximum(F.wx, 0) / 0.07 + 0.5 * (ri % 2) + fr * 0.6
    st = np.abs((per % 1) - 0.5) * 2
    stitch = np.clip((0.35 - np.abs(st - 0.5)) / 0.08, 0, 1) * coil
    col = mix(PALMA, PALMA_L, 0.5 + 0.5 * (fbm(F.U * 30, F.wy * 6, 30, 2, 41) - 0.5) * 2)
    col = col * (0.82 + 0.25 * coil[..., None])
    # filas teñidas en la pared exterior (como la ilustración: bandas alternas rojo y café)
    band = np.zeros_like(F.U)
    for y0, y1, k in ((0.6, 0.95, ROJO), (1.25, 1.45, CAFE), (1.75, 2.1, ROJO), (2.4, 2.6, CAFE)):
        band = np.maximum(band, ((F.y > y0) & (F.y < y1)).astype(float))
        col = mix(col, k * (0.85 + 0.25 * coil[..., None]), ((F.y > y0) & (F.y < y1) & (F.zone == OUT)).astype(float) * 0.85)
    col = mix(col, CAFE * 0.9, F.z(LIP) * 0.9)
    col = col * (1 - 0.12 * stitch[..., None]) + 0.08 * stitch[..., None]
    deep = np.clip((F.V - 0.85) / 0.15, 0, 1) * F.z(IN, FLOOR)
    col = col * (1 - 0.35 * deep[..., None])
    col = np.where(F.handle[..., None], mix(PALMA, CAFE, 0.6) * (0.9 + 0.2 * fbm(F.U * 120, F.V * 20, 120, 2, 43))[..., None], col)
    h = 0.012 * coil + 0.004 * stitch + 0.0008 * fbm(F.U * 40, F.wy * 12, 40, 2, 45)
    h = np.where(F.handle, 0.006 * np.sin(F.U * 2 * math.pi * 40) ** 2, h)
    return col, 0.72 - 0.08 * coil, h


def tex_charola(F):
    CARRIZO, CARRIZO_L, ANIL, OXIDO = hexrgb("#c7a66e"), hexrgb("#e3c992"), hexrgb("#3d4f6b"), hexrgb("#a8472a")
    r, th = F.r, F.th
    # estacas radiales (36) y tiras que dan la vuelta por arriba y por abajo de cada estaca
    n_sp = 36
    sp = (th / (2 * math.pi) * n_sp) % 1
    ring = F.wy / 0.06
    ri, rf = np.floor(ring), ring - np.floor(ring)
    over = ((np.floor(th / (2 * math.pi) * n_sp) + ri) % 2) == 0
    weaver = np.sin(np.pi * rf) ** 0.5
    spoke = np.clip((0.18 - np.abs(sp - 0.5)) / 0.05, 0, 1)
    top_w = np.where(over, weaver, 0.4 * weaver + spoke * 0.9)
    col = mix(CARRIZO, CARRIZO_L, np.clip(0.5 + (fbm(F.U * 60, F.wy * 8, 60, 2, 51) - 0.5) * 1.6, 0, 1))
    col = col * (0.78 + 0.3 * top_w[..., None])
    # anillos teñidos (radios de la ilustración) y centro añil
    top = F.z(IN, FLOOR, LIP)
    for rc, w, k in ((0.57, 0.12, ANIL), (0.9, 0.12, OXIDO), (1.24, 0.12, ANIL), (1.52, 0.1, OXIDO)):
        m = np.clip((w / 2 - np.abs(r - rc)) / 0.01, 0, 1) * top * over
        col = mix(col, k * (0.85 + 0.25 * weaver[..., None]), m * 0.88)
    col = mix(col, ANIL * (0.85 + 0.2 * weaver[..., None]), np.clip((0.26 - r) / 0.01, 0, 1) * top)
    col = mix(col, OXIDO * 0.8, F.z(LIP) * 0.6)
    h = 0.01 * top_w + 0.0008 * fbm(F.U * 60, F.wy * 10, 60, 2, 53)
    return col, 0.7 - 0.1 * top_w, h


TEX.update({"canasta-palma": tex_canasta, "charola-carrizo": tex_charola})
FLAT_TEX = {"mantel-surco": tex_mantel, "camino-trama": tex_camino, "rebozo-alba": tex_rebozo, "tapete-rombos": tex_tapete, "funda-aurora": tex_funda}
WEAVE_KIND = {"tapete-rombos": "sarga"}


# ---------------------------------------------------------------- render de revisión
def mat(slug, repeat=None):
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
    if repeat:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (repeat[0], repeat[1], 1)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], nm_t.inputs["Vector"])
        bsdf.inputs["Sheen Weight"].default_value = 0.6
        bsdf.inputs["Sheen Roughness"].default_value = 0.5
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(nm_t.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def wood():
    m = bpy.data.materials.new("wood")
    m.use_nodes = True
    b_ = next(nd for nd in m.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
    b_.inputs["Base Color"].default_value = (0.16, 0.08, 0.04, 1)
    b_.inputs["Roughness"].default_value = 0.5
    return m


def render(obs, slug, still=False):
    keep = set(obs) | {bpy.data.objects[n] for n in ("floor", "key", "fill", "rim", "cam")}
    for o in list(scene.collection.objects):
        o.hide_render = o not in keep
    ob = obs[0]
    ob.data.materials.clear()
    ob.data.materials.append(mat(slug, REPEAT.get(slug)))
    for pr in obs[1:]:
        pr.data.materials.clear()
        pr.data.materials.append(wood())
    bb = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo = Vector((min(p.x for p in bb), min(p.y for p in bb), min(p.z for p in bb)))
    hi = Vector((max(p.x for p in bb), max(p.y for p in bb), max(p.z for p in bb)))
    c = (lo + hi) / 2
    rad = (hi - lo).length / 2
    dist = rad / math.sin(math.radians(15)) * (1.0 if still else 1.05)
    # la foto usa la vista inicial del visor (ORBIT.home: theta −0.5, phi 1.12 → 26° de elevación)
    el, az = (math.radians(26), -0.5) if still else (math.radians(22), math.radians(-28))
    pos = c + Vector((dist * math.cos(el) * math.sin(az), -dist * math.cos(el) * math.cos(az), dist * math.sin(el)))
    cam = bpy.data.objects["cam"]
    cam.location = pos
    cam.rotation_euler = (c - pos).to_track_quat("-Z", "Y").to_euler()
    scene.camera.data.clip_end = 400
    # luces a la escala de la pieza (las telas miden metros; la cerámica, centímetros)
    for name, d in (("key", (-4, -5, 6)), ("fill", (6, -3, 3)), ("rim", (2, 6, 5))):
        L = bpy.data.objects[name]
        k = max(1.0, rad / 1.6)
        L.location = c + Vector(d) * k
        L.data.size = {"key": 4, "fill": 6, "rim": 3}[name] * k
        L.data.energy = {"key": 900, "fill": 250, "rim": 500}[name] * k * k
        L.rotation_euler = (c - L.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(a.out, slug + ("-foto.png" if still else "-preview.png"))
    bpy.ops.render.render(write_still=True)


def setup_render():
    floor = bpy.data.meshes.new("floor")
    bmf = bmesh.new()
    bmesh.ops.create_grid(bmf, x_segments=1, y_segments=1, size=120)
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
    obs = build(slug)
    objs[slug] = obs
    if slug in FLAT_TEX:
        w, l = PIECES[slug]["size"]
        col, rough = FLAT_TEX[slug](Flat(w, l))
        save(slug + "-n", weave_tile(WEAVE_KIND.get(slug, "tafetan")))
        tile = PIECES[slug]["tile"]
        REPEAT[slug] = (round(w / tile, 2), round(l / (1 - H0) / tile, 2))
        print(f"tierra-alta: {slug}: repetir la trama {REPEAT[slug]}")
    else:
        F = Field(PIECES[slug]["prof"])
        col, rough, h = TEX[slug](F)
        save(slug + "-n", normal_from(F, h))
    save(slug, col)
    save(slug + "-r", np.clip(rough, 0.03, 1))
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, slug + ".glb"), export_format="GLB", use_selection=True,
                              export_materials="NONE", export_yup=True, export_apply=True)
    print(f"tierra-alta: {slug}: {sum(len(o.data.polygons) for o in obs)} caras, {sum(len(o.data.vertices) for o in obs)} vértices")
    for o in obs:
        o.hide_render = True

if not a.no_render:
    setup_render()
    for slug, obs in objs.items():
        render(obs, slug)
if a.stills:
    # foto de catálogo: fondo transparente, el piso solo atrapa la sombra; la página pone el color de fondo
    if a.no_render:
        setup_render()
    bpy.data.objects["floor"].is_shadow_catcher = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 900
    scene.cycles.samples = max(a.samples, 96)
    scene.cycles.use_denoising = True
    for slug, obs in objs.items():
        render(obs, slug, still=True)
print("tierra-alta: listo en", a.out)
