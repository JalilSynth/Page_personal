"""
Taza, platón ovalado, cuernito y migajas de «Un cafecito riquito riquito» (cafetería ficticia, sitio de muestra),
modelados por código para la portada 3D. Las medidas, el platón y la fórmula del cuernito son las de
src/lib/cafecito-cup.ts (si cambias una, cambia la otra).

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \\
        -P tools/blender/cafecito.py -- --out referencias/cafecito/v1 [--size 512] [--no-render]

Salida en --out:
- model.glb: 4 mallas con UV y sin materiales (cup, plate, croissant, crumbs). El platón ya va en su lugar (estirado
  y movido); el cuernito va en su origen (la escena lo coloca); las migajas usan la textura del cuernito.
- cup.png: cerámica esmaltada (terracota afuera, crema por dentro y en el labio, escurrido crema irregular, pie de
  barro sin esmaltar, motas de hierro, anillos del torno).
- plate.png: esmalte avena con motas, charcos más tostados al pie del ala, hilo caramelo en la orilla, pie de barro.
- croissant.png + croissant-n.png: corteza horneada (crestas tostadas, surcos dorados claros donde la masa se
  estiró, capas de hojaldre en los costados, base pálida) y su mapa de normales (convención glTF/OpenGL, +Y = +V).
- preview-p0.png, preview.png, preview-cro.png: renders de revisión con Cycles (no los usa el sitio).

Texturas: se calculan con numpy en el espacio UV (sabemos exactamente qué punto de la pieza es cada píxel), así que
no hace falta hornear con Cycles y salen idénticas en cada corrida (semilla fija). Unidades: 1 = 10 cm. En Blender Z
arriba y el frente hacia −Y; el exportador lo pasa a Y arriba con el frente hacia +Z (como three.js).
"""
import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="referencias/cafecito/v1")
ap.add_argument("--size", type=int, default=512)
ap.add_argument("--no-render", action="store_true")
a = ap.parse_args(argv)
a.out = os.path.abspath(a.out)
os.makedirs(a.out, exist_ok=True)
S = a.size
rng = np.random.default_rng(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def b(p):
    """three.js (x, y arriba, z al frente) → Blender (x, −z, y)."""
    return Vector((p[0], -p[2], p[1]))


# ---------------------------------------------------------------- medidas (= src/lib/cafecito-cup.ts)
CUP = dict(base=0.045, z0=0.07, z1=0.64, rFoot=0.27, rRim=0.62, wall=0.032, floor=0.11)
CRO = dict(R=0.36, rMax=0.2, rTip=0.018, lobes=7, spread=1.95, belly=1.0, flat=0.32, skew=0.55)
PLATE = dict(cx=-0.62, cz=0.3, sx=1.42, well=1.1, rim=1.45, floor=0.045, lip=0.2)
POSE = dict(x=-1.5, z=0.5, yaw=2.75, scale=1.5)


def outer_r(y):
    u = min(1.0, max(0.0, (y - CUP["z0"]) / (CUP["z1"] - CUP["z0"])))
    return CUP["rFoot"] + (CUP["rRim"] - CUP["rFoot"]) * (1 - (1 - u) ** 2.2)


def cro_radius(t, th):
    k = min(1.0, max(0.0, t))
    base = max(CRO["rTip"], CRO["rMax"] * math.sin(math.pi * k) ** 1.15)
    s = (k * CRO["lobes"] + CRO["skew"] * math.sin(th) * (2 * k - 1)) % 1.0
    return base * (0.74 + 0.26 * math.sin(math.pi * s) ** 0.6)


def cro_point(t, th):
    phi = (t - 0.5) * 2 * CRO["spread"]
    nx, nz = math.sin(phi), math.cos(phi)
    r = cro_radius(t, th)
    s = math.sin(th)
    up = r * CRO["belly"] * s if s >= 0 else r * CRO["flat"] * s
    out = r * math.cos(th)
    return (nx * (CRO["R"] + out), r * CRO["flat"] + up, nz * (CRO["R"] + out))


# ---------------------------------------------------------------- mallas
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


def arc_v(prof):
    """Parámetro v = longitud de arco acumulada del perfil, de 0 a 1."""
    d = [0.0]
    for i in range(1, len(prof)):
        d.append(d[-1] + math.dist(prof[i - 1], prof[i]))
    return [x / d[-1] for x in d], d[-1]


def lathe(name, prof, segs=96, extra=None, sx=1.0, at=(0.0, 0.0)):
    """Torno: prof = [(radio, altura)] del eje al eje. UV: u = vuelta, v = longitud de arco del perfil.
    sx estira en x (ovalado) y at = (x, z) lo mueve, en coordenadas de three.js."""
    vs, _ = arc_v(prof)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rings = []
    for (r, y) in prof:
        if r < 1e-6:
            rings.append([bm.verts.new(b((at[0], y, at[1])))] * segs)
        else:
            rings.append([bm.verts.new(b((at[0] + sx * r * math.cos(2 * math.pi * i / segs), y, at[1] + r * math.sin(2 * math.pi * i / segs)))) for i in range(segs)])
    for j in range(len(prof) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            quad = [(rings[j][i], i, j), (rings[j][i2], i + 1, j), (rings[j + 1][i2], i + 1, j + 1), (rings[j + 1][i], i, j + 1)]
            seen, face = set(), []
            for v, ii, jj in quad:
                if v in seen:
                    continue
                seen.add(v)
                face.append((v, ii, jj))
            if len(face) < 3:
                continue
            f = bm.faces.new([v for v, _, _ in face])
            for loop, (_, ii, jj) in zip(f.loops, face):
                loop[uv].uv = (ii / segs, vs[jj])
    if extra:
        extra(bm, uv)
    return finish(name, bm)


def catmull(pts, n):
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for k in range(n + 1):
        s = k / n * (len(pts) - 1)
        i = min(len(pts) - 2, int(s))
        f = s - i
        p0, p1, p2, p3 = (np.array(P[i + q]) for q in range(4))
        out.append(0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3))
    return out


# Taza: pie, pared exterior, labio redondeado, pared interior y fondo.
cup_prof = [(0.0, 0.05), (0.2, 0.05), (0.232, 0.045), (0.25, 0.047), (0.262, 0.056), (0.268, 0.07)]
for k in range(1, 19):
    y = CUP["z0"] + (CUP["z1"] - CUP["z0"]) * k / 18
    cup_prof.append((outer_r(y), y))
cup_prof += [(0.6195, 0.648), (0.614, 0.655), (0.605, 0.659), (0.596, 0.657), (0.59, 0.651)]
for k in range(0, 15):
    y = CUP["z1"] - (CUP["z1"] - 0.135) * k / 14
    cup_prof.append((outer_r(y) - CUP["wall"], y))
cup_prof += [(outer_r(0.12) - CUP["wall"] - 0.012, 0.116), (outer_r(0.12) - CUP["wall"] - 0.04, CUP["floor"]), (0.0, CUP["floor"])]
CUP_V, _ = arc_v(cup_prof)
CUP_V_FOOT = CUP_V[5]          # fin del pie (sin esmalte)
CUP_V_RIM = CUP_V[5 + 18 + 3]  # punta del labio

HANDLE = [(0.585, 0.52), (0.70, 0.555), (0.80, 0.505), (0.835, 0.40), (0.785, 0.29), (0.665, 0.222), (0.41, 0.2)]


def handle(bm, uv):
    """Asa: barrido de una elipse por una curva; sus UV caen en la franja terracota de la textura de la taza."""
    path = catmull(HANDLE, 32)
    m = 12
    rows = []
    for k, p in enumerate(path):
        q = path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]
        tx, ty = q / np.linalg.norm(q)
        nx, ny = -ty, tx  # normal dentro del plano del asa
        ring = []
        for j in range(m):
            a_ = 2 * math.pi * j / m
            w, t_ = 0.036 * math.cos(a_), 0.026 * math.sin(a_)
            ring.append(bm.verts.new(b((p[0] + nx * t_, p[1] + ny * t_, w))))
        rows.append(ring)
    v0 = CUP_V_FOOT + 0.35 * (CUP_V_RIM - CUP_V_FOOT)
    for k in range(len(rows) - 1):
        for j in range(m):
            j2 = (j + 1) % m
            f = bm.faces.new((rows[k][j], rows[k][j2], rows[k + 1][j2], rows[k + 1][j]))
            for loop, (kk, jj) in zip(f.loops, ((k, j), (k, j + 1), (k + 1, j + 1), (k + 1, j))):
                loop[uv].uv = (0.04 + 0.22 * kk / (len(rows) - 1), v0 + 0.1 * jj / m)


