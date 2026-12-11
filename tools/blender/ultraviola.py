"""
Modelo PROVISIONAL de los audífonos «Ultraviola» (marca ficticia, sitio de muestra), hecho por código.
Sirve para montar la página (capítulos, hotspots, shader RGB, respaldos) mientras llega el modelo final
(fotos de Higgsfield → Meshy → limpieza en Blender). Se reemplaza sin tocar la página: mismos nombres de
malla (shell, cushion, metal, led) y misma escala.

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \\
        -P tools/blender/ultraviola.py -- --out referencias/ultraviola/provisional [--samples 48] [--no-render]

Salida: model.glb (4 mallas con UV, sin materiales) y renders PNG con fondo transparente:
poster (3/4), front, profile, back, top. Unidades: 1 = 10 cm; Y arriba en el GLB.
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
ap.add_argument("--out", default="referencias/ultraviola/provisional")
ap.add_argument("--samples", type=int, default=48)
ap.add_argument("--size", type=int, default=1200)
ap.add_argument("--no-render", action="store_true")
a = ap.parse_args(argv)
a.out = os.path.abspath(a.out)  # el render resuelve rutas relativas a su manera: siempre absoluta
os.makedirs(a.out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def obj_from_bm(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def sweep(name, path, profile, closed=False, up=Vector((0, 1, 0))):
    """Barre un perfil 2D (lista de (u, v)) a lo largo de una curva 3D (lista de puntos).
    El perfil vive en el plano (binormal, normal) de cada punto; tangente por diferencias. `up` fija el
    marco (perpendicular al plano de la curva): u va en el plano de la curva (radial), v a lo largo de `up`."""
    bm = bmesh.new()
    rings = []
    n = len(path)
    for i, p in enumerate(path):
        t = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        b = t.cross(up).normalized()
        nn = b.cross(t).normalized()
        rings.append([bm.verts.new(p + b * u + nn * v) for u, v in profile])
    m = len(profile)
    for i in range(n - 1 + (1 if closed else 0)):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for j in range(m):
            bm.faces.new((r0[j], r0[(j + 1) % m], r1[(j + 1) % m], r1[j]))
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm)


def rounded_rect(w, h, r, seg=4):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(seg + 1):
            ang = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    return pts


def arc(R, a0, a1, n, y=0.0, z0=0.0):
    return [Vector((R * math.cos(math.radians(a0 + (a1 - a0) * i / (n - 1))), y, z0 + R * math.sin(math.radians(a0 + (a1 - a0) * i / (n - 1))))) for i in range(n)]


# ---------- geometría (Z arriba en Blender; el exportador la pasa a Y arriba) ----------
R = 1.05  # radio de la diadema
band = sweep("band", arc(R, 8, 172, 72), rounded_rect(0.11, 0.36, 0.045))
led_band = sweep("led_band", arc(R + 0.058, 28, 152, 64), rounded_rect(0.016, 0.07, 0.006, 2))
pad = sweep("band_pad", arc(R - 0.07, 35, 145, 48), rounded_rect(0.06, 0.3, 0.028))

parts = {"shell": [band], "led": [led_band], "cushion": [pad], "metal": []}
for side in (1, -1):
    x = side * 1.1
    # horquilla (yoke): barra del extremo de la diadema a la copa, y un arco en U alrededor de la copa
    top = Vector((side * R * math.cos(math.radians(8)), 0, R * math.sin(math.radians(8))))
    slider = sweep(f"slider_{side}", [top, Vector((x, 0, -0.05))], rounded_rect(0.06, 0.035, 0.012, 2))
    yoke = sweep(f"yoke_{side}", [Vector((x, 0.58 * math.cos(math.radians(t)), -0.38 + 0.58 * math.sin(math.radians(t)))) for t in range(0, 181, 6)], rounded_rect(0.05, 0.04, 0.015, 2), up=Vector((1, 0, 0)))
    parts["metal"] += [slider, yoke]
    # copa: cilindro ovalado con el eje en X, biselado
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=0.5, radius2=0.44, depth=0.3)
    cup = obj_from_bm(f"cup_{side}", bm)
    cup.scale = (1, 1, 1.18)
    cup.rotation_euler = (0, math.radians(90 * side), 0)
    cup.location = (x + side * 0.02, 0, -0.42)
    mod = cup.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments, mod.limit_method = 0.05, 3, "ANGLE"
    parts["shell"].append(cup)
    # anillo LED en la cara exterior de la copa
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, segments=64, radius=0.36)
    ring_path = [v.co.copy() for v in bm.verts]
    bm.free()
    ring_path = [Vector((x + side * 0.185, p.x, -0.42 + p.y * 1.18)) for p in ring_path]
    ring = sweep(f"led_ring_{side}", ring_path, rounded_rect(0.035, 0.014, 0.006, 2), closed=True, up=Vector((1, 0, 0)))
    parts["led"].append(ring)
    # almohadilla: toro ovalado en la cara interior
    path = [Vector((0, 0.4 * math.cos(2 * math.pi * k / 72), 0.4 * 1.15 * math.sin(2 * math.pi * k / 72))) for k in range(72)]
    prof = [(0.1 * math.cos(2 * math.pi * k / 20), 0.075 * math.sin(2 * math.pi * k / 20)) for k in range(20)]
    cush = sweep(f"cushion_{side}", [p + Vector((x - side * 0.2, 0, -0.42)) for p in path], prof, closed=True, up=Vector((1, 0, 0)))
    parts["cushion"].append(cush)

# aplicar modificadores, unir por material, suavizar y desplegar UV
final = []
for name, objs in parts.items():
    for ob in objs:
        bpy.context.view_layer.objects.active = ob
        for m in list(ob.modifiers):
            bpy.ops.object.select_all(action="DESELECT")
            ob.select_set(True)
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")
    final.append(ob)

tris = 0
for ob in final:
    ob.data.calc_loop_triangles()
    tris += len(ob.data.loop_triangles)
    print(f"{ob.name}: {len(ob.data.loop_triangles)} tris")
print(f"total: {tris} tris")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, "model.glb"), export_format="GLB", use_selection=True,
                          export_materials="NONE", export_yup=True, export_apply=True)

if a.no_render:
    sys.exit(0)

# ---------- renders (Cycles CPU, fondo transparente) ----------
def mat(name, color, rough, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


MATS = {
    "shell": mat("shell", (0.018, 0.014, 0.028), 0.38),
    "cushion": mat("cushion", (0.03, 0.028, 0.035), 0.7),
    "metal": mat("metal", (0.35, 0.33, 0.38), 0.3, 0.9),
    "led": mat("led", (0.6, 0.1, 1.0), 0.4, 0, (0.62, 0.12, 1.0), 9.0),
}
for ob in final:
    ob.data.materials.append(MATS[ob.name])

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.012, 0.014, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6


def light(name, kind, loc, energy, color, size=2.0):
    ld = bpy.data.lights.new(name, kind)
    ld.energy, ld.color = energy, color
    if kind == "AREA":
        ld.size = size
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector((0, 0, -0.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)


light("key", "AREA", (3.5, -4.0, 3.0), 900, (1.0, 0.95, 1.0), 3)
light("rim_violet", "AREA", (-4.0, 3.5, 2.0), 700, (0.62, 0.25, 1.0), 2.5)
light("rim_acid", "AREA", (4.0, 3.5, -1.0), 420, (0.85, 1.0, 0.7), 2.5)
light("fill", "AREA", (-3.0, -4.0, -1.5), 180, (0.8, 0.8, 1.0), 4)

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 70
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = a.samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = a.size
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"

target = Vector((0, 0, 0.12))
VIEWS = {  # nombre: (dirección desde el centro, distancia)
    "poster": (Vector((0.75, -1.0, 0.42)), 8.2),
    "front": (Vector((0, -1, 0.08)), 8.0),
    "profile": (Vector((1, 0, 0.05)), 8.0),
    "back": (Vector((-0.35, 1, 0.25)), 8.2),
    "top": (Vector((0.2, -0.6, 1.0)), 8.0),
}
for name, (d, dist) in VIEWS.items():
    cam.location = target + d.normalized() * dist
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(a.out, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("render", name)
print("listo:", a.out)
