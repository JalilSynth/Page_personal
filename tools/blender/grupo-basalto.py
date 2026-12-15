"""
Grupo Basalto (sitio de muestra): las diez obras del portafolio modeladas en Blender, a escala real (metros), sobre
su terreno. De cada una sale la captura (tarjeta, ficha y portada) y el modelo del visor 3D. Ver muestras3d.py.

    python tools/blender/grupo-basalto.py -- --out referencias/grupo-basalto/v1 [--only torre-sauce,...]

Estado de la obra:
- entregado: acabado completo, con árboles y banquetas.
- en-obra: los niveles de arriba son solo estructura (columnas y losas), con andamio y grúa torre.
- en-proyecto: maqueta de arquitectura en blanco (cartón pluma y acrílico), como se presenta un anteproyecto.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import muestras3d as M  # noqa: E402

a = M.args({"out": "referencias/grupo-basalto/v1", "samples": 48, "width": 1200, "height": 750})

PROJECTS = {
    "torre-sauce": ("torre", "entregado", 14),
    "residencial-almendros": ("almendros", "en-obra", 3),
    "casas-cantera": ("cantera", "entregado", 2),
    "lofts-estacion": ("lofts", "en-proyecto", 6),
    "plaza-mirador": ("plaza", "entregado", 2),
    "cielo-norte": ("oficinas", "en-obra", 9),
    "mercado-tres-cruces": ("mercado", "entregado", 1),
    "centro-logistico-pedregal": ("nave", "entregado", 1),
    "planta-ferrum": ("ferrum", "en-obra", 1),
    "bodegas-arroyo-seco": ("bodegas", "entregado", 1),
}

MAQUETA = False  # en-proyecto: todos los materiales pasan a cartón blanco


def P():
    """Paleta. En maqueta, todo es cartón pluma, madera balsa o acrílico."""
    if MAQUETA:
        w = M.mat("mq-carton", "#eeece6", 0.8, var=0.03, bump=0.05)
        g = M.mat("mq-acrilico", "#cfd8dc", 0.12, metal=0.2)
        b = M.mat("mq-balsa", "#d8c09a", 0.7, var=0.12, stripes=(30, "X", 0.6))
        return dict(conc=w, conc2=w, panel=w, glass=g, frame=w, brick=w, steel=w, yellow=w, sheet=w, roof=w, sky=g, grass=b, asph=M.mat("mq-base", "#d9d6cf", 0.85), walk=w, wood=b,
                    rail=g, trunk=b, leaf=M.mat("mq-arbol", "#c9c3b5", 0.9, bump=0.2), white=w, dark=M.mat("mq-gris", "#bdbab3", 0.8), cor=w, door=w, green=b)
    return dict(
        conc=M.mat("concreto", "#c4bfb5", 0.86, var=0.14, vscale=0.6, bump=0.25, bscale=9),
        conc2=M.mat("concreto-aparente", "#a9a49b", 0.9, var=0.18, vscale=1.2, bump=0.35, bscale=14),
        panel=M.mat("tablero", "#d6d2ca", 0.75, var=0.08, vscale=0.4, bump=0.1),
        glass=M.mat("vidrio", "#3f5260", 0.04, metal=0.6, var=0.08, vscale=0.08),
        rail=M.mat("barandal", "#a9bcbb", 0.04, trans=0.85),
        frame=M.mat("aluminio", "#34373a", 0.35, metal=0.85),
        brick=M.mat("ladrillo", "#8e4a33", 0.9, var=0.28, vscale=3, color2="#6e3524", bump=0.5, bscale=18),
        steel=M.mat("acero", "#2b2f33", 0.45, metal=0.7),
        yellow=M.mat("amarillo", "#e8b10f", 0.45, metal=0.2),
        sheet=M.mat("lamina", "#c3c7ca", 0.38, metal=0.7, var=0.05, stripes=(90, "X", 0.25)),
        roof=M.mat("cubierta", "#8f9497", 0.5, metal=0.5, var=0.12, vscale=0.05, stripes=(40, "Y", 0.4)),
        sky=M.mat("policarbonato", "#dfe6e2", 0.3, trans=0.3),
        grass=M.mat("pasto", "#5a7536", 0.95, var=0.35, vscale=0.25, color2="#3f5a26", bump=0.6, bscale=20),
        asph=M.mat("asfalto", "#3e3f41", 0.85, var=0.12, vscale=0.15, bump=0.3, bscale=25),
        walk=M.mat("banqueta", "#a9a59d", 0.85, var=0.1, vscale=0.5, bump=0.15),
        wood=M.mat("madera", "#7a5134", 0.55, var=0.25, stripes=(12, "Z", 0.6)),
        trunk=M.mat("tronco", "#4b3a2c", 0.9, var=0.2),
        leaf=M.mat("follaje", "#4c6a2e", 0.85, var=0.35, vscale=1.5, color2="#2f4a1d", bump=0.6, bscale=6),
        white=M.mat("pintura", "#eeebe4", 0.7, var=0.04),
        dark=M.mat("gris", "#55575a", 0.7),
        cor=M.mat("corten", "#7f4425", 0.8, var=0.3, vscale=2, color2="#5a2c17", bump=0.3),
        door=M.mat("cortina", "#8d9196", 0.4, metal=0.6, stripes=(60, "Z", 0.5)),
        green=M.mat("azotea-verde", "#64803e", 0.95, var=0.4, vscale=1, color2="#475f2b", bump=0.8, bscale=12),
    )


# ------------------------------------------------------------------ piezas comunes
def site(c, w, d, road=True, seed=0, trees=(), lot=None):
    """Terreno: losa de banqueta, franja de calle al frente (−Y), jardineras y árboles."""
    obs = [M.box("base", (w, d, 0.3), (0, 0, -0.3), c["walk"])]
    if road:
        obs.append(M.box("calle", (w, 9, 0.02), (0, -d / 2 + 4.5, 0), c["asph"]))
        for k in range(int(w // 8)):
            x = -w / 2 + 4 + k * 8
            obs.append(M.box(f"raya{k}", (3, 0.18, 0.01), (x, -d / 2 + 4.5, 0.02), c["white"]))
    if lot:
        x0, y0, lw, ld, n = lot
        obs.append(M.box("estac", (lw, ld, 0.02), (x0, y0, 0), c["asph"]))
        for k in range(n + 1):
            obs.append(M.box(f"cajon{k}", (0.15, ld * 0.42, 0.01), (x0 - lw / 2 + 1 + k * (lw - 2) / n, y0 - ld * 0.25, 0.02), c["white"]))
            obs.append(M.box(f"cajonb{k}", (0.15, ld * 0.42, 0.01), (x0 - lw / 2 + 1 + k * (lw - 2) / n, y0 + ld * 0.25, 0.02), c["white"]))
    for i, (x, y, h) in enumerate(trees):
        obs.append(M.box(f"jard{i}", (2.2, 2.2, 0.25), (x, y, 0), c["grass"]))
        obs += M.tree(f"arbol{i}", (x, y, 0.2), h, c["trunk"], c["leaf"], seed=seed * 31 + i)
    return obs


def frame(c, x0, y0, w, d, z0, levels, lh, nx, ny, mat=None, slab=0.25, col=0.45):
    """Estructura desnuda: losas y columnas (obra negra)."""
    m = mat or c["conc"]
    obs = []
    for k in range(levels + 1):
        obs.append(M.box(f"losa{z0}-{k}", (w, d, slab), (x0, y0, z0 + k * lh - slab), m))
    for k in range(levels):
        for i in range(nx + 1):
            for j in range(ny + 1):
                x = x0 - w / 2 + col / 2 + i * (w - col) / nx
                y = y0 - d / 2 + col / 2 + j * (d - col) / ny
                obs.append(M.box(f"col{z0}-{k}-{i}-{j}", (col, col, lh - slab), (x, y, z0 + k * lh), m))
    return obs


def scaffold(c, x0, y, w, z0, h, step=2.0):
    """Andamio tubular al frente de una fachada (plano XZ en y)."""
    obs = []
    nx, nz = int(w // step), int(h // step)
    for i in range(nx + 1):
        x = x0 - w / 2 + i * w / nx
        for dy in (0, -1.1):
            obs.append(M.cyl(f"and-v{i}{dy}", 0.03, h, (x, y + dy, z0), c["steel"], segs=6, smooth=False))
    for k in range(1, nz + 1):
        z = z0 + k * h / nz
        for dy in (0, -1.1):
            obs.append(M.cyl(f"and-h{k}{dy}", 0.025, w, (x0 - w / 2, y + dy, z), c["steel"], segs=6, axis="X", smooth=False))
        obs.append(M.box(f"and-p{k}", (w, 1.0, 0.05), (x0, y - 0.55, z), c["wood"]))
    return obs


def crane(c, x, y, h, jib=32, rot=0.6):
    """Grúa torre: mástil de celosía, pluma, contrapluma con contrapesos, cabina y gancho."""
    obs = []
    s = 1.6
    m = c["yellow"]
    obs.append(M.box("gr-zapata", (5, 5, 1.0), (x, y, 0), c["conc"]))
    n = int(h // s)
    for i in range(4):
        dx, dy = (i % 2) * s - s / 2, (i // 2) * s - s / 2
        obs.append(M.cyl(f"gr-m{i}", 0.07, h, (x + dx, y + dy, 1.0), m, segs=6, smooth=False))
    for k in range(n):
        z0 = 1.0 + k * s
        for f, (p0, p1) in enumerate((((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1)))):
            q0 = (x + p0[0] * s / 2, y + p0[1] * s / 2, z0)
            q1 = (x + p1[0] * s / 2, y + p1[1] * s / 2, z0 + s)
            obs.append(M.tube(f"gr-d{k}-{f}", [q0, q1], 0.035, m, segs=4))
    top = 1.0 + h
    ca, sa = math.cos(rot), math.sin(rot)

    def R(u, v, z):
        return (x + u * ca - v * sa, y + u * sa + v * ca, z)

    obs.append(M.box("gr-cab", (2.2, 2.2, 2.2), (x, y, top), c["white"], rot=rot))
    obs.append(M.box("gr-vid", (2.25, 1.2, 1.0), R(0.0, -0.6, top + 0.9), c["glass"], rot=rot))
    # pluma triangular y contrapluma
    jz = top + 2.2
    for v in (-0.6, 0.6):
        obs.append(M.tube(f"gr-j{v}", [R(-10, v, jz), R(jib, v, jz)], 0.08, m, segs=6))
    obs.append(M.tube("gr-jt", [R(-10, 0, jz + 1.3), R(jib, 0, jz + 0.3)], 0.08, m, segs=6))
    for k in range(int((jib + 10) // 2)):
        u = -10 + k * 2
        obs.append(M.tube(f"gr-jd{k}", [R(u, -0.6, jz), R(u + 1, 0, jz + 1.25 - k * 0.05), R(u + 2, 0.6, jz)], 0.03, m, segs=4))
    obs.append(M.tube("gr-torreta", [R(0, 0, jz), R(0, 0, jz + 5)], 0.12, m, segs=6))
    obs.append(M.tube("gr-tir1", [R(0, 0, jz + 5), R(jib * 0.6, 0, jz + 1.0)], 0.025, c["steel"], segs=4))
    obs.append(M.tube("gr-tir2", [R(0, 0, jz + 5), R(-9, 0, jz + 1.3)], 0.025, c["steel"], segs=4))
    obs.append(M.box("gr-contrapeso", (3, 2.2, 2.0), R(-8.5, 0, jz - 1.8), c["conc"], rot=rot))
    hx = jib * 0.7
    obs.append(M.box("gr-carro", (1.2, 1.4, 0.6), R(hx, 0, jz - 0.6), c["dark"], rot=rot))
    obs.append(M.tube("gr-cable", [R(hx, 0, jz - 0.6), R(hx, 0, jz - 14)], 0.02, c["steel"], segs=4))
    obs.append(M.box("gr-gancho", (0.5, 0.5, 0.8), R(hx, 0, jz - 14.8), c["dark"], rot=rot))
    return obs


def windows_band(c, x0, y, w, z, h, n, depth=0.15, frame_w=0.08, face=-1, axis="X"):
    """Banda de ventanas en una fachada: vidrio hundido y mainels."""
    obs = []
    if axis == "X":
        obs.append(M.box(f"vb{z}{y}", (w, depth, h), (x0, y - face * depth / 2, z), c["glass"]))
        for i in range(n + 1):
            xx = x0 - w / 2 + i * w / n
            obs.append(M.box(f"mul{z}{y}{i}", (frame_w, depth + 0.06, h), (xx, y, z), c["frame"]))
    else:
        obs.append(M.box(f"vb{z}{x0}", (depth, w, h), (x0 - face * depth / 2, y, z), c["glass"]))
        for i in range(n + 1):
            yy = y - w / 2 + i * w / n
            obs.append(M.box(f"mul{z}{x0}{i}", (depth + 0.06, frame_w, h), (x0, yy, z), c["frame"]))
    return obs


# ------------------------------------------------------------------ obras
def torre(c, levels):
    W, D, H = 24.0, 16.0, 3.0
    obs = site(c, 64, 48, seed=1, trees=[(-24, -12, 7), (-16, -13, 6), (20, -13, 7.5), (26, -10, 6.5), (-26, 10, 7), (25, 12, 6)])
    # basamento: estacionamiento semienterrado (talud con rejilla) y vestíbulo de vidrio
    obs.append(M.box("podio", (36, 26, 1.4), (0, 2, 0), c["conc2"]))
    obs.append(M.box("rampa", (6, 10, 0.05), (14, -14, 0), c["asph"]))
    obs += windows_band(c, 0, -11.0, 20, 1.4, 3.6, 8)
    obs.append(M.box("vestib-muro", (W, D, 3.6), (0, 2, 1.4), c["conc2"]))
    z = 5.0
    for k in range(levels - 1):
        zz = z + k * H
        obs.append(M.box(f"losa{k}", (W + 0.6, D + 0.6, 0.35), (0, 2, zz), c["panel"]))
        # fachada ventilada: paneles entre ventanas (frente y fondo) y muro lateral
        obs.append(M.box(f"nucleo{k}", (W - 0.8, D - 0.8, H - 0.35), (0, 2, zz + 0.35), c["panel"]))
        for side, yy in ((-1, 2 - D / 2 + 0.38), (1, 2 + D / 2 - 0.38)):
            for i in range(6):
                x = -W / 2 + 2.2 + i * (W - 4.4) / 5
                obs.append(M.box(f"v{k}{side}{i}", (2.4, 0.2, 1.9), (x, yy + side * 0.05, zz + 0.75), c["glass"]))
                obs.append(M.box(f"vm{k}{side}{i}", (2.6, 0.24, 0.08), (x, yy + side * 0.05, zz + 0.7), c["frame"]))
        for side, xx in ((-1, -W / 2 + 0.38), (1, W / 2 - 0.38)):
            for j in range(3):
                y = 2 - D / 2 + 3 + j * (D - 6) / 2
                obs.append(M.box(f"vl{k}{side}{j}", (0.2, 1.6, 1.9), (xx + side * 0.05, y, zz + 0.75), c["glass"]))
        # balcones al frente con barandal de vidrio
        for i in (0, 2, 4):
            x = -W / 2 + 2.2 + i * (W - 4.4) / 5 + (W - 4.4) / 10
            obs.append(M.box(f"bal{k}{i}", (5.6, 1.6, 0.22), (x, 2 - D / 2 - 0.8, zz + 0.1), c["panel"]))
            obs.append(M.box(f"barr{k}{i}", (5.6, 0.04, 1.05), (x, 2 - D / 2 - 1.58, zz + 0.32), c["rail"]))
            obs.append(M.box(f"pas{k}{i}", (5.6, 0.08, 0.06), (x, 2 - D / 2 - 1.58, zz + 1.37), c["frame"]))
    top = z + (levels - 1) * H
    obs.append(M.box("azotea", (W + 0.6, D + 0.6, 0.45), (0, 2, top), c["panel"]))
    obs.append(M.box("pretil", (W + 0.6, 0.2, 1.1), (0, 2 - D / 2 - 0.2, top + 0.45), c["rail"]))
    obs.append(M.box("cuarto-maq", (7, 5, 3.2), (6, 5, top + 0.45), c["conc2"]))
    for i in range(6):  # pérgola de la terraza
        obs.append(M.box(f"perg{i}", (0.18, 6, 0.3), (-9 + i * 1.6, 1, top + 3.2), c["wood"]))
    for x, y in ((-9.5, -1.6), (-1.5, -1.6), (-9.5, 3.8), (-1.5, 3.8)):
        obs.append(M.box(f"pcol{x}{y}", (0.2, 0.2, 2.75), (x, y, top + 0.45), c["wood"]))
    obs += [M.box("maceta1", (5, 1, 0.6), (-5, 6.5, top + 0.45), c["conc2"]), M.box("pasto-az", (4.8, 0.8, 0.12), (-5, 6.5, top + 1.05), c["green"])]
    return obs


def house(c, x, y, lv, w=6.0, d=11.0, name="h", rot=0.0, conc=None):
    """Casa de concreto aparente con ventanales, puerta de madera y azotea verde."""
    m = conc or c["conc2"]
    H = 2.9
    obs = [M.box(f"{name}-cuerpo", (w, d, lv * H), (x, y, 0), m)]
    obs.append(M.box(f"{name}-pretil", (w, d, 0.5), (x, y, lv * H), m))
    obs.append(M.box(f"{name}-verde", (w - 0.6, d - 0.6, 0.12), (x, y, lv * H + 0.42), c["green"]))
    fy = y - d / 2
    obs.append(M.box(f"{name}-puerta", (1.1, 0.12, 2.3), (x - w / 2 + 1.2, fy - 0.01, 0), c["wood"]))
    obs.append(M.box(f"{name}-vent0", (w * 0.45, 0.14, 2.0), (x + w * 0.18, fy - 0.01, 0.6), c["glass"]))
    obs.append(M.box(f"{name}-marq", (w, 1.2, 0.2), (x, fy - 0.6, 2.6), m))
    for k in range(1, lv):
        obs.append(M.box(f"{name}-vent{k}", (w * 0.7, 0.14, 1.7), (x, fy - 0.01, k * H + 0.6), c["glass"]))
        obs.append(M.box(f"{name}-cel{k}", (w * 0.7, 0.1, 1.7), (x, fy - 0.12, k * H + 0.6), c["wood"]) if k == lv - 1 else None)
    return [o for o in obs if o is not None]


def cantera(c, levels):
    obs = site(c, 52, 34, seed=2, trees=[(-22, -9, 6), (21, -9, 5.5), (-6, 12, 6.5), (8, 13, 5.5)])
    for i in range(6):  # seis casas en hilera, cada una con su patio (hueco) al fondo
        x = -18 + i * 7.2
        obs += house(c, x, -1.5, levels, w=6.6, d=12, name=f"c{i}")
        obs.append(M.box(f"patio{i}", (6.6, 5, 0.15), (x, 7.5, 0), c["grass"]))
        obs.append(M.box(f"barda{i}", (0.25, 5, 2.4), (x + 3.45, 7.5, 0), c["conc2"]))
    obs.append(M.box("barda-fondo", (43.4, 0.25, 2.4), (-0.0, 10.1, 0), c["conc2"]))
    return obs


def almendros(c, levels):
    obs = site(c, 70, 52, seed=3, trees=[(-30, -12, 6), (-12, 2, 5), (12, 2, 5.5), (30, -12, 6), (-30, 20, 5)])
    obs.append(M.box("calle-int", (66, 7, 0.02), (0, 2, 0), c["asph"]))
    obs.append(M.box("caseta", (4, 4, 3), (-31, -14, 0), c["white"]))
    obs.append(M.box("caseta-v", (3, 0.1, 1.2), (-31, -16.05, 1.2), c["glass"]))
    obs.append(M.box("pluma", (6, 0.15, 0.15), (-26, -16, 1.1), c["yellow"]))
    k = 0
    for row, yy in ((0, -8.5), (1, 12.5)):
        for i in range(6):
            x = -24 + i * 9.6
            if row == 1 and i >= 3:  # tercera etapa: en obra
                obs += frame(c, x, yy, 7, 10, 0, levels if i == 3 else levels - 1, 2.9, 2, 2)
                if i == 4:
                    obs += scaffold(c, x, yy - 5.6, 7, 0, 2.9 * (levels - 1))
            else:
                obs += house(c, x, yy, 2 if (i + row) % 2 else 3, w=7, d=10, name=f"a{k}", conc=c["white"] if (i % 2) else c["conc2"])
                if row == 1:
                    # casas del fondo miran a la calle interna (-Y ya está al frente; aquí basta con el frente hacia la calle)
                    pass
            k += 1
    obs += crane(c, 26, 22, 24, jib=26, rot=2.6)
    return obs


def lofts(c, levels):
    obs = site(c, 54, 40, seed=4, trees=[(-22, -11, 6), (-14, -11, 5.5), (14, -11, 6), (22, -11, 5.5)])
    W, D = 36, 20
    H = 15.0
    # bodega original de ladrillo con ventanales en arco (aquí rectos con dintel) y estructura nueva de acero arriba
    obs.append(M.box("bodega", (W, D, H - 3), (0, 1, 0), c["brick"]))
    for i in range(9):
        x = -W / 2 + 2 + i * (W - 4) / 8
        for z in (1.2, 6.8):
            obs.append(M.box(f"vent{i}{z}", (2.4, 0.2, 4.2), (x, 1 - D / 2 - 0.02, z), c["glass"]))
            obs.append(M.box(f"dintel{i}{z}", (2.9, 0.3, 0.4), (x, 1 - D / 2 - 0.05, z + 4.2), c["conc"]))
    # nueva cubierta: dos niveles retranqueados de acero y vidrio
    obs.append(M.box("nivel-nuevo", (W - 4, D - 4, 2.9), (0, 2, H - 3), c["glass"]))
    for i in range(11):
        x = -W / 2 + 2 + i * (W - 4) / 10
        obs.append(M.box(f"perfil{i}", (0.3, D - 3.8, 3.0), (x, 2, H - 3), c["steel"]))
    obs.append(M.box("cubierta", (W - 3, D - 3, 0.35), (0, 2, H - 0.1), c["steel"]))
    obs.append(M.box("local-pb", (W, 0.3, 0.6), (0, 1 - D / 2 - 0.1, 5.6), c["steel"]))
    return obs


def plaza(c, levels):
    obs = site(c, 80, 56, seed=5, trees=[(-34, -10, 6), (-20, -16, 5.5), (20, -16, 6), (34, -10, 5.5)], lot=(0, -12, 62, 12, 16))
    # bloque en L de 2 niveles con fachada continua y andador cubierto
    for nm, (x, y, w, d) in {"ala-a": (-6, 12, 52, 14), "ala-b": (26, 4, 14, 30)}.items():
        obs.append(M.box(nm, (w, d, 8.4), (x, y, 0), c["panel"]))
        obs.append(M.box(nm + "-cornisa", (w + 0.4, d + 0.4, 1.4), (x, y, 8.4), c["conc2"]))
    for i in range(12):  # aparadores de los locales
        x = -30 + i * 4.3
        obs.append(M.box(f"apar{i}", (3.6, 0.2, 3.2), (x, 4.9, 0.2), c["glass"]))
        obs.append(M.box(f"apar2-{i}", (3.6, 0.2, 2.2), (x, 4.9, 4.8), c["glass"]))
    for j in range(6):
        y = -9 + j * 4.3
        obs.append(M.box(f"aparb{j}", (0.2, 3.6, 3.2), (18.9, y, 0.2), c["glass"]))
    # andador cubierto: columnas y losa ligera
    obs.append(M.box("andador", (54, 4.2, 0.3), (-6, 2.6, 4.2), c["white"]))
    for i in range(10):
        obs.append(M.cyl(f"colA{i}", 0.18, 4.2, (-31 + i * 5.5, 0.8, 0), c["steel"], segs=12))
    obs.append(M.box("anuncio", (10, 0.4, 2.6), (-6, 4.9, 8.6), c["dark"]))
    return obs


def oficinas(c, levels):
    obs = site(c, 60, 46, seed=6, trees=[(-24, -13, 6), (-16, -13, 5.5), (16, -13, 6), (24, -13, 5.5)])
    W, D, H = 26, 18, 3.8
    done = levels - 3
    obs.append(M.box("nucleo", (7, 7, levels * H + 3.5), (6, 4, 0), c["conc2"]))
    for k in range(done):
        z = k * H
        obs.append(M.box(f"losa{k}", (W, D, 0.35), (0, 2, z + H - 0.35), c["panel"]))
        obs.append(M.box(f"cortina{k}", (W - 0.5, D - 0.5, H - 0.35), (0, 2, z), c["glass"]))
        obs.append(M.box(f"antepecho{k}", (W - 0.3, D - 0.3, 0.7), (0, 2, z), c["frame"]))
        for i in range(14):
            x = -W / 2 + 0.1 + i * (W - 0.2) / 13
            for y in (2 - D / 2 + 0.1, 2 + D / 2 - 0.1):
                obs.append(M.box(f"mf{k}{i}{y}", (0.12, 0.35, H - 0.35), (x, y, z), c["frame"]))
        for j in range(10):
            y = 2 - D / 2 + 0.1 + j * (D - 0.2) / 9
            for x in (-W / 2 + 0.1, W / 2 - 0.1):
                obs.append(M.box(f"ml{k}{j}{x}", (0.35, 0.12, H - 0.35), (x, y, z), c["frame"]))
    obs += frame(c, 0, 2, W, D, done * H, 3, H, 4, 3)
    obs += scaffold(c, -4, 2 - D / 2 - 0.4, 14, done * H - 3, 5)
    obs += crane(c, -19, 16, levels * H + 8, jib=34, rot=-0.4)
    return obs


def mercado(c, levels):
    obs = site(c, 62, 46, seed=7, trees=[(-26, -13, 6), (26, -13, 6), (-26, 16, 5.5), (26, 16, 5.5)])
    W, D = 44, 28
    obs.append(M.box("piso", (W, D, 0.2), (0, 2, 0), c["conc"]))
    for i in range(9):  # marcos de acero de la cubierta de dos aguas con linternilla de ventilación
        x = -W / 2 + i * W / 8
        for s in (-1, 1):
            obs.append(M.box(f"col{i}{s}", (0.4, 0.4, 5.5), (x, 2 + s * (D / 2 - 0.4), 0.2), c["steel"]))
            obs.append(M.tube(f"arm{i}{s}", [(x, 2 + s * (D / 2), 5.7), (x, 2 + s * 2.4, 8.3)], 0.2, c["steel"], segs=6))
    ang = math.atan2(2.6, D / 2 - 2.4)
    for s in (-1, 1):
        L = math.hypot(2.6, D / 2 - 2.4) + 1.2
        roof = M.box(f"techo{s}", (W + 1.5, L, 0.12), (0, 0, -0.06), c["roof"])
        roof.rotation_euler = (-s * ang, 0, 0)
        roof.location = (0, 2 + s * (D / 2 + 2.4) / 2, 7.0 + 0.1)
        obs.append(roof)
        obs.append(M.box(f"louver{s}", (W, 0.1, 1.2), (0, 2 + s * 2.3, 8.2), c["frame"]))
    obs.append(M.box("linternilla", (W + 1, 5.6, 0.12), (0, 2, 9.4), c["roof"]))
    for v in (-2.4, 2.4):
        for i in range(9):
            obs.append(M.box(f"poste-l{v}{i}", (0.15, 0.15, 1.2), (-W / 2 + i * W / 8, 2 + v, 8.2), c["steel"]))
    for i in range(5):  # puestos modulares
        for j in range(3):
            obs.append(M.box(f"puesto{i}{j}", (5, 3.2, 1.1), (-16 + i * 8, -6 + j * 8, 0.2), c["white"] if (i + j) % 2 else c["wood"]))
            obs.append(M.box(f"toldo{i}{j}", (5.2, 3.4, 0.08), (-16 + i * 8, -6 + j * 8, 2.4), c["cor"] if (i + j) % 3 == 0 else c["yellow"]))
    return obs


def nave(c, W, D, H, docks, side=-1, office=True, open_bays=0, firewalls=0):
    """Nave industrial: muros de concreto abajo, lámina arriba, cubierta ligera y andenes con cortinas."""
    obs = []
    obs.append(M.box("muro-bajo", (W, D, 2.4), (0, 0, 0), c["panel"]))
    clad_w = W - open_bays * (W / 10)
    obs.append(M.box("lamina", (clad_w, D, H - 2.4), (-(W - clad_w) / 2, 0, 2.4), c["sheet"]))
    if open_bays:
        x0 = W / 2 - (W - clad_w)
        for i in range(open_bays + 1):
            x = x0 + i * (W - clad_w) / open_bays
            for y in (-D / 2 + 0.2, D / 2 - 0.2):
                obs.append(M.box(f"marco{i}{y}", (0.5, 0.5, H), (x, y, 0), c["steel"]))
            obs.append(M.box(f"trabe{i}", (0.4, D, 0.9), (x, 0, H - 0.9), c["steel"]))
        for j in range(5):
            y = -D / 2 + j * D / 4
            obs.append(M.box(f"larg{j}", (W - clad_w, 0.2, 0.3), (x0 + (W - clad_w) / 2, y, H - 0.3), c["steel"]))
    obs.append(M.box("cubierta", (W + 1, D + 1, 0.4), (0, 0, H), c["roof"]))
    obs.append(M.box("pretil-f", (W + 1, 0.3, 0.9), (0, -D / 2 - 0.35, H), c["panel"]))
    for k in range(int(W // 12)):  # tragaluces de policarbonato
        x = -W / 2 + 6 + k * 12
        if open_bays and x > W / 2 - (W - clad_w):
            continue
        obs.append(M.box(f"tragaluz{k}", (1.6, D * 0.8, 0.12), (x, 0, H + 0.4), c["sky"]))
    for f in range(firewalls):
        x = -W / 2 + (f + 1) * W / (firewalls + 1)
        obs.append(M.box(f"cortafuego{f}", (0.4, D + 1.2, H + 1.4), (x, 0, 0), c["conc2"]))
    for i in range(docks):
        x = -W / 2 + 4 + i * (W - 8) / max(1, docks - 1)
        if open_bays and x > W / 2 - (W - clad_w):
            continue
        y = side * D / 2
        obs.append(M.box(f"anden{i}", (3.4, 0.5, 3.4), (x, y + side * 0.05, 1.2), c["door"]))
        obs.append(M.box(f"sello{i}", (3.9, 0.35, 0.5), (x, y + side * 0.35, 4.5), c["dark"]))
        obs.append(M.box(f"rampa{i}", (3.4, 3.0, 1.2), (x, y + side * 1.5, 0), c["conc2"]))
    if office:
        obs.append(M.box("oficina", (16, 8, 7), (-W / 2 + 8, -side * (D / 2 + 4), 0), c["white"]))
        obs += windows_band(c, -W / 2 + 8, -side * (D / 2 + 8), 14, 1.0, 2.2, 7, face=1 if side > 0 else -1)
        obs += windows_band(c, -W / 2 + 8, -side * (D / 2 + 8), 14, 4.4, 2.2, 7, face=1 if side > 0 else -1)
    return obs


def nave_site(c, W, D, seed, trees):
    obs = site(c, W + 34, D + 46, seed=seed, trees=trees)
    obs.append(M.box("patio", (W + 26, 20, 0.02), (0, -D / 2 - 11, 0), c["asph"]))
    for k in range(10):
        obs.append(M.box(f"guia{k}", (0.2, 12, 0.01), (-W / 2 + 3 + k * (W - 6) / 9, -D / 2 - 11, 0.02), c["white"]))
    return obs


def pedregal(c, levels):
    W, D = 120, 60
    obs = nave_site(c, W, D, 8, [(-72, -40, 7), (-60, -40, 6), (60, -40, 7), (72, -40, 6), (-72, 30, 6.5), (72, 30, 6.5)])
    obs += nave(c, W, D, 12, 18, side=-1)
    # oficinas al fondo para no tapar los andenes
    return obs


def ferrum(c, levels):
    W, D = 90, 52
    obs = nave_site(c, W, D, 9, [(-56, -36, 6.5), (56, -36, 6.5), (-56, 28, 6)])
    obs += nave(c, W, D, 14, 6, side=-1, open_bays=3, office=True)
    obs.append(M.box("subestacion", (10, 7, 3.2), (W / 2 + 8, 16, 0), c["panel"]))
    for i in range(3):
        obs.append(M.box(f"trafo{i}", (1.8, 1.6, 2.2), (W / 2 + 5 + i * 3, 11.6, 0), c["dark"]))
    obs += crane(c, W / 2 + 6, -6, 26, jib=30, rot=2.3)
    return obs


def bodegas(c, levels):
    W, D = 84, 40
    obs = nave_site(c, W, D, 10, [(-52, -30, 6.5), (52, -30, 6.5), (-52, 24, 6), (52, 24, 6)])
    obs += nave(c, W, D, 10, 8, side=-1, office=False, firewalls=3)
    obs.append(M.box("anden-comun", (W - 4, 4, 1.2), (0, -D / 2 - 2, 0), c["conc2"]))
    obs.append(M.box("marquesina", (W - 2, 5, 0.25), (0, -D / 2 - 2.5, 6.2), c["sheet"]))
    return obs


BUILD = {"torre": torre, "almendros": almendros, "cantera": cantera, "lofts": lofts, "plaza": plaza, "oficinas": oficinas,
         "mercado": mercado, "nave": pedregal, "ferrum": ferrum, "bodegas": bodegas}

# Encuadre de cada captura: tres cuartos desde la calle, a la altura de un dron bajo.
SHOT = {
    "torre-sauce": dict(el=16, az=-34, look_z=0.45, fill=1.0),
    "residencial-almendros": dict(el=30, az=-28, fill=0.9),
    "casas-cantera": dict(el=26, az=-30, fill=0.92),
    "lofts-estacion": dict(el=24, az=-32, fill=0.95),
    "plaza-mirador": dict(el=30, az=-26, fill=0.9),
    "cielo-norte": dict(el=16, az=-36, look_z=0.45, fill=1.0),
    "mercado-tres-cruces": dict(el=28, az=-30, fill=0.92),
    "centro-logistico-pedregal": dict(el=26, az=-28, fill=0.88),
    "planta-ferrum": dict(el=24, az=-30, fill=0.9),
    "bodegas-arroyo-seco": dict(el=26, az=-28, fill=0.9),
}

HERO = "--hero" in sys.argv

if HERO:
    # Portada: Corporativo Cielo Norte en obra, al atardecer (sol bajo y cálido, vidrio con luz de oficinas).
    # Fondo transparente: va sobre el negro del hero, del lado derecho (la cámara se corre para dejar aire al texto).
    M.reset()
    sc = M.studio("arch", samples=a.samples, width=1800, height=900, sun=(-70, 9), warm="#ffb36b")
    M.bpy.data.objects["sun"].data.energy = 5.0
    sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.08
    c = P()
    night = M.mat("vidrio-oficina", "#3b4652", 0.05, metal=0.5, emit=0.0)
    warm = M.mat("luz-oficina", "#ffc98a", 0.5, emit=1.6)
    c["glass"] = night
    obs = oficinas(c, 9)
    rng = np.random.default_rng(5)
    for k in range(6):  # algunas oficinas ya con luz: plafones encendidos detrás del vidrio
        for i in range(6):
            if rng.uniform() < 0.45:
                obs.append(M.box(f"luz{k}{i}", (3.4, 0.1, 0.12), (-10.5 + i * 4.2, 2 - 18 / 2 + 1.2, k * 3.8 + 3.2), warm))
    ob = M.join(obs, "portada")
    M.shoot(ob, os.path.join(a.out, "portada.png"), el=12, az=-34, fov=26, fill=1.12, look_z=0.5, lens_shift=(-0.2, 0.0))
    print("grupo-basalto: portada lista")
    sys.exit(0)

M.reset()
M.studio("arch", samples=a.samples, width=a.width, height=a.height, sun=(-55, 32))
slugs = [s for s in PROJECTS if not a.only or s in a.only.split(",")]
for slug in slugs:
    kind, status, levels = PROJECTS[slug]
    MAQUETA = status == "en-proyecto"
    c = P()
    obs = BUILD[kind](c, levels)
    ob = M.join(obs, slug)
    M.finish(ob, a, slug, SHOT.get(slug))
print("grupo-basalto: listo en", a.out)