cup = lathe("cup", cup_prof, 84, handle)

# Platón: pie anular, panza que sube, ala con grosor y orilla redondeada levantada, fondo poco hondo.
plate_prof = [(0.0, 0.012), (0.82, 0.012), (0.86, 0.0), (0.94, 0.0), (0.97, 0.012), (1.1, 0.028), (1.25, 0.062), (1.38, 0.108),
              (1.44, 0.15), (1.462, 0.177), (1.458, 0.193), (1.443, 0.202), (1.42, 0.2), (1.33, 0.176), (1.24, 0.15), (1.17, 0.112),
              (1.13, 0.072), (1.1, 0.053), (1.05, 0.045), (0.6, 0.045), (0.0, 0.045)]
PL_V, _ = arc_v(plate_prof)
PL_V_FOOT = PL_V[4]
PL_V_RIM = PL_V[10]
PL_V_WELL = PL_V[17]
plate = lathe("plate", plate_prof, 128, sx=PLATE["sx"], at=(PLATE["cx"], PLATE["cz"]))

# Cuernito: rejilla t × θ con una punta (polo) en cada extremo.
NT, NTH = 96, 32


def croissant():
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = [[bm.verts.new(b(cro_point(i / NT, 2 * math.pi * j / NTH))) for j in range(NTH)] for i in range(NT + 1)]
    tips = []
    for t, sgn in ((0.0, -1), (1.0, 1)):
        c = np.mean([np.array(cro_point(t, 2 * math.pi * j / NTH)) for j in range(NTH)], axis=0)
        phi = (t - 0.5) * 2 * CRO["spread"]
        tang = np.array([math.cos(phi), 0.0, -math.sin(phi)]) * sgn
        tips.append(bm.verts.new(b(c + tang * 0.012)))
    for i in range(NT):
        for j in range(NTH):
            j2 = (j + 1) % NTH
            f = bm.faces.new((grid[i][j], grid[i][j2], grid[i + 1][j2], grid[i + 1][j]))
            for loop, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                loop[uv].uv = (ii / NT, jj / NTH)
    for tip, i in ((tips[0], 0), (tips[1], NT)):
        for j in range(NTH):
            j2 = (j + 1) % NTH
            f = bm.faces.new((grid[i][j], grid[i][j2], tip))
            for loop, (uu, vv) in zip(f.loops, ((i / NT, j / NTH), (i / NT, (j + 1) / NTH), (i / NT, (j + 0.5) / NTH))):
                loop[uv].uv = (uu, vv)
    return finish("croissant", bm)


