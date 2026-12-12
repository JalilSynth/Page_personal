"""
Osito polar de «Academia Polar» (academia ficticia, sitio de muestra), modelado por código para el hero 3D.

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup \\
        -P tools/blender/academia-polar-oso.py -- --out referencias/academia-polar/oso-v1 [--samples 48] [--no-render]

Proporciones de peluche: cabeza grande, orejas redondas, ojos brillantes con dos destellos, nariz chica oscura, cuerpo
rechoncho sentado, bufanda violeta con franjas amarillas y birrete (guiño a la marca). Las piezas que se mueven en la
página van en mallas aparte (sin huesos): la cabeza con sus rasgos y el birrete, el brazo que saluda y cada ojo (el
parpadeo los aplasta). Los pivotes son los de src/lib/academia-polar-oso.ts (si cambias uno, cambia el otro).

Salida en --out:
- model.glb: 8 mallas con color de vértice (UV solo en las que llevan textura) (tintes: hocico y panza crema, orejas y mejillas rosas, cojinetes),
  sin materiales: cuerpo, cabeza, brazo (pelo), ojo_i, ojo_d, rasgos (brillantes), bufanda, birrete (tela).
- pelo.png + pelo-n.png: textura de pelo repetible (mechones cortos que caen) y su mapa de normales (glTF/OpenGL,
  +Y = +V), calculadas con numpy (semilla fija: salen idénticas en cada corrida).
- poster.png: render con Cycles (fondo transparente) con la misma cámara que la escena 3D; la sombra de contacto la pone
  tools/blender/academia-polar-oso.mjs al convertirlo a AVIF/WebP.
- preview-saludo.png: render de revisión con el brazo arriba (no lo usa el sitio).

Unidades: 1 ≈ 25 cm; el oso sentado mide ~2.7 con el birrete. Se modela en coordenadas de three.js (y arriba, frente
+z) y b() las pasa a Blender (z arriba, frente −y); el exportador las regresa.
"""
import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="referencias/academia-polar/oso-v1")
ap.add_argument("--samples", type=int, default=48)
ap.add_argument("--tex", type=int, default=512)
ap.add_argument("--no-render", action="store_true")
a = ap.parse_args(argv)
a.out = os.path.abspath(a.out)
os.makedirs(a.out, exist_ok=True)
rng = np.random.default_rng(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def b(p):
    """three.js (x, y arriba, z al frente) → Blender (x, −z, y)."""
    return Vector((p[0], -p[2], p[1]))


# ---------------------------------------------------------------- pivotes y cámara (= src/lib/academia-polar-oso.ts)
PIV_CABEZA = (0.0, 1.22, 0.02)
PIV_BRAZO = (0.5, 1.06, 0.08)
OJO_I = (-0.215, 1.78, 0.54)
OJO_D = (0.215, 1.78, 0.54)
CAM = dict(pos=(0.0, 1.38, 6.4), target=(0.0, 1.22, 0.0), fov=28.0, w=600, h=720)

# Colores (sRGB) de la marca y del pelo
PELO = (1.0, 0.985, 0.955)
CREMA = (1.0, 0.94, 0.85)
ROSA = (1.0, 0.74, 0.8)
COJIN = (0.62, 0.5, 0.58)
TINTA = (0.102, 0.078, 0.275)  # #1a1446
VIOLETA = (0.357, 0.18, 0.878)  # #5b2ee0
AMARILLO = (1.0, 0.824, 0.247)  # #ffd23f
OJO = (0.05, 0.045, 0.1)
BLANCO = (1.0, 1.0, 1.0)


# ---------------------------------------------------------------- utilidades de malla
def esfera(bm, centro, radios, seg=32, anillos=16, rot=None):
    """Elipsoide en coordenadas de three.js."""
    m = Matrix.Translation(b(centro))
    if rot:
        m = m @ rot
    m = m @ Matrix.Diagonal((radios[0], radios[2], radios[1], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=anillos, radius=1.0, matrix=m, calc_uvs=False)


def objeto(nombre, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    scene.collection.objects.link(ob)
    return ob


def activar(ob):
    for o in scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def peluche(ob, voxel=0.022, caras=3600, suavizado=6):
    """Une las piezas como un peluche (remallado por vóxeles), lo suaviza y lo baja a ~`caras` triángulos."""
    activar(ob)
    r = ob.modifiers.new("remesh", "REMESH")
    r.mode = "VOXEL"
    r.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier=r.name)
    s = ob.modifiers.new("suave", "SMOOTH")
    s.factor = 0.6
    s.iterations = suavizado
    bpy.ops.object.modifier_apply(modifier=s.name)
    d = ob.modifiers.new("dec", "DECIMATE")
    d.ratio = min(1.0, caras / max(1, len(ob.data.polygons) * 2))
    bpy.ops.object.modifier_apply(modifier=d.name)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")


def uv_proyectar(ob):
    activar(ob)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")


def suave(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def pintar(ob, fn):
    """Color de vértice (sRGB) según la posición en coordenadas de three.js (fn recibe también el índice)."""
    me = ob.data
    attr = me.color_attributes.new("Col", "BYTE_COLOR", "POINT")
    for i, v in enumerate(me.vertices):
        w = ob.matrix_world @ v.co
        c = fn((w.x, w.z, -w.y), i) if fn.__code__.co_varnames[1:2] == ("i",) else fn((w.x, w.z, -w.y))
        attr.data[i].color_srgb = (*c, 1.0)
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = 0


def mezcla(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(c1, c2))


def suavizar(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def dist_elip(p, c, r):
    return math.sqrt(sum(((p[k] - c[k]) / r[k]) ** 2 for k in range(3)))


# ---------------------------------------------------------------- cuerpo (panza, patas, brazo izquierdo en reposo)
bm = bmesh.new()
esfera(bm, (0, 0.72, 0), (0.66, 0.74, 0.6), 40, 20)  # cuerpo rechoncho
esfera(bm, (-0.33, 0.2, 0.36), (0.24, 0.2, 0.3), 24, 12)  # pata trasera izq. (planta al frente)
esfera(bm, (0.33, 0.2, 0.36), (0.24, 0.2, 0.3), 24, 12)
esfera(bm, (-0.54, 0.74, 0.3), (0.17, 0.34, 0.17), 20, 10, Matrix.Rotation(math.radians(-14), 4, "Y") @ Matrix.Rotation(math.radians(20), 4, "X"))  # brazo izq.
esfera(bm, (-0.52, 0.46, 0.46), (0.17, 0.15, 0.17), 20, 10)  # mano izq., sobre la pata
cuerpo = objeto("cuerpo", bm)
peluche(cuerpo, caras=2400)


def color_cuerpo(p):
    c = PELO
    c = mezcla(c, CREMA, 1 - suavizar((dist_elip(p, (0, 0.62, 0.5), (0.4, 0.46, 0.3)) - 0.75) / 0.35))  # panza
    for sx in (-1, 1):
        # Cojinetes de la planta: uno grande y tres deditos.
        if p[2] > 0.5:
            d = dist_elip(p, (sx * 0.33, 0.17, 0.66), (0.12, 0.1, 0.2))
            c = mezcla(c, COJIN, 1 - suavizar((d - 0.8) / 0.25))
            for k in (-1, 0, 1):
                d = dist_elip(p, (sx * 0.33 + k * 0.1, 0.33 - abs(k) * 0.03, 0.62), (0.045, 0.045, 0.2))
                c = mezcla(c, COJIN, 1 - suavizar((d - 0.8) / 0.3))
    return c


pintar(cuerpo, color_cuerpo)

# ---------------------------------------------------------------- brazo derecho (el que saluda): reposo, colgando
bm = bmesh.new()
esfera(bm, (0.54, 0.76, 0.3), (0.17, 0.34, 0.17), 20, 10, Matrix.Rotation(math.radians(14), 4, "Y") @ Matrix.Rotation(math.radians(20), 4, "X"))
esfera(bm, (0.53, 0.47, 0.46), (0.18, 0.16, 0.18), 20, 10)
brazo = objeto("brazo", bm)
peluche(brazo, caras=900, suavizado=4)
pintar(brazo, lambda p: mezcla(PELO, COJIN, 1 - suavizar((dist_elip(p, (0.55, 0.42, 0.62), (0.09, 0.08, 0.2)) - 0.8) / 0.3)))

# ---------------------------------------------------------------- cabeza (con orejas y hocico)
bm = bmesh.new()
esfera(bm, (0, 1.72, 0.04), (0.66, 0.58, 0.56), 48, 24)
for sx in (-1, 1):
    esfera(bm, (sx * 0.47, 2.2, -0.02), (0.2, 0.2, 0.13), 20, 10)
esfera(bm, (0, 1.56, 0.44), (0.27, 0.19, 0.2), 28, 14)  # hocico
cabeza = objeto("cabeza", bm)
peluche(cabeza, voxel=0.018, caras=3200)


def color_cabeza(p):
    c = PELO
    c = mezcla(c, CREMA, 1 - suavizar((dist_elip(p, (0, 1.55, 0.5), (0.3, 0.22, 0.25)) - 0.85) / 0.3))
    for sx in (-1, 1):
        if p[2] > 0.02:  # interior de la oreja (cara del frente)
            d = dist_elip(p, (sx * 0.47, 2.2, 0.1), (0.11, 0.11, 0.12))
            c = mezcla(c, ROSA, 1 - suavizar((d - 0.7) / 0.35))
        d = dist_elip(p, (sx * 0.39, 1.58, 0.42), (0.11, 0.08, 0.2))  # mejillas
        c = mezcla(c, ROSA, 0.75 * (1 - suavizar((d - 0.4) / 0.7)))
    return c


pintar(cabeza, color_cabeza)

# ---------------------------------------------------------------- ojos (cada uno con dos destellos)
ojos = []
for nombre, c0 in (("ojo_i", OJO_I), ("ojo_d", OJO_D)):
    bm = bmesh.new()
    esfera(bm, c0, (0.1, 0.125, 0.06), 24, 12)
    n_ojo = len(bm.verts)
    sx = 1 if c0[0] > 0 else -1
    esfera(bm, (c0[0] - sx * 0.03, c0[1] + 0.04, c0[2] + 0.05), (0.034, 0.034, 0.018), 12, 6)  # destello grande
    esfera(bm, (c0[0] + sx * 0.03, c0[1] - 0.045, c0[2] + 0.052), (0.016, 0.016, 0.01), 10, 5)  # destello chico
    ob = objeto(nombre, bm)
    suave(ob)
    pintar(ob, lambda p, i, n=n_ojo: BLANCO if i >= n else OJO)
    ojos.append(ob)

# ---------------------------------------------------------------- rasgos: nariz y boquita
bm = bmesh.new()
esfera(bm, (0, 1.64, 0.63), (0.1, 0.065, 0.07), 24, 12)
# Boquita en «w»: un tubo fino que sigue dos arcos bajo la nariz.
pts = []
for k in range(41):
    t = k / 40
    x = (t - 0.5) * 0.22
    y = 1.52 - 0.035 * math.sin(math.pi * ((abs(x) / 0.11) % 1.0)) + 0.012
    z = 0.635 - 2.2 * x * x
    pts.append((x, y, z))
for i in range(len(pts) - 1):
    mid = (Vector(pts[i]) + Vector(pts[i + 1])) / 2
    esfera(bm, tuple(mid), (0.013, 0.013, 0.013), 8, 4)
esfera(bm, (0, 1.565, 0.625), (0.012, 0.045, 0.012), 8, 4)  # rayita de la nariz a la boca
rasgos = objeto("rasgos", bm)
suave(rasgos)
pintar(rasgos, lambda p: OJO)

# ---------------------------------------------------------------- bufanda violeta con franjas amarillas
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=0.6, radius2=0.52, depth=0.2,
                      matrix=Matrix.Translation(b((0, 1.2, 0.0))))
# Engrosa el anillo con un toro achatado (el cono da el perfil, el toro el volumen)
bm2 = bmesh.new()
bmesh.ops.create_uvsphere(bm2, u_segments=40, v_segments=12, radius=1.0,
                          matrix=Matrix.Translation(b((0, 1.2, 0.02))) @ Matrix.Diagonal((0.62, 0.58, 0.12, 1)))
bm.free()
bm = bm2
# Punta que cuelga al frente, un poco de lado
for k in range(6):
    t = k / 5
    esfera(bm, (0.22 + 0.04 * t, 1.08 - 0.34 * t, 0.5 + 0.05 * t), (0.11, 0.08, 0.05), 16, 8)
bufanda = objeto("bufanda", bm)
peluche(bufanda, voxel=0.016, caras=1500, suavizado=3)


def color_bufanda(p):
    if p[1] < 1.05 and p[2] > 0.3:  # punta: franjas a lo largo
        return AMARILLO if int((1.1 - p[1]) / 0.09) % 2 == 1 else VIOLETA
    return VIOLETA


pintar(bufanda, color_bufanda)

# ---------------------------------------------------------------- birrete (tinta) con borla amarilla
bm = bmesh.new()
inc = Matrix.Translation(b((0.06, 2.3, -0.02))) @ Matrix.Rotation(math.radians(-10), 4, "Y") @ Matrix.Rotation(math.radians(-6), 4, "X")
bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.3, radius2=0.33, depth=0.16, matrix=inc @ Matrix.Translation((0, 0, -0.02)))
bmesh.ops.create_cube(bm, size=1.0, matrix=inc @ Matrix.Translation((0, 0, 0.08)) @ Matrix.Rotation(math.radians(45), 4, "Z") @ Matrix.Diagonal((0.62, 0.62, 0.04, 1)))
bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=0.035, matrix=inc @ Matrix.Translation((0, 0, 0.11)))
# Cordón y borla hacia el lado derecho
n_birrete = len(bm.verts)
for k in range(8):
    t = k / 7
    q = inc @ Vector((0.0 + 0.36 * t, -0.0 - 0.06 * t, 0.11 - 0.02 * t))
    bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=4, radius=0.016, matrix=Matrix.Translation(q))
