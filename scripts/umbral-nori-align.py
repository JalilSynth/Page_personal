# Alinea fotos generadas de Umbral Nori al viewBox 400×400 del sitio. 0 créditos: solo procesa.
#
# Uso (desde la raíz): python scripts/umbral-nori-align.py [id-del-platillo ...]
#
# Entrada: referencias/umbral-nori/crudas/<id>/<nombre>.png (git-ignorado), una foto por capa o «full»,
#   con cualquier fondo: se quita con rembg (modelo isnet-general-use, CPU; `pip install "rembg[cpu]"`) y se
#   guarda en caché en referencias/umbral-nori/sinfondo/<id>/<nombre>.png.
# Salida: referencias/umbral-nori/recortes/<id>/<nombre>.png, 1024² con alfa, escalada y centrada en la
#   posición ARMADA de la capa (la misma que usa place() en src/lib/umbral-nori-art.ts). Después:
#   node scripts/umbral-nori-assets.mjs
#
# Arroz y nori de los rollos se reusan del rollo Umbral (mismo arroz, misma alga): si un rollo no trae
# <k>-rice.png o <k>-nori.png en crudas/, se copian de recortes/umbral/.
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path('referencias/umbral-nori')
RAW, OUT = ROOT / 'crudas', ROOT / 'recortes'
SIZE = 1024
K = SIZE / 400

# Debe coincidir con THICK y place() de src/lib/umbral-nori-art.ts.
THICK = {'rice': 30, 'nori': 6, 'filling': 22, 'tempura': 14, 'topping-fish': 12, 'topping-avocado': 12, 'batter': 16}

# Ancho objetivo (unidades del viewBox) por tipo de capa, medido sobre los recortes del rollo Umbral.
WIDTH = {
    'herb': 150, 'seeds': 170, 'sauce': 200, 'topping-fish': 232, 'topping-avocado': 232, 'tempura': 236,
    'rice': 224, 'nori': 228, 'filling': 196, 'shrimp': 250, 'batter': 240, 'squid': 250, 'citrus': 120,
    'skewer': 300, 'cheese': 150, 'panko': 230, 'mochi': 200, 'cream': 112,
}
# Capas planas que la IA a veces entrega vistas desde arriba (círculo): se achatan a la perspectiva de 3/4 del
# aro de arroz (alto / ancho máximo), para que se vean como las del rollo Umbral.
FLAT = {'seeds': 0.5, 'herb': 0.6, 'sauce': 0.55, 'topping-fish': 0.62, 'topping-avocado': 0.62, 'tempura': 0.62}
# Desplazamiento vertical del centro visual respecto a place().y (las capas gruesas se ven en 3/4).
DY_THICK = 32


def dishes():
    """Lee los platillos de src/lib/umbral-nori.ts vía un volcado JSON (lo genera umbral-nori-dump)."""
    return json.loads(Path('referencias/umbral-nori/platillos.json').read_text(encoding='utf-8'))


def place(d):
    layers = d['layers']
    n = len(layers)
    ys = [0.0] * n
    top = 268 if d['cat'] == 'rollos' else 230
    for k in range(n - 1, -1, -1):
        t = THICK.get(layers[k]['kind'], 0)
        if d['cat'] != 'rollos':
            ys[k] = 210
            continue
        if t:
            top -= t
            ys[k] = top
        else:
            ys[k] = top - 3
    if d['cat'] == 'postres':
        ys = [230 if l['kind'] == 'mochi' else 212 for l in d['layers']]
    return ys


_SESSION = None


def cut_background(im: Image.Image) -> Image.Image:
    """Recorta el platillo con rembg (isnet-general-use, local y gratis): las fotos llegan con fondo blanco
    o negro, a veces mezclado, y un relleno por color no basta. Si ya traen alfa útil, se respeta."""
    global _SESSION
    im = im.convert('RGBA')
    if (np.asarray(im)[..., 3] < 250).mean() > 0.05:
        return im
    from rembg import new_session, remove  # pip install "rembg[cpu]"
    if _SESSION is None:
        _SESSION = new_session('isnet-general-use')
    return remove(im, session=_SESSION)


def cut_cached(src: Path) -> Image.Image:
    """cut_background con caché en sinfondo/ (rembg tarda unos segundos por foto)."""
    cache = ROOT / 'sinfondo' / src.parent.name / src.name
    if cache.exists() and cache.stat().st_mtime >= src.stat().st_mtime:
        return Image.open(cache).convert('RGBA')
    out = cut_background(Image.open(src))
    cache.parent.mkdir(parents=True, exist_ok=True)
    out.save(cache)
    return out


def fit(im: Image.Image, cx: float, cy: float, w: float, max_h: float | None = None, flat: float | None = None) -> Image.Image:
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 40)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    crop = im.crop(box)
    s = (w * K) / crop.width
    if max_h and crop.height * s > max_h * K:
        s = (max_h * K) / crop.height
    sy = s
    if flat and crop.height / crop.width > flat:
        sy = s * flat * crop.width / crop.height
    crop = crop.resize((max(1, round(crop.width * s)), max(1, round(crop.height * sy))), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.alpha_composite(crop, (round(cx * K - crop.width / 2), round(cy * K - crop.height / 2)))
    return canvas


def main(ids):
    data = {d['id']: d for d in dishes()}
    for did in ids or sorted(p.name for p in RAW.iterdir() if p.is_dir()):
        d = data[did]
        ys = place(d)
        (OUT / did).mkdir(parents=True, exist_ok=True)
        for k, layer in enumerate(d['layers']):
            name = f"{k}-{layer['kind']}"
            src = RAW / did / f'{name}.png'
            if not src.exists():
                if d['cat'] == 'rollos' and layer['kind'] in ('rice', 'nori') and did != 'umbral':
                    shutil.copy(OUT / 'umbral' / f'{k}-{layer["kind"]}.png', OUT / did / f'{name}.png')
                    print(f'  = {did}/{name} (del Umbral)')
                continue
            kind = layer['kind']
            t = THICK.get(kind, 0)
            cy = ys[k] + (t / 2 + DY_THICK if t else 0)
            if d['cat'] == 'entradas':
                cy = 215
            if d['cat'] == 'postres':
                cy = 250 if kind == 'mochi' else 215
            max_h = 150 if d['cat'] != 'rollos' else 170
            img = fit(cut_cached(src), 175, cy, WIDTH.get(kind, 220), max_h=max_h,
                      flat=FLAT.get(kind) if d['cat'] == 'rollos' else None)
            img.save(OUT / did / f'{name}.png')
            print(f'  ✓ {did}/{name}')
        src = RAW / did / 'full.png'
        if src.exists():
            # el platillo armado ocupa casi todo el cuadro, como el full del Umbral (348 de ancho, centro 200)
            img = fit(cut_cached(src), 200, 200, 348, max_h=372)
            img.save(OUT / did / 'full.png')
            print(f'  ✓ {did}/full')


if __name__ == '__main__':
    main(sys.argv[1:])
