"""
Clínica Alba (sitio de muestra): la fachada de la portada y los tres espacios (recepción, consultorio y sala de
espera) modelados en Blender, a escala real (metros). Los espacios son cortes de maqueta (piso y dos muros, sin techo),
como el recorrido 3D de la página. Solo capturas: estos no llevan visor (no son productos).

    python tools/blender/clinica-alba.py -- --out referencias/clinica-alba/v1 --no-bake [--only fachada,...]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import muestras3d as M  # noqa: E402

a = M.args({"out": "referencias/clinica-alba/v1", "samples": 64, "width": 1040, "height": 680})


def C():
    return dict(
        wall=M.mat("muro", "#f3f1ec", 0.85, var=0.03, vscale=2, bump=0.05, bscale=40),
        wall2=M.mat("muro-acento", "#d7ebe7", 0.85, var=0.03, vscale=2),
        teal=M.mat("teal", "#14727a", 0.55, var=0.06, vscale=10),
        teal_soft=M.mat("tapiz", "#3f8e8f", 0.85, var=0.1, vscale=60, bump=0.3, bscale=300, bdist=0.002),
        floor=M.mat("piso", "#c9b49a", 0.45, var=0.25, stripes=(9, "X", 0.65), vscale=2, coat=0.15),
        tile=M.mat("loseta", "#e8e4dc", 0.35, var=0.05, vscale=1),
        wood=M.mat("madera", "#b48a5e", 0.5, var=0.25, stripes=(14, "X", 0.6), coat=0.2),
        white=M.mat("blanco", "#f8f8f6", 0.35),
        steel=M.mat("acero", "#b9bcbf", 0.3, metal=1.0),
        dark=M.mat("gris-oscuro", "#2c3133", 0.45),
        glass=M.mat("vidrio", "#7fa4a8", 0.04, metal=0.3),
        pot=M.mat("maceta", "#e2ddd3", 0.6, var=0.05),
        leaf=M.mat("hoja", "#3f6b3a", 0.55, var=0.35, vscale=20, color2="#2c4d29", sss=0.1),
        soil=M.mat("tierra", "#3b2a1e", 0.95),
        paper=M.mat("papel", "#fbfaf6", 0.8),
        screen=M.mat("pantalla", "#1b2426", 0.15),
        conc=M.mat("concreto", "#cfcac1", 0.85, var=0.1, vscale=1, bump=0.15, bscale=12),
        grass=M.mat("pasto", "#6a8a45", 0.95, var=0.35, vscale=0.5, color2="#4c6a30", bump=0.5, bscale=25),
        asph=M.mat("asfalto", "#4a4b4d", 0.85, var=0.1, vscale=0.3),
        cushion=M.mat("cojin", "#e9dfcf", 0.85, var=0.08, vscale=50, bump=0.2, bscale=200, bdist=0.002),
        trunk=M.mat("tronco", "#5a4634", 0.9, var=0.2),
    )


def plant(c, x, y, h=1.1, seed=0, r=0.22):
    """Maceta con planta de hojas largas (tipo sansevieria / costilla de Adán)."""
    obs = [M.lathe(f"mac{seed}", [(0, 0), (r * 0.8, 0), (r, r * 1.6), (r * 1.04, r * 1.65), (r * 0.95, r * 1.65), (0, r * 1.5)], c["pot"], loc=(x, y, 0), segs=40)]
    obs.append(M.cyl(f"tierra{seed}", r * 0.93, 0.01, (x, y, r * 1.5), c["soil"], segs=32))
    rng = np.random.default_rng(seed)
    for k in range(14):
        ang = rng.uniform(0, 6.28)
        tilt = rng.uniform(0.15, 0.6)
        L = h * rng.uniform(0.55, 1.0)
        z0 = r * 1.5
        tip = (x + math.cos(ang) * math.sin(tilt) * L, y + math.sin(ang) * math.sin(tilt) * L, z0 + math.cos(tilt) * L)
        mid = (x + math.cos(ang) * math.sin(tilt) * L * 0.4, y + math.sin(ang) * math.sin(tilt) * L * 0.4, z0 + math.cos(tilt) * L * 0.55)
        lf = M.sphere(f"hoja{seed}-{k}", 0.5, (0, 0, 0), c["leaf"], scale=(0.08, 0.02, 0.5), subd=2)
        lf.location = mid
        lf.scale = (L * 0.18, L * 0.04, L)
        lf.rotation_euler = (0, tilt, ang)
        obs.append(lf)
    return obs


def chair(c, x, y, rot=0.0, seat=None, name="silla"):
    """Silla que mira hacia +Y local (respaldo en −Y): con rot=π queda de espaldas al muro del fondo (+Y)."""
    seat = seat or c["teal_soft"]
    obs = []
    ca, sa = math.cos(rot), math.sin(rot)

    def R(u, v):
        return (x + u * ca - v * sa, y + u * sa + v * ca)

    for u, v in ((-0.22, -0.2), (0.22, -0.2), (-0.22, 0.2), (0.22, 0.2)):
        px, py = R(u, v)
        obs.append(M.cyl(f"{name}-pata{u}{v}", 0.015, 0.44, (px, py, 0), c["steel"], segs=8))
    obs.append(M.box(f"{name}-asiento", (0.52, 0.5, 0.08), (*R(0, 0), 0.44), seat, bevel=0.025, rot=rot))
    obs.append(M.box(f"{name}-respaldo", (0.52, 0.07, 0.42), (*R(0, -0.24), 0.52), seat, bevel=0.025, rot=rot))
    return obs


def room(c, w, d, h=2.7, wall2=None):
    """Corte de maqueta: piso con zoclo, muro del fondo (+Y) y muro izquierdo (−X), con canto visible."""
    obs = [M.box("losa", (w + 0.3, d + 0.3, 0.2), (0, 0, -0.2), c["conc"])]
    obs.append(M.box("piso", (w, d, 0.012), (0, 0, 0.0), c["floor"]))  # encima de la losa (caras coplanares salen negras)
    obs.append(M.box("muro-fondo", (w + 0.3, 0.15, h), (0, d / 2 + 0.075, 0), wall2 or c["wall"]))
    return obs


def left_wall(c, w, d, h=2.7, win=None):
    """Muro izquierdo con hueco de ventana win=(y, ancho, z, alto)."""
    x = -w / 2 - 0.075
    if not win:
        return [M.box("muro-izq", (0.15, d, h), (x, 0, 0), c["wall"])]
    y, ww, z, hh = win
    y0, y1 = y - ww / 2, y + ww / 2
    return [
        M.box("muro-izq-a", (0.15, y0 + d / 2, h), (x, (-d / 2 + y0) / 2, 0), c["wall"]),
        M.box("muro-izq-b", (0.15, d / 2 - y1, h), (x, (y1 + d / 2) / 2, 0), c["wall"]),
        M.box("muro-izq-c", (0.15, ww, z), (x, y, 0), c["wall"]),
        M.box("muro-izq-d", (0.15, ww, h - z - hh), (x, y, z + hh), c["wall"]),
    ]


def _unused():
    obs = []
    obs.append(M.box("zoclo", (w, 0.02, 0.08), (0, d / 2 - 0.01, 0), c["white"]))
    return obs


def window_left(c, y, w, z=0.9, h=1.4, d=0.15, x=None):
    obs = [M.box("vent-vidrio", (0.02, w, h), (x, y, z), c["glass"])]
    for dy in (-w / 2, 0, w / 2):
        obs.append(M.box(f"vent-m{dy}", (0.17, 0.05, h), (x, y + dy, z), c["white"]))
    for dz in (0, h):
        obs.append(M.box(f"vent-t{dz}", (0.17, w + 0.05, 0.05), (x, y, z + dz - 0.025), c["white"]))
    return obs


def recepcion(c):
    w, d = 5.2, 4.2
    obs = room(c, w, d, wall2=c["wall2"]) + left_wall(c, w, d, win=(-0.3, 2.0, 0.9, 1.4))
    obs += window_left(c, -0.3, 2.0, x=-w / 2 - 0.075)
    # mostrador en L: frente de madera, cubierta blanca
    obs.append(M.box("most-frente", (2.6, 0.5, 1.05), (0.6, 0.6, 0), c["wood"], bevel=0.01))
    obs.append(M.box("most-lado", (0.5, 1.2, 1.05), (1.65, 1.45, 0), c["wood"], bevel=0.01))
    obs.append(M.box("most-cubierta", (2.75, 0.6, 0.04), (0.6, 0.6, 1.05), c["white"], bevel=0.008))
    obs.append(M.box("most-escritorio", (2.4, 0.7, 0.03), (0.6, 1.15, 0.74), c["white"]))
    obs.append(M.box("monitor", (0.55, 0.03, 0.34), (0.3, 1.25, 0.92), c["screen"], bevel=0.005))
    obs.append(M.cyl("monitor-pie", 0.012, 0.15, (0.3, 1.27, 0.77), c["steel"], segs=8))
    obs += chair(c, 0.9, 1.75, rot=math.pi, seat=c["dark"], name="silla-rec")
    # letrero con la cruz en el muro del fondo
    obs.append(M.box("cruz-v", (0.16, 0.03, 0.5), (0.6, d / 2 - 0.02, 1.7), c["teal"]))
    obs.append(M.box("cruz-h", (0.5, 0.03, 0.16), (0.6, d / 2 - 0.02, 1.87), c["teal"]))
    obs.append(M.box("banca", (1.6, 0.45, 0.06), (-1.6, -1.2, 0.42), c["wood"], bevel=0.01))
    for xx in (-2.25, -0.95):
        obs.append(M.box(f"banca-p{xx}", (0.06, 0.4, 0.42), (xx, -1.2, 0), c["steel"]))
    obs.append(M.box("tapete", (1.8, 1.2, 0.012), (-1.4, -1.0, 0.012), c["cushion"], bevel=0.004))
    obs += plant(c, -2.1, 1.5, 1.2, seed=1)
    obs += plant(c, 2.2, -1.4, 0.9, seed=2, r=0.18)
    return obs


def consultorio(c):
    w, d = 4.6, 4.0
    obs = room(c, w, d) + left_wall(c, w, d, win=(0.4, 1.6, 0.9, 1.4))
    obs += window_left(c, 0.4, 1.6, x=-w / 2 - 0.075)
    obs.append(M.box("escritorio", (1.5, 0.75, 0.04), (-0.9, 0.9, 0.74), c["wood"], bevel=0.008))
    for xx in (-1.6, -0.2):
        obs.append(M.box(f"esc-pata{xx}", (0.05, 0.7, 0.74), (xx, 0.9, 0), c["white"]))
    obs.append(M.box("laptop", (0.34, 0.24, 0.015), (-0.9, 0.85, 0.78), c["steel"], bevel=0.004))
    obs.append(M.box("pantalla", (0.34, 0.012, 0.23), (-0.9, 0.98, 0.79), c["screen"], bevel=0.003))
    obs.append(M.box("hojas", (0.22, 0.3, 0.01), (-0.45, 0.8, 0.78), c["paper"], rot=0.2))
    obs += chair(c, -0.9, 1.6, rot=math.pi, seat=c["dark"], name="silla-dr")
    obs += chair(c, -1.25, 0.1, rot=0.15, name="silla-p1")
    obs += chair(c, -0.45, 0.1, rot=-0.15, name="silla-p2")
    # camilla: base blanca, colchoneta teal y papel
    obs.append(M.box("camilla-base", (0.7, 1.9, 0.6), (1.5, 0.6, 0), c["white"], bevel=0.02))
    obs.append(M.box("camilla-colchon", (0.7, 1.4, 0.1), (1.5, 0.35, 0.6), c["teal_soft"], bevel=0.03))
    resp = M.box("camilla-resp", (0.7, 0.55, 0.1), (0, 0, 0), c["teal_soft"], bevel=0.03)
    resp.location = (1.5, 1.27, 0.65)
    resp.rotation_euler.x = math.radians(-35)
    obs.append(resp)
    obs.append(M.box("camilla-papel", (0.5, 1.3, 0.005), (1.5, 0.35, 0.705), c["paper"]))
    obs.append(M.box("banquito", (0.4, 0.3, 0.2), (0.95, -0.2, 0), c["white"], bevel=0.01))
    # mueble con lavabo
    obs.append(M.box("mueble", (1.4, 0.55, 0.88), (1.4, d / 2 - 0.3, 0), c["white"], bevel=0.01))
    obs.append(M.box("mueble-cub", (1.45, 0.6, 0.04), (1.4, d / 2 - 0.3, 0.88), c["tile"]))
    obs.append(M.box("tarja", (0.4, 0.32, 0.02), (1.7, d / 2 - 0.32, 0.92), c["steel"]))
    obs.append(M.tube("llave", [(1.7, d / 2 - 0.08, 0.92), (1.7, d / 2 - 0.08, 1.1), (1.7, d / 2 - 0.2, 1.12)], 0.012, c["steel"], segs=8))
    obs.append(M.box("gabinete", (1.4, 0.32, 0.7), (1.4, d / 2 - 0.16, 1.5), c["white"], bevel=0.01))
    obs += plant(c, -2.0, -1.5, 0.9, seed=3, r=0.17)
    return obs


def espera(c):
    w, d = 5.2, 4.2
    obs = room(c, w, d, wall2=c["wall2"]) + left_wall(c, w, d, win=(-0.2, 2.4, 0.9, 1.4))
    obs += window_left(c, -0.2, 2.4, x=-w / 2 - 0.075)
    for i in range(4):  # fila de sillas tapizadas contra el muro del fondo
        obs += chair(c, -1.4 + i * 0.62, d / 2 - 0.45, rot=math.pi, name=f"s{i}")
    for i in range(3):  # y otra contra la ventana
        obs += chair(c, -w / 2 + 0.45, -1.3 + i * 0.62, rot=-math.pi / 2, name=f"t{i}")
    obs.append(M.cyl("mesa", 0.4, 0.03, (-0.6, 0.2, 0.42), c["wood"], segs=48))
    obs.append(M.cyl("mesa-pie", 0.04, 0.42, (-0.6, 0.2, 0), c["steel"], segs=12))
    obs.append(M.cyl("mesa-base", 0.25, 0.02, (-0.6, 0.2, 0), c["steel"], segs=32))
    for k in range(3):
        obs.append(M.box(f"revista{k}", (0.22, 0.3, 0.008), (-0.65 + k * 0.05, 0.15 + k * 0.03, 0.45 + k * 0.008), c["paper"] if k != 1 else c["teal"], rot=0.3 * k))
    obs.append(M.cyl("reloj", 0.18, 0.04, (0, 0, 0), c["white"], segs=48, axis="Y"))
    clock = obs[-1]
    clock.location = (1.6, d / 2 - 0.02, 2.0)
    obs.append(M.cyl("reloj-aro", 0.19, 0.03, (1.6, d / 2 - 0.01, 2.0), c["dark"], segs=48, axis="Y", cap=False))
    obs.append(M.box("dispensador", (0.3, 0.3, 1.1), (2.2, d / 2 - 0.3, 0), c["white"], bevel=0.02))
    obs.append(M.cyl("garrafon", 0.13, 0.4, (2.2, d / 2 - 0.3, 1.1), c["glass"], segs=24))
    obs.append(M.box("tapete", (2.0, 1.4, 0.012), (-0.6, 0.2, 0.012), c["cushion"], bevel=0.004))
    for k, xx in enumerate((-1.2, 0.1)):
        obs.append(M.box(f"cuadro{k}", (0.9, 0.03, 0.6), (xx, d / 2 - 0.02, 1.35), c["wood"], bevel=0.01))
        obs.append(M.box(f"lamina{k}", (0.8, 0.035, 0.5), (xx, d / 2 - 0.025, 1.4), c["wall2"] if k else c["teal_soft"]))
    obs += plant(c, 1.5, -1.4, 1.3, seed=4, r=0.24)
    obs += plant(c, -2.1, 1.55, 1.0, seed=5, r=0.2)
    return obs


def fachada(c):
    """Clínica de dos niveles: planta baja de vidrio con acceso, planta alta con celosía de madera, letrero y cruz."""
    obs = [M.box("base", (26, 20, 0.3), (0, 0, -0.3), c["conc"])]
    obs.append(M.box("calle", (26, 6, 0.02), (0, -7, 0), c["asph"]))
    obs.append(M.box("pasto", (6, 7, 0.1), (-8.5, 1.5, 0), c["grass"]))
    obs.append(M.box("pasto2", (5, 7, 0.1), (9.5, 1.5, 0), c["grass"]))
    W, D = 14, 9
    obs.append(M.box("pb", (W, D, 3.4), (0, 3.5, 0), c["wall"]))
    obs.append(M.box("pb-vidrio", (W - 4, 0.1, 2.8), (1, 3.5 - D / 2 - 0.02, 0.1), c["glass"]))
    for i in range(6):
        obs.append(M.box(f"pb-m{i}", (0.08, 0.16, 2.8), (-4 + i * 2, 3.5 - D / 2 - 0.03, 0.1), c["white"]))
    obs.append(M.box("pa", (W + 1, D + 1, 3.6), (0.5, 3.5, 3.4), c["white"]))
    obs.append(M.box("pa-vidrio", (W - 1, 0.1, 2.2), (0.5, 3.5 - D / 2 - 0.52, 4.0), c["glass"]))
    for i in range(26):  # celosía de madera
        obs.append(M.box(f"cel{i}", (0.12, 0.25, 2.6), (-6 + i * 0.5, 3.5 - D / 2 - 0.75, 3.7), c["wood"]))
    obs.append(M.box("marquesina", (5, 2.4, 0.25), (-4, 3.5 - D / 2 - 1.0, 3.1), c["teal"]))
    obs.append(M.box("puerta", (1.8, 0.12, 2.4), (-4, 3.5 - D / 2 - 0.04, 0.1), c["glass"]))
    # cruz en caja de luz
    obs.append(M.box("cruz-v", (0.5, 0.25, 1.5), (6.2, 3.5 - D / 2 - 0.65, 4.4), c["teal"]))
    obs.append(M.box("cruz-h", (1.5, 0.25, 0.5), (6.2, 3.5 - D / 2 - 0.65, 4.9), c["teal"]))
    obs.append(M.box("rampa", (4, 2, 0.15), (2.5, 3.5 - D / 2 - 1.0, 0), c["conc"]))
    obs.append(M.tube("barandal", [(0.5, -1.0 - 1.9, 0.9), (4.5, -1.0 - 1.9, 0.9)], 0.03, c["steel"], segs=8))
    for i, (x, y, h) in enumerate(((-9.5, -2.5, 5.5), (-7, 5, 6), (10, -2.5, 5), (8.5, 5.5, 6.5))):
        obs += M.tree(f"arbol{i}", (x, y, 0.1), h, c["trunk"], c["leaf"], seed=i)
    obs += plant(c, -6.5, -1.5, 1.0, seed=7, r=0.35)
    obs += plant(c, -1.5, -1.5, 1.0, seed=8, r=0.35)
    return obs


PARTS = {"fachada": fachada, "recepcion": recepcion, "consultorio": consultorio, "sala-de-espera": espera}
SHOT = {
    "fachada": dict(el=12, az=-26, fov=30, fill=0.82, look_z=0.42),
    "recepcion": dict(el=38, az=34, fov=30, fill=0.95, look_z=0.3),
    "consultorio": dict(el=38, az=34, fov=30, fill=0.95, look_z=0.3),
    "sala-de-espera": dict(el=38, az=34, fov=30, fill=0.95, look_z=0.3),
}

M.reset()
look = "arch"
M.studio(look, samples=a.samples, width=a.width, height=a.height, sun=(-40, 38), warm="#fff3e4")
for slug in [s for s in PARTS if not a.only or s in a.only.split(",")]:
    M.clear_mats()
    c = C()
    if slug == "fachada":
        # la portada va en un recuadro de 520:440
        M.bpy.context.scene.render.resolution_x = round(a.height * 1.3 * 520 / 440)
        M.bpy.context.scene.render.resolution_y = round(a.height * 1.3)
    else:
        M.bpy.context.scene.render.resolution_x, M.bpy.context.scene.render.resolution_y = a.width, a.height
    M.finish_parts(PARTS[slug](c), a, slug, SHOT[slug])
print("clinica-alba: listo en", a.out)