cro = croissant()


def crumbs():
    """Unas migajas de hojaldre en el platón: icosferas chuecas; sus UV caen en la corteza tostada del cuernito."""
    r = np.random.default_rng(12)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    spots = [(-0.72, 0.98), (-0.58, 1.06), (-1.6, 1.0), (-0.86, 1.12), (-2.0, 0.55), (-0.5, 0.86), (-1.95, 0.25)]
    for k, (x, z) in enumerate(spots):
        size = 0.012 + 0.014 * r.random()
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
        vs = res["verts"]
        sc = (size * (1 + 0.6 * r.random()), size * (0.5 + 0.3 * r.random()), size * (1 + 0.4 * r.random()))
        rot = r.random() * math.pi
        for v in vs:
            j = 1 + 0.35 * (r.random() - 0.5)
            px, py, pz = v.co.x * sc[0] * j, v.co.z * sc[1] * j, v.co.y * sc[2] * j  # (x, arriba, z) en three.js
            c, s_ = math.cos(rot), math.sin(rot)
            v.co = b((x + px * c + pz * s_, PLATE["floor"] + sc[1] * 0.6 + py, z - px * s_ + pz * c))
        for f in {f for v in vs for f in v.link_faces}:
            for loop in f.loops:
                loop[uv].uv = (0.5 + 0.03 * (k - 3), 0.25)
    return finish("crumbs", bm)


crumb = crumbs()


# ---------------------------------------------------------------- texturas (numpy, espacio UV)
def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def vnoise(x, y, px=None, seed=0):
    """Ruido de valor suavizado; periódico en x si px (para que no se note la costura de la vuelta)."""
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


def speckles(wx, wy, cell=0.022, dens=0.55, rmin=0.0018, rmax=0.0048, seed=3):
    """Motas de hierro con tamaño en el mundo (wx, wy en unidades): una por celda, al azar."""
    r = np.random.default_rng(seed)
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
            on = (h3 < dens) * np.clip((rad - d) / (rad * 0.5), 0, 1)
            out = np.maximum(out, on)
    return out


