"""
Audífonos «Ultraviola» v1 (marca ficticia, sitio de muestra), modelados por código a partir de la foto de
referencia C (vista de frente): copas octagonales facetadas de plástico grafito con molduras de metal
cepillado, tornillos hexagonales y tres ranuras inclinadas; almohadillas gruesas de piel sintética con
costura; horquillas angulares de metal con huecos trapezoidales y perilla de pivote; diadema segmentada
con almohadilla y tira LED continua arriba. Reemplaza al provisional (tools/blender/ultraviola.py) con la
misma escala, orientación y origen: los capítulos y los puntos anclados de src/lib/ultraviola.ts siguen
sirviendo.

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \\
        -P tools/blender/ultraviola_c.py -- --out referencias/ultraviola/v1 [--samples 32] [--size 900]
        [--only front,ref] [--no-render]

Salida: model.glb (4 mallas con nombre de material: shell, cushion, metal, led; con UV, sin materiales) y
renders PNG con fondo transparente: poster (3/4), front, profile, back, top y ref (frente con el encuadre
de la foto, para compararla). Unidades: 1 = 10 cm. En Blender: Z arriba, frente hacia −Y; el exportador
lo pasa a Y arriba con el frente hacia +Z.

Medidas: se tomaron de la foto con 1 px (de 2048) = 0.00115 unidades, la tira LED arriba en z = 1.13 y el
centro en x = 0. La profundidad de las copas (eje X) no se ve bien en una foto de frente: va con
proporciones de audífonos reales (copa ≈ 0.45 × su altura, almohadilla ≈ 0.25 ×).
"""
import argparse
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="referencias/ultraviola/v1")
ap.add_argument("--samples", type=int, default=32)
ap.add_argument("--size", type=int, default=900)
ap.add_argument("--only", default="", help="vistas separadas por coma (poster,front,profile,back,top,ref)")
ap.add_argument("--no-render", action="store_true")
a = ap.parse_args(argv)
a.out = os.path.abspath(a.out)  # el render resuelve rutas relativas a su manera: siempre absoluta
os.makedirs(a.out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


# ---------------------------------------------------------------- utilidades de malla
def obj_from_bm(name, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def loft(name, rings, closed_path=False, cap=True):
    """Une anillos con el mismo número de puntos (cada anillo es un perfil cerrado)."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in ring] for ring in rings]
    m = len(rings[0])
    for i in range(len(vs) - 1 + (1 if closed_path else 0)):
        r0, r1 = vs[i], vs[(i + 1) % len(vs)]
        for j in range(m):
            bm.faces.new((r0[j], r0[(j + 1) % m], r1[(j + 1) % m], r1[j]))
    if cap and not closed_path:
        bm.faces.new(list(reversed(vs[0])))
        bm.faces.new(vs[-1])
    return obj_from_bm(name, bm)


def octo(hw, z0, z1, ct, cb):
    """Octágono en el plano (y, z): ancho 2·hw, de z0 a z1, esquinas cortadas ct (arriba) y cb (abajo)."""
    return [(hw - ct, z1), (-hw + ct, z1), (-hw, z1 - ct), (-hw, z0 + cb),
            (-hw + cb, z0), (hw - cb, z0), (hw, z0 + cb), (hw, z1 - ct)]


def scale2(pts, s, c=None):
    if c is None:
        c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    return [(c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s) for p in pts]


def fillet(pts, r, seg):
    """Redondea las esquinas de un polígono 2D cerrado (arcos de `seg` tramos, radio r)."""
    out = []
    n = len(pts)
    for k in range(n):
        p0, p1, p2 = Vector(pts[k - 1]), Vector(pts[k]), Vector(pts[(k + 1) % n])
        d0, d1 = (p0 - p1).normalized(), (p2 - p1).normalized()
        ang = math.acos(max(-1.0, min(1.0, d0.dot(d1))))
        t = min(r / math.tan(ang / 2), (p0 - p1).length * 0.45, (p2 - p1).length * 0.45)
        a0, a1 = p1 + d0 * t, p1 + d1 * t
        for i in range(seg + 1):  # Bézier cuadrática: suficiente para esquinas de ~135°
            u = i / seg
            q = a0 * (1 - u) ** 2 + p1 * 2 * u * (1 - u) + a1 * u * u
            out.append((q.x, q.y))
    return out


def ring_sweep(name, pts, x0, side, prof):
    """Barre un perfil [(desplazamiento radial, x)] alrededor de un contorno cerrado (y, z) en x0."""
    n = len(pts)
    area = sum(pts[k][0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * pts[k][1] for k in range(n))
    sg = 1 if area > 0 else -1
    rings = []
    for k in range(n):
        p = Vector(pts[k])
        e0 = (p - Vector(pts[k - 1])).normalized()
        e1 = (Vector(pts[(k + 1) % n]) - p).normalized()
        n0, n1 = Vector((e0.y, -e0.x)) * sg, Vector((e1.y, -e1.x)) * sg
        nk = (n0 + n1).normalized()
        mit = 1 / max(nk.dot(n0), 0.5)
        rings.append([Vector((side * (x0 + dx), p.x + nk.x * dr * mit, p.y + nk.y * dr * mit)) for dr, dx in prof])
    return loft(name, rings, closed_path=True)


ZC = 0.185  # centro del arco de la diadema (en el plano XZ)


def arc_pt(th, r, y=0.0):
    t = math.radians(th)
    return Vector((r * math.cos(t), y, ZC + r * math.sin(t)))


def arc_sweep(name, th0, th1, n, prof, taper=None):
    """Barre un perfil [(radio, y)] por el arco de la diadema de th0 a th1 grados (0° = +X).
    `taper(u)` (u de 0 a 1) escala el perfil en cada anillo: sirve para cerrar los segmentos."""
    rc = sum(p[0] for p in prof) / len(prof)
    rings = []
    for i in range(n):
        u = i / (n - 1)
        s = taper(u) if taper else 1.0
        th = th0 + (th1 - th0) * u
        rings.append([arc_pt(th, rc + (r - rc) * s, y * s) for r, y in prof])
    return loft(name, rings)


def prism(name, poly_xz, y0, y1):
    """Prisma: polígono en el plano XZ extruido en Y de y0 a y1."""
    return loft(name, [[Vector((x, y0, z)) for x, z in poly_xz], [Vector((x, y1, z)) for x, z in poly_xz]])


def cyl(name, r, h, seg, loc, axis, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r2 if r2 else r, depth=h)
    rot = Z.rotation_difference(axis).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ rot, verts=bm.verts)
    return obj_from_bm(name, bm)


def rrect(w, h, r, seg=3, c=(0.0, 0.0)):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(seg + 1):
            ang = math.radians(a0 + 90 * k / seg)
            pts.append((c[0] + cx + r * math.cos(ang), c[1] + cy + r * math.sin(ang)))
    return pts


def bevel(ob, width=0.006, segs=2, angle=30):
    m = ob.modifiers.new("bevel", "BEVEL")
    m.width, m.segments, m.limit_method = width, segs, "ANGLE"
    m.angle_limit = math.radians(angle)
    m.harden_normals = False
    return ob


def cut(ob, cutters):
    for c in cutters:
        m = ob.modifiers.new("cut", "BOOLEAN")
        m.operation, m.solver, m.object = "DIFFERENCE", "EXACT", c
        c.hide_render = True
    return ob


def mirror_x(ob):
    """Copia espejo en X (para el lado izquierdo); las normales se recalculan al unir."""
    me = ob.data.copy()
    me.transform(Matrix.Scale(-1, 4, X))
    me.flip_normals()
    cp = bpy.data.objects.new(ob.name + "_L", me)
    scene.collection.objects.link(cp)
    for m in ob.modifiers:
        n = cp.modifiers.new(m.name, m.type)
        for attr in ("width", "segments", "limit_method", "angle_limit", "harden_normals", "operation", "solver"):
            if hasattr(m, attr):
                setattr(n, attr, getattr(m, attr))
        if m.type == "BOOLEAN":
            c = m.object.copy()
            c.data = m.object.data.copy()
            c.data.transform(Matrix.Scale(-1, 4, X))
            c.data.flip_normals()
            scene.collection.objects.link(c)
            c.hide_render = True
            n.object = c
            CUTTERS.append(c)
    return cp


CUTTERS = []
parts = {"shell": [], "cushion": [], "metal": [], "led": []}
SMOOTH = set()  # objetos de superficie orgánica: todo suave, sin ángulo de corte


def add(mat, ob, smooth=False):
    parts[mat].append(ob)
    if smooth:
        SMOOTH.add(ob.name)
    return ob


# ---------------------------------------------------------------- diadema (arco en XZ, frente −Y)
# radios medidos en la foto: LED arriba en r 0.945 (z 1.13), almohadilla hasta r 0.70
seam = 17.7  # costuras de la almohadilla a ±17.7° de la vertical
add("led", arc_sweep("led", 46.5, 133.5, 72, rrect(0.065, 0.095, 0.022, 3, (0.912, 0)),
                     taper=lambda u: 1.0), smooth=True)
add("shell", bevel(arc_sweep("band_core", 43, 137, 64, [(r, y) for y, r in octo(0.165, 0.855, 0.905, 0.02, 0.012)])))


def pad_taper(u, l=0.09):
    e = min(u, 1 - u) / l
    return 1.0 if e >= 1 else 0.86 + 0.14 * math.sin(e * math.pi / 2)


pad_prof = [(r, y) for y, r in rrect(0.34, 0.165, 0.07, 4, (0, 0.776))]
for k, (t0, t1) in enumerate(((46.5, 90 - seam - 0.15), (90 - seam + 0.15, 90 + seam - 0.15), (90 + seam + 0.15, 133.5))):
    add("cushion", arc_sweep(f"band_pad_{k}", t0, t1, max(10, int((t1 - t0) * 0.9)), pad_prof, taper=pad_taper), smooth=True)

# ---------------------------------------------------------------- lado derecho (+X); el izquierdo es espejo
side_objs = []  # (material, objeto, suave)


def side(mat, ob, smooth=False):
    side_objs.append((mat, ob, smooth))
    return ob


# bloque metálico del extremo de la diadema (tapa del LED, con tornillo) y bloque del deslizador
blk = [(r, y) for y, r in octo(0.178, 0.79, 0.958, 0.04, 0.03)]
side("metal", bevel(arc_sweep("end_block", 37.5, 47.5, 2, blk), 0.007))
side("metal", bevel(arc_sweep("slider_block", 31.5, 38.0, 2, [(r, y) for y, r in octo(0.13, 0.80, 0.95, 0.03, 0.03)]), 0.006))
s_at = arc_pt(43.5, 0.885, -0.178)
side("metal", bevel(cyl("screw_band", 0.017, 0.012, 16, s_at, -Y), 0.003, 1))
side("shell", cyl("screw_band_hex", 0.0075, 0.004, 6, s_at + Vector((0, -0.0065, 0)), -Y))

# brazo de la horquilla: sigue el arco, con dos huecos trapezoidales (rebajes por delante y por detrás)
arm = bevel(arc_sweep("arm", 4.0, 32.0, 24, [(r, y) for y, r in octo(0.058, 0.815, 0.945, 0.012, 0.012)]), 0.005)


def trap(pts_thr, y0, y1):
    return prism("trap_cut", [(arc_pt(t, r).x, arc_pt(t, r).z) for t, r in pts_thr], y0, y1)


trap_up = [(30.5, 0.86), (30.0, 0.918), (21.0, 0.918), (23.5, 0.845)]
trap_lo = [(19.0, 0.845), (19.0, 0.918), (8.5, 0.918), (8.5, 0.875)]
cutters = []
for poly in (trap_up, trap_lo):
    cutters.append(trap(poly, -0.09, -0.03))
    cutters.append(trap(poly, 0.03, 0.09))
side("metal", cut(arm, cutters))
side("metal", bevel(arc_sweep("rail", 6.0, 32.0, 20, [(r, y) for y, r in octo(0.04, 0.778, 0.818, 0.01, 0.01)]), 0.004))

# bisagra bajo el brazo, perilla de pivote (delante y detrás) y soporte hacia la copa
hinge = [(0.822, 0.262), (0.938, 0.262), (0.948, 0.205), (0.92, 0.04), (0.84, 0.025), (0.815, 0.13)]
side("metal", bevel(prism("hinge", hinge, -0.066, 0.066), 0.006))
for sy in (-1, 1):
    k0 = Vector((0.874, sy * 0.083, 0.072))
    side("metal", bevel(cyl("knob", 0.058, 0.034, 32, k0, Y * sy), 0.006, 2))
    side("metal", bevel(cyl("knob_cap", 0.04, 0.006, 32, k0 + Y * sy * 0.019, Y * sy), 0.002, 1))
side("shell", bevel(prism("mount", [(0.835, 0.06), (0.915, 0.06), (0.91, -0.14), (0.84, -0.14)], -0.055, 0.055), 0.006))

# copa: loft de octágonos sobre X (de la almohadilla hacia afuera), facetada y con placa exterior en relieve
XI, XO = 0.45, 0.94  # cara interior (contra la almohadilla) y placa exterior


def cup_ring(x, hw, z0, z1, k=0.36):
    return [Vector((x, y, z)) for y, z in octo(hw, z0, z1, k * hw, k * hw)]


outer = octo(0.22, -0.63, -0.17, 0.08, 0.08)
cup_rings = [
    cup_ring(XI, 0.44, -0.97, 0.12),
    cup_ring(0.65, 0.44, -0.935, 0.11),
    cup_ring(0.72, 0.42, -0.865, 0.092),
    [Vector((XO, y, z)) for y, z in outer],
    [Vector((XO, y, z)) for y, z in scale2(outer, 0.78)],
    [Vector((XO + 0.014, y, z)) for y, z in scale2(outer, 0.74)],
]
cup = loft("cup", cup_rings)
vents = []
for i, zv in enumerate((-0.345, -0.42, -0.495)):
    for sy in (-1, 1):
        c = prism("vent_cut", rrect(0.075, 0.03, 0.006, 1), sy * 0.20, sy * 0.40)
        c.data.transform(Matrix.Translation((0.865, 0, zv)) @ Matrix.Rotation(math.radians(-22), 4, "Y"))
        vents.append(c)
side("shell", bevel(cut(cup, vents), 0.006, 2, 25))

# molduras de metal cepillado: en el quiebre de la copa y alrededor de la placa exterior
trim1 = fillet(octo(0.42, -0.865, 0.092, 0.42 * 0.36, 0.42 * 0.36), 0.01, 1)
side("metal", ring_sweep("trim_mid", trim1, 0.72, 1, [(-0.006, -0.03), (0.011, -0.022), (0.011, 0.012), (-0.006, 0.022)]))
trim2 = fillet(outer, 0.006, 1)
side("metal", ring_sweep("trim_out", trim2, XO, 1, [(-0.03, -0.004), (0.006, -0.012), (0.006, 0.006), (-0.03, 0.008)]))
# molduras diagonales: los cantos de las caras de delante y de atrás donde la copa se estrecha
def edge_bar(name, p0, p1, n, w, h):
    u = (p1 - p0).normalized()
    sd = n.cross(u).normalized()
    nn = u.cross(sd).normalized()
    quad = [sd * w + nn * h, -sd * w + nn * h, -sd * w - nn * h * 0.4, sd * w - nn * h * 0.4]
    return loft(name, [[p0 + q for q in quad], [p1 + q for q in quad]])


for i in (2, 3, 6, 7):
    p0, p1 = cup_rings[2][i], cup_rings[3][i]
    nrm = Vector((0.25, -1 if i in (2, 3) else 1, 0)).normalized()
    side("metal", bevel(edge_bar("trim_diag", p0 - (p1 - p0).normalized() * 0.01, p1, nrm, 0.014, 0.009), 0.003, 1))

# tornillos hexagonales en las caras de delante y de atrás, junto a la moldura
for sy in (-1, 1):
    for (sx, sz) in ((0.69, 0.0), (0.69, -0.44), (0.69, -0.76)):
        at = Vector((sx, sy * 0.443, sz))
        side("metal", bevel(cyl("screw", 0.019, 0.012, 16, at, Y * sy), 0.003, 1))
        side("shell", cyl("screw_hex", 0.0085, 0.004, 6, at + Y * sy * 0.0065, Y * sy))

# almohadilla: contorno del aro de la copa redondeado, perfil de cojín con costura en el canto
def superellipse(hw, hh, zc, n, count):
    """Contorno (y, z) entre elipse y rectángulo: |y/hw|^n + |(z−zc)/hh|^n = 1."""
    pts = []
    for k in range(count):
        t = 2 * math.pi * k / count
        c, s = math.cos(t), math.sin(t)
        pts.append((hw * math.copysign(abs(c) ** (2 / n), c), zc + hh * math.copysign(abs(s) ** (2 / n), s)))
    return pts


pad_path = superellipse(0.43, 0.56, -0.41, 2.7, 64)
pad_sec = [  # (desplazamiento radial, x): de la copa (x 0.45) a la cara (x 0.175) y de regreso por dentro
    (-0.03, 0.45), (-0.01, 0.442), (0.008, 0.425), (0.018, 0.4), (0.02, 0.37), (0.012, 0.34),
    (-0.002, 0.316), (-0.006, 0.305), (-0.018, 0.29), (-0.042, 0.262), (-0.072, 0.236), (-0.108, 0.212),
    (-0.148, 0.194), (-0.19, 0.184), (-0.228, 0.186), (-0.252, 0.2), (-0.262, 0.232), (-0.264, 0.3),
    (-0.256, 0.45),
]
side("cushion", ring_sweep("ear_pad", pad_path, 0, 1, pad_sec), True)
# tela del fondo de la copa, dentro de la almohadilla
inner = superellipse(0.24, 0.37, -0.41, 2.4, 32)

side("cushion", loft("pad_cloth", [[Vector((0.447, y, z)) for y, z in inner], [Vector((0.452, y, z)) for y, z in inner]]))

for mat, ob, smooth in side_objs:
    add(mat, ob, smooth)
    add(mat, mirror_x(ob), smooth)

# ---------------------------------------------------------------- aplicar, unir por material
final = []
for name, objs in parts.items():
    for ob in objs:
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        for m in list(ob.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objs:
        ob.select_set(True)
        if ob.name in SMOOTH:
            ob.data.shade_smooth()
            ob.data.set_sharp_from_angle(angle=math.radians(180))
        else:
            ob.data.shade_smooth()
            ob.data.set_sharp_from_angle(angle=math.radians(35))
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if name in ("shell", "metal"):
        wn = ob.modifiers.new("wn", "WEIGHTED_NORMAL")
        wn.keep_sharp, wn.weight = True, 50
        bpy.ops.object.modifier_apply(modifier="wn")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")
    final.append(ob)

for c in [o for o in scene.objects if o not in final]:  # cortadores de los booleanos
    bpy.data.objects.remove(c, do_unlink=True)

tris = 0
lo, hi = Vector((9, 9, 9)), Vector((-9, -9, -9))
for ob in final:
    ob.data.calc_loop_triangles()
    tris += len(ob.data.loop_triangles)
    for v in ob.data.vertices:
        lo = Vector(map(min, lo, v.co))
        hi = Vector(map(max, hi, v.co))
    print(f"{ob.name}: {len(ob.data.loop_triangles)} tris")
print(f"total: {tris} tris")
print(f"bbox (Blender, Z arriba): {tuple(round(c, 3) for c in lo)} .. {tuple(round(c, 3) for c in hi)}")

bpy.ops.object.select_all(action="DESELECT")
for ob in final:
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, "model.glb"), export_format="GLB", use_selection=True,
                          export_materials="NONE", export_yup=True, export_apply=True)

if a.no_render:
    sys.exit(0)


# ---------------------------------------------------------------- materiales de estudio (solo renders)
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    return m, nt, b


def bump(nt, b, height_socket, strength, dist):
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = strength
    bp.inputs["Distance"].default_value = dist
    nt.links.new(height_socket, bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])


def obj_noise(nt, scale, detail=4.0, stretch=(1, 1, 1)):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    return nz, mp


# plástico grafito mate con grano fino
shell_m, nt, b = principled("shell")
b.inputs["Base Color"].default_value = (0.03, 0.03, 0.034, 1)
b.inputs["Roughness"].default_value = 0.55
b.inputs["Coat Weight"].default_value = 0.15
b.inputs["Coat Roughness"].default_value = 0.45
nz, _ = obj_noise(nt, 900)
bump(nt, b, nz.outputs["Fac"], 0.06, 0.002)

# piel sintética negra con sheen y perforaciones (Voronoi en coordenadas de objeto)
cush_m, nt, b = principled("cushion")
b.inputs["Base Color"].default_value = (0.016, 0.016, 0.018, 1)
b.inputs["Roughness"].default_value = 0.62
b.inputs["Sheen Weight"].default_value = 0.6
b.inputs["Sheen Roughness"].default_value = 0.45
b.inputs["Sheen Tint"].default_value = (0.5, 0.5, 0.55, 1)
tc = nt.nodes.new("ShaderNodeTexCoord")
vor = nt.nodes.new("ShaderNodeTexVoronoi")
vor.inputs["Scale"].default_value = 75
vor.inputs["Randomness"].default_value = 0.0
nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
holes = nt.nodes.new("ShaderNodeMath")
holes.operation = "GREATER_THAN"
holes.inputs[1].default_value = 0.16
nt.links.new(vor.outputs["Distance"], holes.inputs[0])
grain, _ = obj_noise(nt, 260, 6)
mix = nt.nodes.new("ShaderNodeMath")
mix.operation = "MULTIPLY_ADD"
mix.inputs[2].default_value = 0.0
nt.links.new(grain.outputs["Fac"], mix.inputs[0])
mix.inputs[1].default_value = 0.25
add_h = nt.nodes.new("ShaderNodeMath")
add_h.operation = "ADD"
nt.links.new(holes.outputs[0], add_h.inputs[0])
nt.links.new(mix.outputs[0], add_h.inputs[1])
bump(nt, b, add_h.outputs[0], 0.35, 0.003)
dark = nt.nodes.new("ShaderNodeMix")
dark.data_type = "RGBA"
dark.inputs["A"].default_value = (0.004, 0.004, 0.005, 1)
dark.inputs["B"].default_value = (0.016, 0.016, 0.018, 1)
nt.links.new(holes.outputs[0], dark.inputs["Factor"])
nt.links.new(dark.outputs["Result"], b.inputs["Base Color"])

# metal cepillado gris pistola (anisotrópico, rayado en una dirección)
metal_m, nt, b = principled("metal")
b.inputs["Base Color"].default_value = (0.34, 0.34, 0.36, 1)
b.inputs["Metallic"].default_value = 1.0
b.inputs["Roughness"].default_value = 0.3
b.inputs["Anisotropic"].default_value = 0.6
nz, _ = obj_noise(nt, 40, 8, (1, 1, 60))
rough = nt.nodes.new("ShaderNodeMapRange")
rough.inputs["To Min"].default_value = 0.22
rough.inputs["To Max"].default_value = 0.4
nt.links.new(nz.outputs["Fac"], rough.inputs["Value"])
nt.links.new(rough.outputs["Result"], b.inputs["Roughness"])
bump(nt, b, nz.outputs["Fac"], 0.08, 0.001)

# LED: difusor que emite verde ácido #D4FF3A, un solo tono
led_m, nt, b = principled("led")
lime = (0.658, 1.0, 0.042, 1)
b.inputs["Base Color"].default_value = lime
b.inputs["Roughness"].default_value = 0.35
b.inputs["Emission Color"].default_value = lime
b.inputs["Emission Strength"].default_value = 1.4

MATS = {"shell": shell_m, "cushion": cush_m, "metal": metal_m, "led": led_m}
for ob in final:
    ob.data.materials.append(MATS[ob.name])

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.065, 0.065, 0.07, 1)
bg.inputs["Strength"].default_value = 1.0


def light(name, loc, energy, size, color=(1, 1, 1), target=Vector((0, 0, 0))):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.color, ld.size = energy, color, size
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = (target - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)


light("key", (-3.0, -4.5, 5.0), 600, 4.0, (1.0, 0.97, 0.94))   # softbox grande arriba-adelante-izquierda
light("strip", (6.0, -1.0, 1.0), 380, 4.0
, (0.95, 0.97, 1.0))   # tira lateral: el filo de las molduras
light("rim", (-4.0, 5.0, 3.0), 350, 3.0)                         # contra: separa la silueta
light("top", (0.0, 0.0, 6.0), 160, 5.0)
light("fill", (2.5, -5.0, -1.5), 90, 5.0)

cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.engine = "CYCLES"
try:  # GPU si hay; si no, CPU
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                scene.cycles.device = "GPU"
                print("cycles:", kind)
                break
        except TypeError:
            continue
except Exception as e:  # noqa: BLE001
    print("cycles: CPU", e)
scene.cycles.samples = a.samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"

target = Vector((0, 0, 0.08))
VIEWS = {  # nombre: (dirección desde el centro, distancia, lente mm); mismas direcciones que el provisional
    "poster": (Vector((0.75, -1.0, 0.42)), 5.8, 70),
    "front": (Vector((0, -1, 0.08)), 5.6, 70),
    "profile": (Vector((1, 0, 0.05)), 5.6, 70),
    "back": (Vector((-0.35, 1, 0.25)), 5.8, 70),
    "top": (Vector((0.2, -0.6, 1.0)), 5.6, 70),

    # encuadre de la foto C (2048 px a 0.00115 u/px = 2.355 u de ancho en el plano y = 0)
    "ref": (Vector((0, -1, 0)), 6.54, 100),
}
only = [v for v in a.only.split(",") if v]
for name, (d, dist, lens) in VIEWS.items():
    if only and name not in only:
        continue
    cam_data.lens = lens
    tgt = Vector((0, 0, 1.13 - (1024 - 90) * 0.00115)) if name == "ref" else target
    cam.location = tgt + d.normalized() * dist
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = scene.render.resolution_y = 1024 if name == "ref" else a.size
    scene.render.filepath = os.path.join(a.out, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("render", name)
print("listo:", a.out)
