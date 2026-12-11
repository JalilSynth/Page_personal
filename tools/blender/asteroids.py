"""
Asteroides del hero: 8 rocas procedurales y reproducibles (semilla fija).

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \
        -P tools/blender/asteroids.py -- --out referencias/asteroides-bake [--seed 7] [--variants 8] [--tile 192]

Por cada variante:
  - roca densa (icosfera nivel 5, ~20k triángulos): ruido fractal + cráteres con borde;
  - roca ligera: la densa decimada a 300–800 triángulos, con UV propias en una casilla del atlas;
  - horneado de la densa a la ligera (Cycles, «selected to active»): normal map en espacio
    tangente y albedo gris-pardo (ruido + suelo de cráter más oscuro).

Salida en --out:
  rocks.glb            mallas ligeras (rock_0…rock_N-1), posiciones, normales y UV; sin materiales
  albedo.png/.rgba     atlas sRGB (RGBA de 8 bits, fila 0 arriba: convención de glTF)
  normal.png/.rgba     atlas lineal (normal en espacio tangente, +Y arriba como en glTF)
  meta.json            semilla, triángulos por roca, tamaño del atlas

Después: `node tools/gltf/pack.mjs --in referencias/asteroides-bake --out public/models/v1/asteroids.glb`.
"""
import bpy
import bmesh
import json
import math
import os
import random
import sys

from mathutils import Vector, noise

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    if f"--{name}" in argv:
        return type(default)(argv[argv.index(f"--{name}") + 1])
    return default


OUT = os.path.abspath(arg("out", "referencias/asteroides-bake"))
SEED = arg("seed", 7)
VARIANTS = arg("variants", 8)
TILE = arg("tile", 192)
COLS = 4
ROWS = math.ceil(VARIANTS / COLS)
W, H = COLS * TILE, ROWS * TILE
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.render.bake.margin = 4
scene.render.bake.use_selected_to_active = True


# ---------- forma ----------
def make_surface(rng):
    off = Vector((rng.uniform(-50, 50), rng.uniform(-50, 50), rng.uniform(-50, 50)))
    squash = Vector((rng.uniform(0.7, 1.0), rng.uniform(0.55, 0.85), rng.uniform(0.8, 1.15)))
    craters = []
    for _ in range(rng.randint(5, 9)):
        c = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        craters.append((c, rng.uniform(0.18, 0.42), rng.uniform(0.06, 0.14)))

    def surf(n):
        """Radio y máscara de cráter (0–1) en la dirección n."""
        k = 1.0 + 0.28 * noise.fractal(n * 1.3 + off, 0.6, 2.0, 3) + 0.06 * noise.fractal(n * 5.0 + off, 0.5, 2.0, 3)
        mask = 0.0
        for c, R, d in craters:
            x = math.acos(max(-1.0, min(1.0, n.dot(c)))) / R
            if x < 1.6:
                k += -d * (1 - x * x) + 0.25 * d * x**6 if x < 1 else 0.25 * d * math.exp(-(((x - 1) / 0.22) ** 2))
                if x < 0.85:
                    mask = max(mask, 1 - x / 0.85)
        return k, mask

    return surf, squash


def dense_rock(name, surf, squash):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
    col = bm.loops.layers.color.new("Col")
    masks = {}
    for v in bm.verts:
        n = v.co.normalized()
        k, m = surf(n)
        v.co = Vector((n.x * k * squash.x, n.y * k * squash.y, n.z * k * squash.z))
        masks[v.index] = m
    for f in bm.faces:
        for l in f.loops:
            m = masks[l.vert.index]
            l[col] = (m, m, m, 1.0)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    return ob