for k in range(6):  # el cordón baja por la orilla
    q = inc @ Vector((0.37, -0.06, 0.09 - 0.03 * k))
    bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=4, radius=0.016, matrix=Matrix.Translation(q))
borla = inc @ Vector((0.37, -0.06, -0.15))
bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.07, radius2=0.03, depth=0.2, matrix=Matrix.Translation(borla))
birrete = objeto("birrete", bm)
suave(birrete)
pintar(birrete, lambda p, i: AMARILLO if i >= n_birrete else TINTA)

for ob in (cuerpo, brazo, cabeza, bufanda, birrete):
    suave(ob)
    uv_proyectar(ob)

# ---------------------------------------------------------------- textura de pelo (numpy, repetible)
S = a.tex


def blur(img, sigma):
    """Desenfoque gaussiano periódico (FFT): la textura sigue siendo repetible."""
    fy = np.fft.fftfreq(img.shape[0])[:, None]
    fx = np.fft.fftfreq(img.shape[1])[None, :]
    k = np.exp(-2 * (math.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(img) * k))


alto = np.zeros((S, S), np.float64)
N = int(S * S / 22)
x0 = rng.uniform(0, S, N)
y0 = rng.uniform(0, S, N)
ang = math.pi / 2 + rng.normal(0, 0.35, N)  # los mechones caen (hacia +v en la imagen)
largo = rng.uniform(5, 13, N) * S / 512
pasos = 14
for k in range(pasos):
    t = k / (pasos - 1)
    xs = np.mod(np.round(x0 + np.cos(ang) * largo * t), S).astype(int)
    ys = np.mod(np.round(y0 + np.sin(ang) * largo * t + 2.0 * t * t * np.sin(ang * 3)), S).astype(int)
    np.add.at(alto, (ys, xs), 1.0 - 0.7 * t)
