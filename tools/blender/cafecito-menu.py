"""
Un cafecito riquito riquito (sitio de muestra): los 23 productos del menú modelados en Blender, a escala real
(metros), en su taza, vaso o plato. De cada uno sale la captura de la tarjeta del menú y el modelo del visor 3D.
El vidrio (vasos, jarras, hielo) va en una malla aparte: transmisión real en la captura, transparente en la web.

    python tools/blender/cafecito-menu.py -- --out referencias/cafecito-menu/v1 [--only espresso,...]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import muestras3d as M  # noqa: E402

a = M.args({"out": "referencias/cafecito-menu/v1", "samples": 64, "width": 800, "height": 800, "size": 512})

B = 0.0015  # distancia del relieve a escala de mesa


def C():
    return dict(
        porc=M.mat("porcelana", "#f4f0e8", 0.12, coat=0.6, var=0.03, vscale=30),
        terra=M.mat("terracota", "#b4512f", 0.22, coat=0.5, var=0.1, vscale=25),
        crema_esm=M.mat("esmalte-crema", "#eadcc2", 0.18, coat=0.5, var=0.06, vscale=30),
        sage=M.mat("esmalte-salvia", "#8fa58a", 0.2, coat=0.5, var=0.08, vscale=25),
        barro=M.mat("barro", "#94522f", 0.75, var=0.25, vscale=40, color2="#6e3a1f", bump=0.3, bscale=200, bdist=B),
        coffee=M.mat("cafe", "#1e0d05", 0.06),
        crema=M.mat("crema-espresso", "#b77a3f", 0.3, var=0.35, vscale=180, color2="#7d4b22", bump=0.15, bscale=500, bdist=B),
        foam=M.mat("espuma", "#efe3cf", 0.55, var=0.05, vscale=120, bump=0.2, bscale=600, bdist=B, sss=0.2),
        latte=M.mat("leche-cafe", "#c39466", 0.4, var=0.15, vscale=90, color2="#9c6a3e"),
        choco=M.mat("chocolate", "#3a1a0d", 0.22, var=0.1, vscale=60),
        cocoa=M.mat("cacao", "#5a2f18", 0.9, var=0.3, vscale=300, bump=0.3, bscale=700, bdist=B),
        whip=M.mat("crema-batida", "#f6efe3", 0.5, sss=0.3, bump=0.15, bscale=300, bdist=B),
        tea=M.mat("te", "#8f4b12", 0.05, var=0.1),
        chai=M.mat("chai", "#c99a6a", 0.45, var=0.12, vscale=80),
        matcha=M.mat("matcha", "#7f9b3e", 0.4, var=0.12, vscale=80, color2="#647d2c"),
        milk=M.mat("leche", "#f2ece0", 0.3, sss=0.3),
        lemonade=M.mat("limonada", "#ece7b0", 0.15, sss=0.4),
        lemon=M.mat("limon", "#d9e14e", 0.35, var=0.15, vscale=50, color2="#b8c52f", bump=0.2, bscale=300, bdist=B),
        rind=M.mat("cascara", "#9cbf2c", 0.4, var=0.2, vscale=60),
        glass=M.mat("vidrio", "#ffffff", 0.02, glass=True),
        ice=M.mat("hielo", "#f2f8ff", 0.12, glass=True),
        steel=M.mat("acero", "#b9bbbd", 0.22, metal=1.0),
        black=M.mat("plastico-negro", "#262729", 0.35),
        gray=M.mat("plastico-gris", "#6a6e73", 0.3),
        wood=M.mat("madera", "#8b5a34", 0.5, var=0.3, stripes=(160, "Z", 0.6), coat=0.2),
        leather=M.mat("cuero", "#5b3520", 0.6, var=0.2),
        paper=M.mat("filtro", "#f1ebdf", 0.95, bump=0.1, bscale=300, bdist=B),
        cinn=M.mat("canela", "#7a3f1c", 0.8, var=0.3, stripes=(400, "Z", 0.6), bump=0.4, bscale=400, bdist=B),
        crust=M.mat("corteza", "#b8712c", 0.5, var=0.35, vscale=60, color2="#7e4416", bump=0.3, bscale=250, bdist=B, sss=0.05),
        crumb=M.mat("migajon", "#e8c98e", 0.8, var=0.2, vscale=200, bump=0.5, bscale=700, bdist=B),
        sugar=M.mat("cubierta-concha", "#f1e3c8", 0.75, var=0.12, vscale=150, color2="#e3cba2", bump=0.5, bscale=900, bdist=B),
        elote=M.mat("pan-elote", "#e3b247", 0.75, var=0.2, vscale=150, bump=0.5, bscale=600, bdist=B),
        elote_top=M.mat("pan-elote-dorado", "#b8732a", 0.55, var=0.3, vscale=90, color2="#8c4f1a", bump=0.3, bscale=300, bdist=B),
        brownie=M.mat("brownie", "#3a2216", 0.55, var=0.25, vscale=90, color2="#24140c", bump=0.8, bscale=180, bdist=B),
        glaze=M.mat("glaseado", "#f7f1e6", 0.25, sss=0.2),
        cookie=M.mat("base-galleta", "#c08a4c", 0.8, var=0.3, vscale=200, bump=0.5, bscale=500, bdist=B),
        lemcream=M.mat("crema-limon", "#f2d468", 0.3, var=0.06, sss=0.3),
        meringue=M.mat("merengue", "#f6eddc", 0.6, var=0.4, vscale=50, color2="#c9894a", bump=0.3, bscale=300, bdist=B, sss=0.2),
        herb=M.mat("hierbabuena", "#3f7a2e", 0.5, var=0.2, vscale=80),
        mint=M.mat("menta", "#4f8f37", 0.5),
        spoon=M.mat("cuchara", "#c9c9c8", 0.18, metal=1.0),
    )


# ------------------------------------------------------------------ piezas
def cup(c, r_top, h, r_foot, m, name="taza", wall=0.0035, handle=True, saucer=True, liquid=None, foam=None, fill=0.88, foot_h=0.006):
    """Taza de torno: pie, panza, labio redondeado y asa barrida. Líquido y espuma como discos al nivel `fill`."""
    prof = [(0.0, 0.0), (r_foot, 0.0), (r_foot + 0.001, foot_h * 0.6), (r_foot * 1.05, foot_h)]
    for k in range(1, 9):
        t = k / 8
        prof.append((r_foot * 1.05 + (r_top - r_foot * 1.05) * math.sin(t * math.pi / 2) ** 0.8, foot_h + (h - foot_h) * t))
    prof += [(r_top + 0.0012, h + 0.0012), (r_top - wall * 0.5, h + 0.0018), (r_top - wall, h)]
    inner = []
    for k in range(8, 0, -1):
        t = k / 8
        inner.append(((r_foot * 1.05 + (r_top - r_foot * 1.05) * math.sin(t * math.pi / 2) ** 0.8) - wall, foot_h + 0.004 + (h - foot_h - 0.004) * t))
    prof += inner[1:] + [(0.0, foot_h + 0.004)]
    obs = [M.lathe(name, prof, m, segs=72)]
    z0 = 0.0
    if saucer:
        rs = r_top * 1.85
        obs.append(M.lathe(name + "-plato", [(0, 0), (rs * 0.45, 0), (rs * 0.47, 0.003), (rs * 0.55, 0.004), (rs * 0.9, 0.009), (rs, 0.013), (rs + 0.002, 0.0145),
                                               (rs * 0.98, 0.0155), (rs * 0.88, 0.0115), (rs * 0.56, 0.0075), (rs * 0.5, 0.008), (0, 0.008)], m, segs=72))
        z0 = 0.008
        for o in obs[:1]:
            o.location.z = z0
    if handle:
        hz = z0 + h * 0.55
        rr = r_top * 0.98
        pts = [(rr * 0.97, 0, hz + h * 0.26), (rr + 0.012, 0, hz + h * 0.3), (rr + 0.024, 0, hz + h * 0.12), (rr + 0.021, 0, hz - h * 0.12), (rr + 0.008, 0, hz - h * 0.26), (rr * 0.92, 0, hz - h * 0.3)]
        hd = M.tube(name + "-asa", pts, 0.0038, m, segs=12)
        hd.data.splines[0].type = "BEZIER" if False else "POLY"
        sm = hd.modifiers.new("s", "SUBSURF")
        sm.levels = 2
        hd.rotation_euler.z = math.radians(-35)
        obs.append(hd)
    lz = z0 + foot_h + (h - foot_h) * fill
    rl = (r_foot * 1.05 + (r_top - r_foot * 1.05) * math.sin(fill * math.pi / 2) ** 0.8) - wall + 0.0004
    if liquid is not None:
        obs.append(M.cyl(name + "-liq", rl, 0.002, (0, 0, lz - 0.002), liquid, segs=64))
    if foam is not None:
        obs.append(M.sphere(name + "-esp", rl * 0.995, (0, 0, lz - 0.001), foam, scale=(1, 1, 0.08), subd=4, noise=0.02, seed=3))
    return obs, lz, rl


def glass_cup(c, r_top, h, r_bot, name="vaso", liquid=None, fill=0.8, wall=0.0025, ice=0, seed=0, layers=None):
    prof = [(0, 0), (r_bot, 0), (r_bot + 0.0015, 0.002)]
    for k in range(1, 7):
        t = k / 6
        prof.append((r_bot + (r_top - r_bot) * t, h * t))
    prof += [(r_top - wall * 0.5, h + 0.001), (r_top - wall, h)]
    for k in range(6, 0, -1):
        t = k / 6
        prof.append((r_bot + (r_top - r_bot) * t - wall, 0.008 + (h - 0.008) * t))
    prof.append((0, 0.008))
    obs = [M.lathe(name, prof, c["glass"], segs=64)]

    def rin(z):
        return r_bot + (r_top - r_bot) * (z / h) - wall - 0.0004

    zz = 0.0085
    for m, frac in (layers or ([(liquid, fill)] if liquid else [])):
        top = 0.0085 + (h - 0.0085) * frac
        prof_l = [(0, zz), (rin(zz), zz), (rin(top), top), (0, top)]
        obs.append(M.lathe(f"{name}-l{frac}", prof_l, m, segs=64, smooth=False))
        zz = top
    rng = np.random.default_rng(seed)
    for k in range(ice):
        s = rng.uniform(0.016, 0.021)
        z = zz - s * (0.3 + 0.8 * (k // 3))
        ang = k * 2.1 + rng.uniform(-0.3, 0.3)
        d = rin(z) - s * 0.75
        obs.append(M.box(f"{name}-hielo{k}", (s, s, s), (math.cos(ang) * d, math.sin(ang) * d, z), c["ice"], bevel=0.003, rot=rng.uniform(0, 1.5)))
    return obs, zz, rin(zz)


def plate(c, r=0.085, m=None, name="plato"):
    m = m or c["crema_esm"]
    return M.lathe(name, [(0, 0), (r * 0.55, 0), (r * 0.57, 0.003), (r * 0.62, 0.004), (r * 0.92, 0.01), (r, 0.014), (r + 0.002, 0.0155),
                          (r * 0.98, 0.0165), (r * 0.9, 0.0125), (r * 0.63, 0.0075), (r * 0.58, 0.0085), (0, 0.0085)], m, segs=80)


def spoon(c, x, y, z, rot=0.0):
    obs = [M.sphere("cuchara-c", 0.011, (x, y, z + 0.003), c["spoon"], scale=(1.4, 1, 0.3), subd=3)]
    t = M.tube("cuchara-m", [(x + 0.012, y, z + 0.003), (x + 0.04, y, z + 0.005), (x + 0.07, y, z + 0.007)], 0.002, c["spoon"], segs=8)
    obs.append(t)
    for o in obs:
        o.rotation_euler.z = rot
    return obs


def cinnamon(c, loc, rot=0.4, L=0.07):
    st = M.cyl("canela", 0.0045, L, (0, 0, 0), c["cinn"], segs=10, axis="X")
    st.location = loc
    st.rotation_euler = (0, -0.25, rot)
    return [st]


def whipped(c, loc, r=0.03):
    obs = []
    for k in range(6):
        rr = r * (1 - k * 0.15)
        obs.append(M.sphere(f"crema{k}", rr, (loc[0] + 0.002 * math.sin(k * 2), loc[1] + 0.002 * math.cos(k * 2), loc[2] + k * r * 0.32), c["whip"], scale=(1, 1, 0.45), subd=3, noise=0.12, seed=k))
    return obs


# ------------------------------------------------------------------ productos
def espresso(c):
    obs, lz, rl = cup(c, 0.031, 0.05, 0.017, c["porc"], liquid=c["coffee"], foam=c["crema"], fill=0.72)
    return obs + spoon(c, 0.035, -0.035, 0.009, rot=-0.5)


def americano(c):
    obs, lz, rl = cup(c, 0.042, 0.075, 0.025, c["terra"], liquid=c["coffee"], fill=0.85)
    obs.append(M.sphere("brillo-crema", rl * 0.6, (0.004, 0.003, lz - 0.0005), c["crema"], scale=(1, 1, 0.02), subd=3))
    return obs


def cortado(c):
    obs, lz, rl = glass_cup(c, 0.034, 0.075, 0.028, layers=[(c["coffee"], 0.28), (c["latte"], 0.72), (c["foam"], 0.82)])
    obs.append(plate(c, 0.06))
    for o in obs[:-1]:
        o.location.z += 0.0085
    return obs


def capuchino(c):
    obs, lz, rl = cup(c, 0.048, 0.062, 0.024, c["terra"], liquid=c["latte"], foam=None, fill=0.92)
    obs.append(M.sphere("espuma", rl * 0.8, (0.003, 0, lz - 0.001), c["foam"], scale=(1, 1, 0.09), subd=4, noise=0.06, seed=2))
    obs.append(M.sphere("cacao", rl * 0.35, (0.004, -0.002, lz + 0.0035), c["cocoa"], scale=(1, 1, 0.02), subd=3, noise=0.2, seed=5))
    return obs + spoon(c, 0.05, -0.05, 0.009, rot=-0.6)


def latte_vainilla(c):
    obs, lz, rl = glass_cup(c, 0.038, 0.12, 0.031, layers=[(c["latte"], 0.6), (c["milk"], 0.86), (c["foam"], 0.95)])
    obs += [M.box("servilleta", (0.11, 0.11, 0.003), (0, 0, -0.003), c["paper"], rot=0.3)]
    vain = M.cyl("vainilla", 0.0025, 0.12, (0.06, -0.03, 0.002), c["choco"], segs=8, axis="X")
    vain.rotation_euler.z = 0.5
    obs.append(vain)
    return obs


def moka(c):
    obs, lz, rl = cup(c, 0.044, 0.09, 0.028, c["crema_esm"], saucer=True, liquid=c["choco"], fill=0.95)
    obs += whipped(c, (0, 0, lz), rl * 0.85)
    for k in range(5):  # hilos de chocolate
        a0 = k * 1.3
        pts = [(math.cos(a0 + t) * rl * 0.6 * (1 - t / 4), math.sin(a0 + t) * rl * 0.6 * (1 - t / 4), lz + rl * 0.42 + t * 0.006) for t in np.linspace(0, 2.2, 8)]
        obs.append(M.tube(f"hilo{k}", pts, 0.0014, c["choco"], segs=6))
    return obs


def cafe_olla(c):
    prof = [(0, 0), (0.026, 0), (0.03, 0.004), (0.042, 0.03), (0.044, 0.05), (0.04, 0.07), (0.037, 0.078), (0.04, 0.086), (0.041, 0.088),
            (0.038, 0.088), (0.035, 0.078), (0.038, 0.07), (0.041, 0.05), (0.039, 0.03), (0.027, 0.006), (0, 0.006)]
    obs = [M.lathe("jarrito", prof, c["barro"], segs=64)]
    obs.append(M.cyl("cafe", 0.0365, 0.002, (0, 0, 0.074), c["coffee"], segs=48))
    pts = [(0.039, 0, 0.074), (0.055, 0, 0.07), (0.058, 0, 0.045), (0.045, 0, 0.028)]
    hd = M.tube("asa", pts, 0.0045, c["barro"], segs=10)
    hd.modifiers.new("s", "SUBSURF").levels = 2
    obs.append(hd)
    obs += cinnamon(c, (-0.01, 0.005, 0.072), rot=0.6, L=0.085)
    obs.append(M.box("tabla", (0.16, 0.12, 0.012), (0, 0, -0.012), c["wood"], bevel=0.002, rot=0.25))
    for k, (x, y) in enumerate(((0.065, -0.035), (0.07, -0.02))):
        pc = M.cyl(f"piloncillo{k}", 0.012, 0.016, (x, y, 0), c["crust"], segs=6, r2=0.008)
        obs.append(pc)
    return obs


def v60(c):
    obs, lz, rl = glass_cup(c, 0.05, 0.085, 0.05, name="server", liquid=c["tea"], fill=0.45)
    prof = [(0.012, 0.085), (0.034, 0.085), (0.034, 0.092), (0.016, 0.092), (0.06, 0.15), (0.062, 0.155), (0.058, 0.155), (0.0135, 0.094)]
    obs.append(M.lathe("v60", prof, c["porc"], segs=64))
    obs.append(M.lathe("filtro", [(0.0145, 0.096), (0.056, 0.152), (0.058, 0.16)], c["paper"], segs=48, smooth=True))
    obs.append(M.sphere("cama", 0.048, (0, 0, 0.142), c["cocoa"], scale=(1, 1, 0.12), subd=3, noise=0.05, seed=4))
    hd = M.tube("asa-v60", [(0.045, 0, 0.14), (0.068, 0, 0.138), (0.068, 0, 0.115), (0.048, 0, 0.112)], 0.004, c["porc"], segs=10)
    obs.append(hd)
    return obs


def chemex(c):
    prof_o = [(0, 0), (0.06, 0), (0.064, 0.01), (0.062, 0.06), (0.028, 0.1), (0.024, 0.11), (0.032, 0.14), (0.058, 0.2), (0.06, 0.205)]
    prof_i = [(0.057, 0.205), (0.055, 0.2), (0.029, 0.142), (0.021, 0.11), (0.025, 0.1), (0.059, 0.06), (0.061, 0.012), (0, 0.004)]
    obs = [M.lathe("chemex", prof_o + prof_i, c["glass"], segs=72)]
    obs.append(M.lathe("cafe", [(0, 0.0045), (0.06, 0.0045), (0.061, 0.012), (0.06, 0.05), (0, 0.05)], c["tea"], segs=64, smooth=False))
    obs.append(M.lathe("collar", [(0.0275, 0.098), (0.035, 0.098), (0.04, 0.123), (0.03, 0.123)], c["wood"], segs=48, smooth=False))
    obs.append(M.cyl("tira", 0.0315, 0.004, (0, 0, 0.11), c["leather"], segs=40))
    obs.append(M.sphere("bolita", 0.006, (0.035, -0.012, 0.108), c["wood"], subd=2))
    obs.append(M.lathe("filtro", [(0.023, 0.15), (0.058, 0.215), (0.06, 0.218)], c["paper"], segs=48))
    return obs


def prensa(c):
    obs, lz, rl = glass_cup(c, 0.042, 0.16, 0.042, name="jarra", liquid=c["coffee"], fill=0.8)
    for z in (0.0, 0.155):
        obs.append(M.cyl(f"aro{z}", 0.0445, 0.008, (0, 0, z), c["steel"], segs=48, cap=False))
    obs.append(M.cyl("base", 0.046, 0.006, (0, 0, -0.003), c["steel"], segs=48))
    obs.append(M.cyl("tapa", 0.046, 0.012, (0, 0, 0.163), c["steel"], segs=48, r2=0.04))
    obs.append(M.cyl("varilla", 0.0028, 0.05, (0, 0, 0.175), c["steel"], segs=12))
    obs.append(M.sphere("perilla", 0.009, (0, 0, 0.228), c["black"], subd=3))
    for k in (-1, 1):
        obs.append(M.box(f"marco{k}", (0.006, 0.004, 0.16), (k * 0.044, 0, 0.0), c["steel"]))
    hd = M.tube("asa", [(0.046, 0, 0.14), (0.075, 0, 0.135), (0.078, 0, 0.04), (0.046, 0, 0.03)], 0.006, c["black"], segs=10)
    hd.modifiers.new("s", "SUBSURF").levels = 2
    obs.append(hd)
    obs.append(M.cyl("capa-crema", rl, 0.006, (0, 0, lz - 0.001), c["crema"], segs=48))
    return obs


def aeropress(c):
    obs, lz, rl = cup(c, 0.042, 0.08, 0.026, c["porc"], saucer=False, liquid=c["coffee"], fill=0.6)
    obs.append(M.cyl("camara", 0.033, 0.1, (0, 0, 0.083), c["gray"], segs=48))
    obs.append(M.cyl("aletas", 0.05, 0.006, (0, 0, 0.083), c["gray"], segs=6))
    obs.append(M.cyl("tapa", 0.036, 0.014, (0, 0, 0.078), c["black"], segs=48))
    obs.append(M.cyl("embolo", 0.029, 0.09, (0, 0, 0.17), c["black"], segs=48))
    obs.append(M.cyl("sello", 0.034, 0.004, (0, 0, 0.258), c["black"], segs=48))
    return obs


def cold_brew(c):
    obs, lz, rl = glass_cup(c, 0.038, 0.14, 0.03, liquid=c["coffee"], fill=0.85, ice=5, seed=3)
    obs.append(M.tube("popote", [(0.012, 0.006, 0.01), (0.024, 0.012, 0.18)], 0.0035, c["black"], segs=10))
    obs.append(M.box("posavaso", (0.09, 0.09, 0.004), (0, 0, -0.004), c["leather"], rot=0.2))
    return obs


def chocolate(c):
    obs, lz, rl = cup(c, 0.044, 0.085, 0.03, c["terra"], saucer=True, liquid=c["choco"], fill=0.9)
    obs.append(M.sphere("espuma", rl * 0.7, (0, 0, lz - 0.0006), c["cocoa"], scale=(1, 1, 0.05), subd=3, noise=0.1, seed=6))
    obs += cinnamon(c, (0.07, -0.04, 0.012), rot=-0.3, L=0.06)
    return obs


def chai(c):
    obs, lz, rl = cup(c, 0.046, 0.08, 0.028, c["sage"], liquid=c["chai"], foam=None, fill=0.92)
    obs.append(M.sphere("espuma", rl * 0.95, (0, 0, lz - 0.001), c["foam"], scale=(1, 1, 0.08), subd=4, noise=0.03, seed=8))
    obs.append(M.sphere("canela-polvo", rl * 0.45, (-0.006, 0.004, lz + 0.0038), c["cocoa"], scale=(1, 1, 0.015), subd=3, noise=0.3, seed=9))
    obs.append(M.sphere("anis", 0.009, (0.006, -0.004, lz + 0.006), c["cinn"], scale=(1, 1, 0.3), subd=1))
    return obs


def te_hierbas(c):
    obs, lz, rl = cup(c, 0.04, 0.055, 0.024, c["porc"], liquid=c["tea"], fill=0.85)
    for o in obs:
        o.location.x += 0.055
    prof = [(0, 0), (0.035, 0), (0.05, 0.03), (0.052, 0.055), (0.042, 0.085), (0.03, 0.09), (0.028, 0.095), (0, 0.095)]
    pot = M.lathe("tetera", prof, c["crema_esm"], segs=64)
    pot.location.x = -0.05
    obs.append(pot)
    obs.append(M.lathe("tapa", [(0, 0.095), (0.03, 0.095), (0.026, 0.104), (0.012, 0.11), (0.007, 0.118), (0, 0.12)], c["crema_esm"], segs=48, loc=(-0.05, 0, 0)))
    obs.append(M.tube("pico", [(-0.005, 0, 0.03), (0.02, 0, 0.06), (0.03, 0, 0.085)], 0.007, c["crema_esm"], segs=12))
    hd = M.tube("asa-t", [(-0.095, 0, 0.075), (-0.12, 0, 0.07), (-0.12, 0, 0.03), (-0.098, 0, 0.022)], 0.0055, c["crema_esm"], segs=10)
    hd.modifiers.new("s", "SUBSURF").levels = 2
    obs.append(hd)
    for k in range(4):
        lf = M.sphere(f"hoja{k}", 0.012, (0.02 + k * 0.012, -0.07 + (k % 2) * 0.01, 0.003), c["mint"], scale=(1, 0.5, 0.12), subd=2)
        lf.rotation_euler.z = k * 0.7
        obs.append(lf)
    return obs


def limonada(c):
    obs, lz, rl = glass_cup(c, 0.04, 0.15, 0.032, liquid=c["lemonade"], fill=0.82, ice=6, seed=5)
    sl = M.cyl("rodaja", 0.024, 0.005, (0, 0, 0), c["lemon"], segs=32, axis="Y")
    sl.location = (0.03, 0, 0.142)
    obs.append(sl)
    rd = M.cyl("rodaja-c", 0.0255, 0.0045, (0, 0, 0), c["rind"], segs=32, axis="Y", cap=False)
    rd.location = (0.03, 0.0003, 0.142)
    obs.append(rd)
    obs.append(M.sphere("hierbabuena", 0.01, (-0.01, 0.01, lz + 0.004), c["herb"], scale=(1.4, 0.7, 0.2), subd=2))
    obs.append(M.box("posavaso", (0.09, 0.09, 0.004), (0, 0, -0.004), c["wood"], rot=0.4))
    return obs


def matcha(c):
    obs, lz, rl = glass_cup(c, 0.038, 0.11, 0.032, layers=[(c["milk"], 0.45), (c["matcha"], 0.82), (c["foam"], 0.9)], ice=0)
    return obs


def concha(c):
    obs = [plate(c, 0.085)]
    obs.append(M.sphere("pan", 0.047, (0, 0, 0.0085), c["crust"], scale=(1, 1, 0.48), subd=4, noise=0.03, seed=11))
    top = M.sphere("cubierta", 0.046, (0, 0, 0.014), c["sugar"], scale=(1, 1, 0.47), subd=5, noise=0.02, seed=12)
    obs.append(top)
    # surcos de la cubierta en abanico (concha)
    ox = -0.043  # los surcos salen de un punto de la orilla, en abanico, como la concha de mar
    for k in range(13):
        a0 = -1.05 + k * 2.1 / 12
        pts = []
        for t in np.linspace(0.08, 1.0, 16):
            x = ox + math.cos(a0) * 0.09 * t
            y = math.sin(a0) * 0.09 * t
            r = math.hypot(x, y) / 0.046
            if r > 0.93:
                break
            z = 0.014 + 0.0216 * math.sqrt(max(0.0, 1 - r ** 2)) + 0.0004
            pts.append((x, y, z))
        if len(pts) > 2:
            obs.append(M.tube(f"surco{k}", pts, 0.0009, c["crust"], segs=6))
    return obs


def croissant(c):
    obs = [plate(c, 0.09)]
    n = 13
    for k in range(n):
        t = k / (n - 1)
        ang = math.radians(-78 + 156 * t)
        R = 0.058
        rr = 0.007 + 0.022 * math.sin(math.pi * t) ** 1.5
        x, y = math.sin(ang) * R, -math.cos(ang) * R + 0.03
        s = M.sphere(f"seg{k}", rr, (0, 0, 0), c["crust"], scale=(1.0, 0.62, 0.8), subd=3, noise=0.06, seed=20 + k)
        s.rotation_euler.z = ang  # el eje largo de cada rollo sigue la curva
        s.location = (x, y, 0.0085 + rr * 0.75)
        obs.append(s)
    return obs


def pan_elote(c):
    obs = [plate(c, 0.085)]
    obs.append(M.box("rebanada", (0.08, 0.06, 0.032), (0, 0, 0.0085), c["elote"], bevel=0.004, rot=0.3))
    obs.append(M.box("costra", (0.082, 0.062, 0.006), (0, 0, 0.0405), c["elote_top"], bevel=0.003, rot=0.3))
    rng = np.random.default_rng(4)
    for k in range(10):
        x, y = rng.uniform(-0.03, 0.03), rng.uniform(-0.02, 0.02)
        obs.append(M.sphere(f"grano{k}", 0.0035, (x * math.cos(0.3) - y * math.sin(0.3), x * math.sin(0.3) + y * math.cos(0.3), 0.0465), c["lemcream"], scale=(1, 0.8, 0.6), subd=2))
    return obs


def rol_canela(c):
    obs = [plate(c, 0.09)]
    pts = []
    for t in np.linspace(0, 3.2 * 2 * math.pi, 90):
        r = 0.006 + 0.0062 * t / math.pi
        pts.append((math.cos(t) * r, math.sin(t) * r, 0.0215))
    sp = M.tube("espiral", pts, 0.0125, c["crust"], segs=12)
    sp.scale.z = 1.0
    obs.append(sp)
    obs.append(M.cyl("relleno", 0.06, 0.015, (0, 0, 0.0095), c["cinn"], segs=48))
    for k in range(6):  # hilos de glaseado en zigzag
        y = -0.04 + k * 0.016
        w = math.sqrt(max(0.0, 0.05 ** 2 - y ** 2))
        pts = [(x, y + 0.004 * math.sin(x * 160), 0.0345 + 0.004 * (1 - abs(x) / 0.06)) for x in np.linspace(-w, w, 14)]
        obs.append(M.tube(f"glas{k}", pts, 0.0022, c["glaze"], segs=8))
    return obs


def brownie(c):
    obs = [plate(c, 0.085)]
    obs.append(M.box("brownie", (0.062, 0.062, 0.03), (0, 0, 0.0085), c["brownie"], bevel=0.003, rot=0.5))
    obs.append(M.box("costra", (0.0625, 0.0625, 0.004), (0, 0, 0.0385), c["cocoa"], bevel=0.0025, rot=0.5))
    for k, (x, y) in enumerate(((0.045, -0.035), (-0.04, -0.045), (0.05, 0.02))):
        obs.append(M.box(f"migaja{k}", (0.006, 0.005, 0.004), (x, y, 0.0085), c["brownie"], bevel=0.001, rot=k))
    return obs


def pay_limon(c):
    import bmesh as bm_

    obs = [plate(c, 0.09)]

    def wedge(name, r, z0, h, m, a0=-0.42, a1=0.42, round_top=0.0):
        bm = bm_.new()
        pts = [(0.0, 0.0)] + [(math.cos(t) * r, math.sin(t) * r) for t in np.linspace(a0, a1, 14)]
        bot = [bm.verts.new((x - r * 0.45, y, z0)) for x, y in pts]
        top = [bm.verts.new((x - r * 0.45, y, z0 + h)) for x, y in pts]
        bm.faces.new(bot[::-1])
        bm.faces.new(top)
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((bot[i], bot[j], top[j], top[i]))
        ob = M._obj(name, bm, m)
        bv = ob.modifiers.new("bv", "BEVEL")
        bv.width = 0.0015
        bv.segments = 2
        return ob

    obs.append(wedge("base", 0.085, 0.0085, 0.009, c["cookie"]))
    obs.append(wedge("crema", 0.084, 0.0175, 0.024, c["lemcream"]))
    rng = np.random.default_rng(9)
    for k in range(16):  # picos de merengue tostado
        t = rng.uniform(-0.35, 0.35)
        d = rng.uniform(0.014, 0.075)
        x, y = math.cos(t) * d - 0.085 * 0.45, math.sin(t) * d
        obs.append(M.sphere(f"mer{k}", rng.uniform(0.008, 0.012), (x, y, 0.0405), c["meringue"], scale=(1, 1, 1.1), subd=3, noise=0.2, seed=k))
    obs.append(M.sphere("limon", 0.009, (0.04, 0.05, 0.0085), c["rind"], scale=(1.4, 1, 0.5), subd=2))
    return obs


ITEMS = {
    "espresso": espresso, "americano": americano, "cortado": cortado, "capuchino": capuchino, "latte-vainilla": latte_vainilla,
    "moka": moka, "cafe-olla": cafe_olla, "v60": v60, "chemex": chemex, "prensa": prensa, "aeropress": aeropress, "cold-brew": cold_brew,
    "chocolate": chocolate, "chai": chai, "te-hierbas": te_hierbas, "limonada": limonada, "matcha": matcha, "concha": concha,
    "croissant": croissant, "pan-elote": pan_elote, "rol-canela": rol_canela, "brownie": brownie, "pay-limon": pay_limon,
}

TALL = {"v60", "chemex", "prensa", "aeropress", "cold-brew", "limonada", "latte-vainilla", "matcha"}

M.reset()
M.studio("product", samples=a.samples, width=a.width, height=a.height, warm="#fff0dc")
slugs = [s for s in ITEMS if not a.only or s in a.only.split(",")]
for slug in slugs:
    M.clear_mats()
    c = C()
    obs = ITEMS[slug](c)
    shot = dict(el=18 if slug in TALL else 30, az=-28, fov=26, fill=1.12 if slug in TALL else 1.02)
    M.finish_parts(obs, a, slug, shot)
print("cafecito-menu: listo en", a.out)