def low_rock(name, dense, target_tris, tile_idx):
    me = dense.data.copy()
    me.name = name
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    mod = ob.modifiers.new("dec", "DECIMATE")
    mod.ratio = target_tris / len(me.polygons)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier="dec")
    # triangula para contar y exportar lo mismo que se cuenta
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if ob.data.color_attributes:
        for a in list(ob.data.color_attributes):
            ob.data.color_attributes.remove(a)
    for p in ob.data.polygons:
        p.use_smooth = True
    # UV: proyección inteligente y luego a su casilla del atlas (con margen)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(89), island_margin=0.02, area_weight=1.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    cx, cy = tile_idx % COLS, tile_idx // COLS
    pad = 3 / TILE
    for loop_uv in ob.data.uv_layers.active.data:
        u, v = loop_uv.uv
        loop_uv.uv = ((cx + pad + u * (1 - 2 * pad)) / COLS, 1 - (cy + 1 - pad - v * (1 - 2 * pad)) / ROWS)
    return ob


# ---------- materiales de horneado ----------
def dense_material():
    """Albedo gris-pardo: ruido de dos escalas + suelo de cráter más oscuro (atributo Col)."""
    m = bpy.data.materials.new("rock_dense")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 6.0
    nz.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.075, 0.064, 0.055, 1)  # pardo oscuro
    ramp.color_ramp.elements[1].color = (0.26, 0.245, 0.225, 1)  # gris cálido
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    nt.links.new(attr.outputs["Color"], mix.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"])
    mix.inputs["B"].default_value = (0.45, 0.43, 0.41, 1)
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.95
    return m


def bake_material(img):
    m = bpy.data.materials.new("rock_bake")
    m.use_nodes = True
    node = m.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = img
    m.node_tree.nodes.active = node
    return m


def bake(low, dense, kind, img):
    low.data.materials.clear()
    low.data.materials.append(bake_material(img))
    bpy.ops.object.select_all(action="DESELECT")
    dense.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    if kind == "NORMAL":
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.06, use_clear=False, margin=4)
    else:
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, cage_extrusion=0.06, use_clear=False, margin=4)


def save(img, name):
    img.filepath_raw = os.path.join(OUT, f"{name}.png")
    img.file_format = "PNG"
    img.save()
    # RGBA de 8 bits, fila 0 arriba (Blender guarda de abajo hacia arriba)
    px = list(img.pixels)
    rows = []
    for y in range(H - 1, -1, -1):
        row = px[y * W * 4 : (y + 1) * W * 4]
        rows.append(bytes(max(0, min(255, round(c * 255))) for c in row))
    with open(os.path.join(OUT, f"{name}.rgba"), "wb") as f:
        f.write(b"".join(rows))


albedo = bpy.data.images.new("albedo", W, H, alpha=True)
albedo.colorspace_settings.name = "sRGB"
albedo.generated_color = (0.16, 0.15, 0.14, 1)
normal = bpy.data.images.new("normal", W, H, alpha=True)
normal.colorspace_settings.name = "Non-Color"
normal.generated_color = (0.5, 0.5, 1.0, 1)

mat_dense = dense_material()
meta = {"seed": SEED, "tile": TILE, "atlas": [W, H], "cols": COLS, "rocks": []}
lows = []
for i in range(VARIANTS):
    rng = random.Random(SEED * 1000 + i)
    surf, squash = make_surface(rng)
    dense = dense_rock(f"dense_{i}", surf, squash)
    dense.data.materials.append(mat_dense)
    target = rng.randint(300, 800)
    low = low_rock(f"rock_{i}", dense, target, i)
    bake(low, dense, "DIFFUSE", albedo)
    bake(low, dense, "NORMAL", normal)
    tris = len(low.data.polygons)
    meta["rocks"].append({"name": low.name, "tris": tris, "tile": i})
    print(f"rock_{i}: {tris} triángulos (objetivo {target})")
    bpy.data.objects.remove(dense, do_unlink=True)
    lows.append(low)

save(albedo, "albedo")
save(normal, "normal")

for low in lows:
    low.data.materials.clear()
bpy.ops.object.select_all(action="DESELECT")
for low in lows:
    low.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "rocks.glb"),
    export_format="GLB",
    use_selection=True,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_materials="NONE",
    export_yup=True,
)
with open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2)
print("listo:", OUT)