alto = blur(alto, 0.9)  # mechones
grumos = blur(rng.random((S, S)), S / 40)  # mechones que se juntan en grumos suaves
grumos = (grumos - grumos.min()) / (np.ptp(grumos) + 1e-9)
alto = (alto - alto.min()) / (np.ptp(alto) + 1e-9)
alto = 0.75 * alto + 0.25 * grumos

alb = 0.8 + 0.2 * (0.6 * alto + 0.4 * grumos)
albedo = np.clip(np.stack([alb, alb * 0.995, alb * 0.985], -1), 0, 1)

fuerza = 2.2
dx = (np.roll(alto, -1, 1) - np.roll(alto, 1, 1)) * 0.5 * fuerza
dy = (np.roll(alto, -1, 0) - np.roll(alto, 1, 0)) * 0.5 * fuerza
n = np.stack([-dx, dy, np.ones_like(alto)], -1)  # fila 0 arriba en la imagen; +Y = +V (OpenGL)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
normal = n * 0.5 + 0.5


def guardar(nombre, rgb, lineal=False):
    img = bpy.data.images.new(nombre, S, S, alpha=False, float_buffer=False)
    if lineal:
        img.colorspace_settings.name = "Non-Color"
    px = np.concatenate([rgb[::-1], np.ones((S, S, 1))], -1).astype(np.float32)  # Blender: fila 0 abajo
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = os.path.join(a.out, nombre + ".png")
    img.file_format = "PNG"
    img.save()
    return img


