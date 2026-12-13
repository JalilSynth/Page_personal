"""
Utilidades compartidas para modelar en Blender los productos de los sitios de muestra (Grupo Basalto, Cafecito,
Clínica Alba...) y sacar de cada uno:

  1. <slug>.png         captura renderizada con Cycles (fondo transparente y sombra de contacto): es la imagen de
                        la tarjeta, la portada o el catálogo. Nunca un placeholder dibujado.
  2. <slug>.glb         malla única (sin materiales) para el visor 3D de la web (src/scene/visor3d.ts).
  3. <slug>-c.png       color horneado en un atlas (UV automáticas).
     <slug>-n.png       normales en espacio tangente (convención OpenGL, como glTF).
     <slug>-r.png       G = rugosidad, B = metalicidad (como el metallicRoughness de glTF).

Se importa desde los scripts de cada muestra (grupo-basalto.py, cafecito-menu.py, clinica-alba.py). Corre con
Blender 5.3 sin interfaz o con el módulo de pip (`pip install bpy==5.3.1`, Python 3.13):

    python tools/blender/grupo-basalto.py -- --out referencias/grupo-basalto/v1

Los materiales son nodos Principled con ruido y relieve en coordenadas de objeto, así la captura (render con
los nodos) y el visor (atlas horneado de los mismos nodos) se ven igual.
"""
import math
import os
import sys

import bpy  # noqa: I001  (bpy antes que bmesh)
import bmesh
import numpy as np
from mathutils import Matrix, Vector


def args(defaults):
    """Argumentos después de `--` (Blender) o en sys.argv (módulo de pip)."""
    import argparse

    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=defaults["out"])
    ap.add_argument("--only", default="")
    ap.add_argument("--samples", type=int, default=defaults.get("samples", 64))
    ap.add_argument("--size", type=int, default=defaults.get("size", 1024))
    ap.add_argument("--width", type=int, default=defaults.get("width", 1200))
    ap.add_argument("--height", type=int, default=defaults.get("height", 900))
    ap.add_argument("--no-bake", action="store_true")
    ap.add_argument("--no-render", action="store_true")
    a, _ = ap.parse_known_args(argv)
    os.makedirs(a.out, exist_ok=True)
    return a


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    return sc


# ------------------------------------------------------------------ materiales
_MATS = {}