def save(name, rgb, alpha=None):
    h, w, _ = rgb.shape
    img = bpy.data.images.new(name, w, h, alpha=False)
    px = np.ones((h, w, 4), dtype=np.float32)
    px[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = os.path.join(a.out, name + ".png")
    img.file_format = "PNG"
    img.save()
    return img


def ceramic(prof, vs, length, zones, seed):
    """Textura de cerámica para una pieza de torno. zones(u, v, n) → (color, máscara crema) por píxel."""
    U, V = np.meshgrid((np.arange(S) + 0.5) / S, (np.arange(S) + 0.5) / S)
    rad = np.interp(V, vs, [p[0] for p in prof])
    wx, wy = U * 2 * math.pi * np.maximum(rad, 0.02), V * length
    n_lo = fbm(U * 6, V * 10, 6, 4, seed)
    col, cream = zones(U, V, n_lo)
    # variación del esmalte (charcos y quiebres), anillos del torno, motas de hierro
    col = col * (0.93 + 0.12 * n_lo[..., None])
    col = col * (1 + 0.012 * np.sin(V[..., None] * length * 2 * math.pi * 34 + 3 * n_lo[..., None]))
    sp = speckles(wx, wy, seed=seed + 11)
    iron = hexrgb("#3b2416")
    k = (sp * (0.85 * cream + 0.45 * (1 - cream)))[..., None]
    col = col * (1 - k) + iron * k
    return col


TERRA, TERRA_D = hexrgb("#a63d22"), hexrgb("#7f2c17")
CREAM, CREAM_W = hexrgb("#f4e9d6"), hexrgb("#ead7ba")
CLAY = hexrgb("#b9825c")


def wavy(U, amp, freq, seed):
    return amp * (fbm(U * freq, np.zeros_like(U) + seed * 3.1, freq, 3, seed) - 0.5) * 2


def drips(U, seed, n=7):
    """Largo extra del escurrido crema en unos cuantos puntos de la vuelta (gotas redondeadas)."""
    r = np.random.default_rng(seed)
    out = np.zeros_like(U)
    for c, ln, w in zip(r.random(n), 0.008 + r.random(n) * 0.022, 0.004 + r.random(n) * 0.006):
        d = np.minimum(np.abs(U - c), 1 - np.abs(U - c))
        out = np.maximum(out, ln * np.clip(1 - (d / w) ** 2, 0, 1) ** 0.35)
    return out


def cup_zones(U, V, n):
    glaze_start = CUP_V_FOOT + 0.012 + wavy(U, 0.008, 9, 1)
    cream_edge = CUP_V_RIM - 0.05 + wavy(U, 0.01, 7, 2) - drips(U, 5)
    t = ((V - CUP_V_FOOT) / (CUP_V_RIM - CUP_V_FOOT))[..., None]
    terra = TERRA * (1 - 0.18 * (1 - t)) + TERRA_D * 0.18 * (1 - t)  # el esmalte se junta más oscuro abajo
    clay = CLAY * (0.9 + 0.2 * fbm(U * 60, V * 60, 60, 2, 9))[..., None]
    cream = CREAM * (1 - 0.3 * n[..., None]) + CREAM_W * 0.3 * n[..., None]
    m_terra = np.clip((V - glaze_start) / 0.004, 0, 1)
    m_cream = np.clip((V - cream_edge) / 0.003, 0, 1)
    col = clay * (1 - m_terra[..., None]) + terra * m_terra[..., None]
    col = col * (1 - m_cream[..., None]) + cream * m_cream[..., None]
    # orilla del esmalte crema: un hilo más tostado donde se encima con la terracota
    edge = np.exp(-((V - cream_edge) / 0.004) ** 2)[..., None] * (m_terra[..., None])
    col = col * (1 - 0.35 * edge) + hexrgb("#b9764a") * 0.35 * edge
    # el fondo de la taza, un poco más oscuro (sombra horneada suave)
    deep = np.clip((V - 0.93) / 0.07, 0, 1)[..., None]
    col = col * (1 - 0.18 * deep)
    return col, m_cream


OAT, OAT_D = hexrgb("#efe4d0"), hexrgb("#d9c6a6")
CARAMEL = hexrgb("#c8772e")


def plate_zones(U, V, n):
    glaze_start = PL_V_FOOT + 0.012 + wavy(U, 0.006, 9, 3)
    oat = OAT * (1 - 0.35 * n[..., None]) + OAT_D * 0.35 * n[..., None]
    clay = CLAY * (0.9 + 0.2 * fbm(U * 60, V * 60, 60, 2, 10))[..., None]
    m_glaze = np.clip((V - glaze_start) / 0.004, 0, 1)
    m_glaze = np.where(V < PL_V_FOOT * 0.55, 0, m_glaze)  # el centro de abajo, sin esmaltar
    col = clay * (1 - m_glaze[..., None]) + oat * m_glaze[..., None]
    # el esmalte se junta más tostado donde el ala baja al fondo
    pool = np.exp(-((V - PL_V_WELL + 0.005) / 0.012) ** 2)[..., None] * (0.6 + 0.4 * n[..., None])
    col = col * (1 - 0.22 * pool) + hexrgb("#b98a5a") * 0.22 * pool
    # hilo caramelo sobre el ala, un poco adentro de la orilla y no del todo parejo
    line_v = PL_V_RIM + 0.022 + wavy(U, 0.0015, 12, 6)
    line = np.clip(1 - np.abs(V - line_v) / 0.0032, 0, 1)[..., None] * (0.8 + 0.2 * n[..., None])
    col = col * (1 - line) + CARAMEL * line
    # orilla: el esmalte se adelgaza y asoma un poco el barro
    edge = np.exp(-((V - PL_V_RIM) / 0.004) ** 2)[..., None]
    col = col * (1 - 0.25 * edge) + hexrgb("#c79a70") * 0.25 * edge
    return col, m_glaze


_, cup_len = arc_v(cup_prof)
_, pl_len = arc_v(plate_prof)
save("cup", ceramic(cup_prof, CUP_V, cup_len, cup_zones, 21))
save("plate", ceramic(plate_prof, PL_V, pl_len, plate_zones, 31))


def croissant_maps():
    U, V = np.meshgrid((np.arange(S) + 0.5) / S, (np.arange(S) + 0.5) / S)
    th = V * 2 * math.pi
    sin_t = np.sin(th)
    s = (U * CRO["lobes"] + CRO["skew"] * sin_t * (2 * U - 1)) % 1.0
    crest = np.sin(math.pi * s) ** 0.6           # 1 en la cresta del lóbulo, 0 en el surco
    top = np.clip(sin_t * 1.3 + 0.25, 0, 1)       # arriba se dora más (le pega más el calor)
    tips = np.clip(1 - np.minimum(U, 1 - U) / 0.12, 0, 1)
    warp = fbm(U * 16, V * 6, None, 3, 41)
    flake = fbm(U * 110, V * 26, None, 3, 43)    # escamitas de hojaldre
    blot = fbm(U * 7, V * 4, None, 4, 47)         # horneado disparejo
    blister = fbm(U * 40, V * 14, None, 2, 49)
    groove = (1 - crest) ** 1.6                   # en el surco y los costados del lóbulo se ven las capas
    lam = np.sin(2 * math.pi * (s * 8 + 1.4 * warp + 0.3 * flake))
    lam = np.sign(lam) * np.abs(lam) ** 0.45 * np.clip((fbm(U * 30, V * 9, None, 2, 53) - 0.35) * 3, 0, 1)  # capas a pedazos
    height = 0.5 * lam * groove + 0.35 * (flake - 0.5) * (0.4 + crest) + 0.25 * crest + 0.2 * (blister - 0.5) * crest
    # color de pan horneado: surco dorado claro (masa estirada) → cresta dorada profunda → caramelo oscuro arriba
    pale, gold, deep, dark = hexrgb("#e8b766"), hexrgb("#b9671f"), hexrgb("#7f3812"), hexrgb("#4a200b")
    bake = np.clip(0.22 + 0.6 * crest ** 0.8 * (0.45 + 0.55 * top) + 0.22 * tips + 0.35 * (blot - 0.5) + 0.12 * (flake - 0.5), 0, 1)[..., None]
    col = np.where(bake < 0.5, pale * (1 - bake * 2) + gold * bake * 2, gold * (2 - bake * 2) + deep * (bake * 2 - 1))
    hot = np.clip((crest ** 2.5) * top * (0.6 + 0.8 * (blot - 0.3)), 0, 1)[..., None] * 0.6
    col = col * (1 - hot) + dark * hot          # lo más alto de las crestas, casi tostado
    # capas: hojas claras de masa y sombras finas entre ellas, en surcos y costados
    sl = (groove * lam)[..., None]
    col = col + (pale - col) * np.clip(sl, 0, 1) * 0.25 - col * np.clip(-sl, 0, 1) * 0.2
    # base apoyada: más pálida y mate
    under = np.clip(-sin_t * 2.2, 0, 1)[..., None]
    col = col * (1 - 0.6 * under) + hexrgb("#e2b06a") * 0.6 * under
    save("croissant", col)
    gy, gx = np.gradient(height)
    k = 2.6
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    l = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    save("croissant-n", np.stack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5], -1))