img_alb = guardar("pelo", albedo)
img_nor = guardar("pelo-n", normal, lineal=True)

# ---------------------------------------------------------------- exportar
for o in scene.objects:
    o.select_set(o.type == "MESH")
bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, "model.glb"), export_format="GLB", use_selection=True,
                          export_materials="NONE", export_yup=True, export_apply=True,
                          export_vertex_color="ACTIVE", export_normals=True, export_texcoords=True)
tris = sum(len(o.data.polygons) for o in scene.objects if o.type == "MESH")
print(f"oso: model.glb ({tris} caras) y texturas en {a.out}")

if a.no_render:
    sys.exit(0)

# ---------------------------------------------------------------- render del póster (Cycles, mismo encuadre que la escena)


def material(nombre, rough, pelo=False, sss=0.0, sheen=0.0, repetir=None, relieve=1.2, albedo=True):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = rough
    col = nt.nodes.new("ShaderNodeVertexColor")
    col.layer_name = "Col"
    base = col.outputs["Color"]
    if pelo:
        uv = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (repetir or REPETIR, repetir or REPETIR, 1)
        nt.links.new(uv.outputs["UV"], mp.inputs["Vector"])
        ta = nt.nodes.new("ShaderNodeTexImage")
        ta.image = img_alb
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img_nor
        nt.links.new(mp.outputs["Vector"], ta.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], tn.inputs["Vector"])
        mul = nt.nodes.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs["Factor"].default_value = 1.0 if albedo else 0.0
        nt.links.new(base, mul.inputs["A"])
        nt.links.new(ta.outputs["Color"], mul.inputs["B"])
        base = mul.outputs["Result"]
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = relieve
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(base, bsdf.inputs["Base Color"])
    if sss:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (0.6, 0.35, 0.25)
        bsdf.inputs["Subsurface Scale"].default_value = 0.05
    if sheen:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    return m