def _hex(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def mat(name, color, rough=0.5, metal=0.0, var=0.0, vscale=6.0, color2=None, bump=0.0, bscale=60.0, coat=0.0,
        stripes=None, trans=0.0, sss=0.0, bdist=0.02, glass=False, emit=0.0):
    """
    Principled con variación de color (ruido fBm entre `color` y `color2`, o el mismo color ±var) y relieve fino.
    stripes=(escala, eje 'X'|'Y'|'Z', mezcla): vetas de madera o hilos (onda con ruido).
    """
    key = name
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    N = nt.nodes
    L = nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    c1 = _hex(color)
    c2 = _hex(color2) if color2 else [max(0.0, min(1.0, x * (1 - var))) for x in c1[:3]] + [1.0]
    c1v = [min(1.0, x * (1 + var * 0.6)) for x in c1[:3]] + [1.0] if not color2 else c1
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if glass:
        trans = 1.0
        b.inputs["IOR"].default_value = 1.45
    if emit:
        b.inputs["Emission Color"].default_value = c1
        b.inputs["Emission Strength"].default_value = emit
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.01, 0.006, 0.004)
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    tc = N.new("ShaderNodeTexCoord")
    if var > 0 or color2 or stripes:
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = vscale
        nz.inputs["Detail"].default_value = 6
        nz.inputs["Roughness"].default_value = 0.6
        L.new(tc.outputs["Object"], nz.inputs["Vector"])
        fac = nz.outputs["Fac"]
        if stripes:
            sc, axis, amt = stripes
            wv = N.new("ShaderNodeTexWave")
            wv.wave_type = "BANDS"
            wv.bands_direction = axis
            wv.inputs["Scale"].default_value = sc
            wv.inputs["Distortion"].default_value = 6
            wv.inputs["Detail"].default_value = 4
            L.new(tc.outputs["Object"], wv.inputs["Vector"])
            mx = N.new("ShaderNodeMix")
            mx.data_type = "FLOAT"
            mx.inputs["Factor"].default_value = amt
            L.new(nz.outputs["Fac"], mx.inputs["A"])
            L.new(wv.outputs["Fac"], mx.inputs["B"])
            fac = mx.outputs["Result"]
        cr = N.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].position = 0.3
        cr.color_ramp.elements[1].position = 0.72
        cr.color_ramp.elements[0].color = c2
        cr.color_ramp.elements[1].color = c1v
        L.new(fac, cr.inputs["Fac"])
        L.new(cr.outputs["Color"], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = c1
    if bump > 0:
        bn = N.new("ShaderNodeTexNoise")
        bn.inputs["Scale"].default_value = bscale
        bn.inputs["Detail"].default_value = 8
        L.new(tc.outputs["Object"], bn.inputs["Vector"])
        bp = N.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = bdist
        L.new(bn.outputs["Fac"], bp.inputs["Height"])
        L.new(bp.outputs["Normal"], b.inputs["Normal"])
    m["metal"] = metal
    m["glass"] = 1 if glass else 0
    _MATS[key] = m
    return m


def clear_mats():
    _MATS.clear()


# ------------------------------------------------------------------ geometría
_coll = None


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _obj(name, bm, m, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    if m is not None:
        me.materials.append(m)
    return link(ob)


def box(name, size, loc, m, bevel=0.0, rot=0.0):
    """Caja de tamaño (x, y, z) con la base en loc.z (no centrada en z)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, sz / 2), verts=bm.verts)
    if rot:
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(rot, 3, "Z"))
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    ob = _obj(name, bm, m)
    if bevel:
        bv = ob.modifiers.new("bv", "BEVEL")
        bv.width = bevel
        bv.segments = 2
        bv.limit_method = "ANGLE"
    return ob


def cyl(name, r, h, loc, m, segs=32, axis="Z", r2=None, smooth=True, cap=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    if axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif axis == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, "X"))
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    ob = _obj(name, bm, m, smooth)
    if smooth:
        ob.data.set_sharp_from_angle(angle=math.radians(40))
    return ob


def sphere(name, r, loc, m, scale=(1, 1, 1), subd=3, noise=0.0, seed=0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subd, radius=r)
    rng = np.random.default_rng(seed)
    if noise:
        ph = rng.uniform(0, 6.28, 6)
        for v in bm.verts:
            p = v.co.normalized()
            d = 1 + noise * (math.sin(3.1 * p.x + ph[0]) * math.sin(2.7 * p.y + ph[1]) + 0.5 * math.sin(5.3 * p.z + ph[2]) * math.cos(4.1 * p.x + ph[3]))
            v.co *= d
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    return _obj(name, bm, m, True)


def lathe(name, prof, m, segs=64, loc=(0, 0, 0), smooth=True, sharp=50):
    """Perfil [(r, z), ...] girado alrededor de Z. Un r = 0 en los extremos cierra la pieza."""
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=segs, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    ob = _obj(name, bm, m, smooth)
    if smooth:
        ob.data.set_sharp_from_angle(angle=math.radians(sharp))
    return ob


def tube(name, pts, r, m, segs=12, closed=False):
    """Tubo a lo largo de una polilínea (barandales, asas, cables)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = max(1, segs // 4)
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], q[2], 1)
    sp.use_cyclic_u = closed
    ob = bpy.data.objects.new(name, cu)
    cu.materials.append(m)
    return link(ob)


def tree(name, loc, h, m_trunk, m_leaf, seed=0, spread=1.0):
    rng = np.random.default_rng(seed)
    obs = [cyl(name + "-t", 0.045 * h, 0.6 * h, loc, m_trunk, segs=10, r2=0.025 * h)]
    for k in range(3):  # ramas
        a = rng.uniform(0, 6.28) + k * 2.1
        z0 = loc[2] + h * rng.uniform(0.38, 0.5)
        obs.append(tube(f"{name}-r{k}", [(loc[0], loc[1], z0), (loc[0] + math.cos(a) * 0.2 * h, loc[1] + math.sin(a) * 0.2 * h, z0 + 0.22 * h)], 0.018 * h, m_trunk, segs=6))
    for k in range(11):
        a = rng.uniform(0, 6.28)
        d = rng.uniform(0.05, 0.24) * h * spread
        c = (loc[0] + math.cos(a) * d, loc[1] + math.sin(a) * d, loc[2] + h * rng.uniform(0.55, 0.9))
        rr = h * rng.uniform(0.11, 0.17) * spread
        obs.append(sphere(f"{name}-c{k}", rr, c, m_leaf, scale=(1, 1, 0.8), subd=3, noise=0.28, seed=seed * 13 + k))
    return obs


def join(obs, name):
    """Aplica modificadores, convierte curvas y une todo en una malla."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return ob


def bounds(obs):
    bb = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo = Vector((min(p.x for p in bb), min(p.y for p in bb), min(p.z for p in bb)))
    hi = Vector((max(p.x for p in bb), max(p.y for p in bb), max(p.z for p in bb)))
    return lo, hi


# ------------------------------------------------------------------ estudio y captura
def studio(look="product", samples=64, width=1200, height=900, sun=(-35, 40), warm="#fff1de"):
    """
    look='product': softbox grande, luz de relleno y contraluz (foto de producto en estudio).
    look='arch': cielo físico + sol bajo (maqueta de arquitectura a media tarde).
    Fondo transparente (film_transparent) y un piso que solo recibe sombra (shadow catcher).
    """
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast" if look == "arch" else "None"
    w = bpy.data.worlds.new("w")
    sc.world = w
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    if look == "arch":
        sky = nt.nodes.new("ShaderNodeTexSky")
        sky.sky_type = "MULTIPLE_SCATTERING"
        sky.sun_elevation = math.radians(sun[1])
        sky.sun_rotation = math.radians(sun[0])
        sky.sun_disc = False
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.15
        sc.view_settings.exposure = -0.3
        s = link(bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")))
        s.data.energy = 3.8
        s.data.angle = math.radians(1.5)
        s.data.color = _hex(warm)[:3]
        s.rotation_euler = (math.radians(90 - sun[1]), 0, math.radians(sun[0] + 90))
    else:
        bg.inputs["Color"].default_value = (0.9, 0.88, 0.85, 1)
        bg.inputs["Strength"].default_value = 0.25
        for nm, e, size, pos, col in (("key", 1, 5, (-4, -5, 6), warm), ("fill", 0.3, 7, (6, -3, 2.5), "#e9efff"), ("rim", 0.6, 3, (2, 6, 5), "#ffe2bd")):
            L = link(bpy.data.objects.new(nm, bpy.data.lights.new(nm, "AREA")))
            L.data.size = size
            L.data.color = _hex(col)[:3]
            L["e"] = e
            L["d"] = pos
    floor = bpy.data.meshes.new("floor")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1)
    bm.to_mesh(floor)
    bm.free()
    fl = link(bpy.data.objects.new("floor", floor))
    fl.is_shadow_catcher = True
    cam = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam")))
    sc.camera = cam
    return sc


def shoot(ob, path, el=24, az=-32, fov=28, fill=1.06, target=None, lens_shift=(0, 0), look_z=0.5, extra=None):
    """Encuadra el objeto (esfera envolvente) y renderiza. el/az en grados; az 0 = de frente (-Y)."""
    sc = bpy.context.scene
    lo, hi = bounds([ob] + (extra or []))
    c = (lo + hi) / 2 if target is None else Vector(target)
    c.z = lo.z + (hi.z - lo.z) * look_z
    rad = (hi - lo).length / 2
    cam = sc.camera
    cam.data.angle = math.radians(fov)
    asp = sc.render.resolution_x / sc.render.resolution_y
    half = math.radians(fov) / 2 if asp >= 1 else math.atan(math.tan(math.radians(fov) / 2) * asp)
    dist = rad / math.sin(half) * fill
    e, a = math.radians(el), math.radians(az)
    pos = c + Vector((dist * math.cos(e) * math.sin(a), -dist * math.cos(e) * math.cos(a), dist * math.sin(e)))
    cam.location = pos
    cam.rotation_euler = (c - pos).to_track_quat("-Z", "Y").to_euler()
    cam.data.shift_x, cam.data.shift_y = lens_shift
    cam.data.clip_start = dist / 200
    cam.data.clip_end = dist * 10
    fl = bpy.data.objects["floor"]
    fl.location = (c.x, c.y, lo.z)
    fl.scale = (rad * 8, rad * 8, 1)
    k = rad / 0.6
    for o in sc.objects:
        if o.type == "LIGHT" and o.data.type == "AREA":
            d = Vector(o["d"])
            o.location = c + d * k
            o.data.size *= 1  # tamaño relativo a la escala
            o.data.size = {"key": 5, "fill": 7, "rim": 3}[o.name] * k
            o.data.energy = {"key": 900, "fill": 900, "rim": 900}[o.name] * o["e"] * k * k
            o.rotation_euler = (c - o.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ------------------------------------------------------------------ horneado y GLB
def _img(name, size, data=False):
    im = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False)
    if data:
        im.colorspace_settings.name = "Non-Color"
    return im


def _target(ob, im):
    for m in ob.data.materials:
        nt = m.node_tree
        for n in [n for n in nt.nodes if n.name == "bake_target"]:
            nt.nodes.remove(n)
        t = nt.nodes.new("ShaderNodeTexImage")
        t.name = "bake_target"
        t.image = im
        nt.nodes.active = t


def unwrap(ob, margin=0.004):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")


def bake(ob, out, slug, size=1024):
    """Hornea color, normales y rugosidad+metal en un atlas y guarda los PNG."""
    sc = bpy.context.scene
    unwrap(ob)
    samples0 = sc.cycles.samples
    sc.cycles.samples = 4
    sc.render.bake.margin = 6
    sc.render.bake.use_selected_to_active = False
    sc.render.bake.target = "IMAGE_TEXTURES"
    res = {}
    for key, kind, data in (("c", "DIFFUSE", False), ("n", "NORMAL", True), ("r", "ROUGHNESS", True)):
        im = _img(f"{slug}-{key}", size, data)
        _target(ob, im)
        if kind == "DIFFUSE":
            bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"})
        elif kind == "NORMAL":
            bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
        else:
            bpy.ops.object.bake(type="ROUGHNESS")
        res[key] = im
    # metal: por material (valor constante) → emisión
    has_metal = any(m.get("metal", 0) > 0 for m in ob.data.materials)
    metal = None
    if has_metal:
        saved = []
        for m in ob.data.materials:
            nt = m.node_tree
            outn = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            prev = outn.inputs["Surface"].links[0].from_socket
            em = nt.nodes.new("ShaderNodeEmission")
            v = float(m.get("metal", 0))
            em.inputs["Color"].default_value = (v, v, v, 1)
            nt.links.new(em.outputs["Emission"], outn.inputs["Surface"])
            saved.append((nt, outn, prev, em))
        im = _img(f"{slug}-m", size, True)
        _target(ob, im)
        bpy.ops.object.bake(type="EMIT")
        metal = im
        for nt, outn, prev, em in saved:
            nt.links.new(prev, outn.inputs["Surface"])
            nt.nodes.remove(em)
    sc.cycles.samples = samples0

    def px(im):
        return np.array(im.pixels[:], dtype=np.float32).reshape(size, size, 4)

    for key in ("c", "n"):
        im = res[key]
        im.filepath_raw = os.path.join(out, f"{slug}-{key}.png")
        im.file_format = "PNG"
        im.save()
    r = px(res["r"])
    rm = np.zeros_like(r)
    rm[..., 0] = 1.0
    rm[..., 1] = r[..., 0]
    rm[..., 2] = px(metal)[..., 0] if metal else 0.0
    rm[..., 3] = 1.0
    im = _img(f"{slug}-rm", size, True)
    im.pixels.foreach_set(rm.ravel())
    im.filepath_raw = os.path.join(out, f"{slug}-r.png")
    im.file_format = "PNG"
    im.save()


def export(ob, out, slug):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, slug + ".glb"), export_format="GLB", use_selection=True,
                              export_materials="NONE", export_yup=True, export_apply=True)
    print(f"muestras3d: {slug}: {len(ob.data.polygons)} caras, {len(ob.data.vertices)} vértices")


def is_glass(o):
    ms = o.data.materials if o.type in ("MESH", "CURVE") else []
    return bool(ms) and ms[0] is not None and ms[0].get("glass", 0) == 1


def finish_parts(obs, a, slug, shot=None):
    """
    Como finish, pero separa el vidrio (materiales glass=True: vasos, jarras, hielo) en su propia malla «glass»:
    en la captura se ve con transmisión real (Cycles) y en la web va con un material transparente, sin hornear.
    """
    glass = [o for o in obs if is_glass(o)]
    solid = [o for o in obs if not is_glass(o)]
    ob = join(solid, slug)
    gl = join(glass, "glass") if glass else None
    if not a.no_render:
        shoot(ob, os.path.join(a.out, slug + ".png"), extra=[gl] if gl else None, **(shot or {}))
    if not a.no_bake:
        bake(ob, a.out, slug, a.size)
        if gl:
            unwrap(gl)
        for o in bpy.context.selected_objects:
            o.select_set(False)
        ob.select_set(True)
        if gl:
            gl.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, slug + ".glb"), export_format="GLB", use_selection=True,
                                  export_materials="NONE", export_yup=True, export_apply=True)
        print(f"muestras3d: {slug}: {len(ob.data.polygons)} caras" + (f" + vidrio {len(gl.data.polygons)}" if gl else ""))
    for o in (ob, gl):
        if o:
            o.hide_render = True
            o.hide_set(True)


def finish(ob, a, slug, shot=None):
    """Captura (si no --no-render), luego atlas y GLB (si no --no-bake). Oculta el objeto al terminar."""
    if not a.no_render:
        shoot(ob, os.path.join(a.out, slug + ".png"), **(shot or {}))
    if not a.no_bake:
        bake(ob, a.out, slug, a.size)
        export(ob, a.out, slug)
    ob.hide_render = True
    ob.hide_set(True)