croissant_maps()

# ---------------------------------------------------------------- exportar GLB (sin materiales)
bpy.ops.object.select_all(action="DESELECT")
for ob in (cup, plate, cro, crumb):
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, "model.glb"), export_format="GLB", use_selection=True,
                          export_materials="NONE", export_yup=True, export_apply=True)
print("cafecito: model.glb y texturas en", a.out)

if a.no_render:
    sys.exit(0)

# ---------------------------------------------------------------- render de revisión (pose final)
sys.path.insert(0, os.path.dirname(__file__))


def mat(name, tex=None, color=None, rough=0.3, normal=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = rough
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(a.out, tex + ".png"))
        nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    if color:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
    if normal:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(a.out, normal + ".png"))
        t.image.colorspace_settings.name = "Non-Color"
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


cup.data.materials.append(mat("cup", "cup", rough=0.22))
plate.data.materials.append(mat("plate", "plate", rough=0.22))
cro.data.materials.append(mat("croissant", "croissant", rough=0.55, normal="croissant-n"))
crumb.data.materials.append(cro.data.materials[0])
coffee = bpy.data.meshes.new("coffee")
bmc = bmesh.new()
bmesh.ops.create_circle(bmc, cap_ends=True, segments=64, radius=outer_r(0.6) - CUP["wall"])
bmc.to_mesh(coffee)
bmc.free()
co = bpy.data.objects.new("coffee", coffee)
co.location = (0, 0, 0.6)
co.data.materials.append(mat("coffee", color=(0.45, 0.22, 0.09), rough=0.2))
scene.collection.objects.link(co)
floor = bpy.data.meshes.new("floor")
bmf = bmesh.new()
bmesh.ops.create_grid(bmf, x_segments=1, y_segments=1, size=8)
bmf.to_mesh(floor)
bmf.free()
fl = bpy.data.objects.new("floor", floor)
fl.data.materials.append(mat("floor", color=(0.024, 0.009, 0.005), rough=0.8))
scene.collection.objects.link(fl)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.sensor_fit = "VERTICAL"
cam.data.angle = math.radians(30)
key = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA"))
key.data.energy = 600
key.data.size = 3
key.location = b((-3, 5, 4))
key.rotation_euler = (b((0, 0.3, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(key)
world = bpy.data.worlds.new("w")
world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Color"].default_value = (0.25, 0.2, 0.17, 1)
scene.world = world
scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.cycles.device = "CPU"
scene.render.resolution_x, scene.render.resolution_y = 640, 520
# Pose del cuernito (CROISSANT_POSE en src/lib/cafecito-cup.ts) y cámaras del inicio y del final.
from mathutils import Matrix
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
m3 = Matrix.Translation((POSE["x"], PLATE["floor"], POSE["z"])) @ Matrix.Rotation(POSE["yaw"], 4, "Y") @ Matrix.Scale(POSE["scale"], 4)
cro.matrix_world = C @ m3 @ C.inverted()


def shot(name, tgt, dist, el, az):
    pos = (tgt[0] + dist * math.cos(el) * math.sin(az), tgt[1] + dist * math.sin(el), tgt[2] + dist * math.cos(el) * math.cos(az))
    cam.location = b(pos)
    cam.rotation_euler = (b(tgt) - b(pos)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(a.out, name)
    bpy.ops.render.render(write_still=True)


# cameraAt(0) y cameraAt(1) con el aspecto del canvas (640 / 520): el encuadre ajustado de src/lib/cafecito-cup.ts
shot("preview-p0.png", (-0.6435, 0.351, 0.2662), 7.062, 0.55, -0.1)
shot("preview.png", (-0.606, 0.1638, 0.3587), 7.073, 0.85, 0.06)
shot("preview-cro.png", (-1.5, 0.15, 0.5), 2.6, 0.55, 0.15)
print("cafecito: preview-p0.png, preview.png y preview-cro.png")