REPETIR = 4.0  # = REPETIR_PELO en src/lib/academia-polar-oso.ts
REPETIR_TELA = 9.0  # = REPETIR_TELA (la bufanda y el birrete usan el relieve del pelo más fino, como tejido)
m_pelo = material("pelo", 0.78, pelo=True, sss=0.25, sheen=0.35)
m_brillo = material("brillo", 0.12)
m_tela = material("tela", 0.85, pelo=True, sheen=0.1, repetir=REPETIR_TELA, relieve=0.6, albedo=False)
for ob in (cuerpo, brazo, cabeza):
    ob.data.materials.append(m_pelo)
for ob in (*ojos, rasgos):
    ob.data.materials.append(m_brillo)
for ob in (bufanda, birrete):
    ob.data.materials.append(m_tela)

# Sin piso: la sombra de contacto se agrega al convertir el póster (academia-polar-oso.mjs), la misma elipse que
# pinta la escena 3D, así no hay sombras largas que no coincidan.
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.sensor_fit = "VERTICAL"
cam.data.angle = math.radians(CAM["fov"])
cam.location = b(CAM["pos"])
cam.rotation_euler = (b(CAM["target"]) - b(CAM["pos"])).to_track_quat("-Z", "Y").to_euler()


def luz(nombre, tipo, energia, pos, color=(1, 1, 1), size=2.0):
    li = bpy.data.lights.new(nombre, tipo)
    li.energy = energia
    li.color = color
    if tipo == "AREA":
        li.size = size
    ob = bpy.data.objects.new(nombre, li)
    ob.location = b(pos)
    ob.rotation_euler = (b((0, 1.2, 0)) - b(pos)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)


# Misma dirección que la escena 3D: principal arriba-izquierda-frente, contraluz lila atrás-derecha, cielo suave.
luz("principal", "AREA", 650, (-3, 5, 4), (1.0, 0.96, 0.9), 3.0)
luz("contra", "AREA", 700, (3.2, 3.0, -4), (0.8, 0.74, 1.0), 2.5)
luz("relleno", "AREA", 120, (3.5, 1.2, 3.5), (0.9, 0.93, 1.0), 4.0)
world = bpy.data.worlds.new("w")
world.use_nodes = True
next(nd for nd in world.node_tree.nodes if nd.type == "BACKGROUND").inputs["Color"].default_value = (0.62, 0.66, 0.85, 1)
next(nd for nd in world.node_tree.nodes if nd.type == "BACKGROUND").inputs["Strength"].default_value = 0.35
scene.world = world
scene.render.engine = "CYCLES"
scene.cycles.samples = a.samples
scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dev in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dev
            prefs.get_devices()
            if any(d.type == dev for d in prefs.devices):
                for d in prefs.devices:
                    d.use = True
                scene.cycles.device = "GPU"
                break
        except TypeError:
            continue
except Exception:
    scene.cycles.device = "CPU"
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.resolution_x, scene.render.resolution_y = int(CAM["w"] * 1.5), int(CAM["h"] * 1.5)
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

scene.render.filepath = os.path.join(a.out, "poster.png")
bpy.ops.render.render(write_still=True)

# Revisión: el brazo arriba (pose del saludo), girando alrededor del hombro sobre el eje del frente (z de three).
brazo.matrix_world = Matrix.Translation(b(PIV_BRAZO)) @ Matrix.Rotation(math.radians(140), 4, b((0, 0, 1))) @ Matrix.Translation(-b(PIV_BRAZO))
scene.render.filepath = os.path.join(a.out, "preview-saludo.png")
bpy.ops.render.render(write_still=True)
print("oso: poster.png y preview-saludo.png")
