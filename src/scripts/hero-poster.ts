/**
 * Póster calculado del hero (2026-12-12): el primer cuadro de la escena 3D dibujado en 2D,
 * sin three.js, antes (o justo después) del primer render. Plan: docs/plans/2026-12-12-mejoras-venta.md §9 (12, opción b).
 * Doc: docs/features/2026-12-12-hero-poster-calculado.md.
 *
 * Usa la misma cámara, el mismo encuadre de Júpiter, la misma fecha y las mismas semillas que
 * src/scene/hero.ts (src/lib/hero-view.ts). Tres capas, para que el cambio a la escena no se note:
 *   - sky: el cielo real (still-eq-*.webp, el mismo de la vista fija) con la misma cámara y la misma
 *     exposición que skymap.ts, más el halo del Sol (aditivo). Se queda debajo del canvas 3D
 *     (transparente) hasta que llega el cielo de la escena.
 *   - static: órbitas, Sol y planetas (casi no se mueven): se quitan cuando el canvas 3D ya entró.
 *   - moving: cinturón lejano y rocas del primer plano (se mueven rápido): se funden a la vez que entra el 3D.
 *
 * Sin el detalle de los shaders: el Sol lleva granulación aproximada (el patrón del shader depende
 * del reloj), el halo va sin llamaradas animadas y los planetas con sus colores planos (las texturas
 * KTX2 llegan después también en la escena).
 */
import { rng } from '../lib/sky';
import { stillSkyBitmap, stillSkyUrl } from '../lib/still-sky';
import { PLANETS, SUN_R, SUN_ROT_DAYS, dayAt, dist, orbitAngle, size, spinAngle, type Look } from '../lib/orbits';
import { DEFAULTS, createBodies } from '../lib/sim';
import { eclipticToScene, transpose } from '../lib/celestial';
import { STORM, createStorms } from '../lib/storms';
import type { Rect } from '../lib/orbits';
import {
  BODY_SEED, H, NEAR, NEAR0, NEAR1, SCENE_SEED, STORM_SEED,
  cameraTarget, frameCamLon, haloFit, isSmall, makeCam, rayAt, rockSurface, sceneSeeds, sceneDpr, smoothstep, toView, v3,
  type Cam, type V3,
} from '../lib/hero-view';

/** Exposición del cielo (skymap.ts: SKY_GAIN). */
const SKY_GAIN = 0.45;
/** Mismo archivo que la vista fija de skymap.ts (skyFiles(true, small)). */
export const posterSkyFile = stillSkyUrl;

/**
 * El póster calculado no pudo dibujarse: se oculta y entra el SVG de siempre, que vive en el
 * <noscript data-poster-fallback> de al lado (con JS el navegador lo deja como texto sin parsear;
 * su imagen se baja solo en este caso).
 */
export function posterFailed(root: HTMLElement) {
  root.classList.add('is-failed');
  const ns = root.parentElement?.querySelector<HTMLElement>('noscript[data-poster-fallback]');
  if (!ns || ns.nextElementSibling?.matches('[data-poster-svg]')) return;
  ns.insertAdjacentHTML('afterend', ns.textContent ?? '');
}

// ---------- color (mismas fórmulas que three: sRGB ↔ lineal, HSL en lineal) ----------
type RGB = [number, number, number];
const toLin = (c: number) => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055);
const hexLin = (hex: string): RGB => {
  const h = hex.trim().replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return [toLin(((n >> 16) & 255) / 255), toLin(((n >> 8) & 255) / 255), toLin((n & 255) / 255)];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: RGB, b: RGB): RGB => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const scale = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** Sombra (lado de noche) de hero.ts: un tercio de la luz, con el tono corrido hacia el violeta. */
function shadeOf(c: RGB): RGB {
  const [r, g, b] = c;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (min + max) / 2;
  if (min !== max) {
    const d = max - min;
    s = l <= 0.5 ? d / (max + min) : d / (2 - max - min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  const dh = ((0.72 - h + 1.5) % 1) - 0.5;
  const H2 = (h + 0.07 * Math.sign(dh) * Math.min(1, Math.abs(dh) * 6) + 1) % 1;
  const S2 = Math.min(1, Math.max(0, Math.min(1, s * 1.1)));
  const L2 = Math.min(1, Math.max(0, l * 0.34));
  if (S2 === 0) return [L2, L2, L2];
  const hue = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t);
    return p;
  };
  const hh = ((H2 % 1) + 1) % 1;
  const p = L2 <= 0.5 ? L2 * (1 + S2) : L2 + S2 - L2 * S2;
  const q = 2 * L2 - p;
  return [hue(q, p, hh + 1 / 3), hue(q, p, hh), hue(q, p, hh - 1 / 3)];
}

/** Toon de 3 tonos de hero.ts (cel): día con tinte del Sol, franja del terminador y noche. */
function toon(L: RGB, S: RGB, tint: RGB, d: number, thr: number): RGB {
  if (d > thr + 0.18) {
    let day = mix(L, mul(L, tint), 0.22);
    if (d > thr + 0.82) day = mix(day, tint, 0.18);
    return day;
  }
  return d > thr - 0.04 ? mix(S, L, 0.55) : S;
}

// ---------- rotaciones ----------
const rotY = (v: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]]; };
const rotZ = (v: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]]; };
/** Cuaternión (x, y, z, w) aplicado a v. */
const rotQ = (v: V3, x: number, y: number, z: number, w: number): V3 => {
  const ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};

// ---------- ruido (aproximación del shader del Sol: mismo carácter, otro patrón) ----------
const h3 = (x: number, y: number, z: number) => {
  let px = x * 0.3183099 + 0.1, py = y * 0.3183099 + 0.1, pz = z * 0.3183099 + 0.1;
  px = (px - Math.floor(px)) * 17; py = (py - Math.floor(py)) * 17; pz = (pz - Math.floor(pz)) * 17;
  const v = px * py * pz * (px + py + pz);
  return v - Math.floor(v);
};
function n3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = h3(ix, iy, iz), b = h3(ix + 1, iy, iz), c = h3(ix, iy + 1, iz), d = h3(ix + 1, iy + 1, iz);
  const e = h3(ix, iy, iz + 1), f = h3(ix + 1, iy, iz + 1), g = h3(ix, iy + 1, iz + 1), k = h3(ix + 1, iy + 1, iz + 1);
  const x0 = a + (b - a) * fx, x1 = c + (d - c) * fx, x2 = e + (f - e) * fx, x3 = g + (k - g) * fx;
  const y0 = x0 + (x1 - x0) * fy, y1 = x2 + (x3 - x2) * fy;
  return y0 + (y1 - y0) * fz;
}
function fbm(x: number, y: number, z: number, oct = 4) {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; }
  return s;
}
const fract = (v: number) => v - Math.floor(v);
/** F1 y F2 de Voronoi 3D con puntos fijos (la convección del shader, congelada). */
function vor(x: number, y: number, z: number): [number, number] {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  let d1 = 8, d2 = 8;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j, cz = iz + k;
    const ox = fract(Math.sin(cx * 127.1 + cy * 311.7 + cz * 74.7) * 43758.5453);
    const oy = fract(Math.sin(cx * 269.5 + cy * 183.3 + cz * 246.1) * 43758.5453);
    const oz = fract(Math.sin(cx * 113.5 + cy * 271.9 + cz * 124.6) * 43758.5453);
    const rx = i + 0.5 + 0.45 * Math.sin(6.2831 * ox) - fx, ry = j + 0.5 + 0.45 * Math.sin(6.2831 * oy) - fy, rz = k + 0.5 + 0.45 * Math.sin(6.2831 * oz) - fz;
    const d = rx * rx + ry * ry + rz * rz;
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return [Math.sqrt(d1), Math.sqrt(d2)];
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- geometría ----------
/** Vértices (no indexados) de IcosahedronGeometry(1, detail) de three: 20 caras subdivididas. */
function icosphere(detail: number): V3[] {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1];
  const idx = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const P = (i: number): V3 => [v[i * 3]!, v[i * 3 + 1]!, v[i * 3 + 2]!];
  const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const out: V3[] = [];
  const cols = detail + 1;
  for (let f = 0; f < idx.length; f += 3) {
    const a = P(idx[f]!), b = P(idx[f + 1]!), c = P(idx[f + 2]!);
    const g: V3[][] = [];
    for (let i = 0; i <= cols; i++) {
      g[i] = [];
      const aj = lerp(a, c, i / cols), bj = lerp(b, c, i / cols);
      const rows = cols - i;
      for (let j = 0; j <= rows; j++) g[i]![j] = j === 0 && i === cols ? aj : lerp(aj, bj, j / rows);
    }
    for (let i = 0; i < cols; i++) for (let j = 0; j < 2 * (cols - i) - 1; j++) {
      const k = Math.floor(j / 2);
      if (j % 2 === 0) out.push(g[i]![k + 1]!, g[i + 1]![k]!, g[i]![k]!);
      else out.push(g[i]![k + 1]!, g[i + 1]![k + 1]!, g[i + 1]![k]!);
    }
  }
  return out.map((p) => v3.norm(p));
}

/** Roca de hero.ts (lump): posiciones deformadas, normales de la misma superficie y tono del cráter. */
function lump(seed: number, detail: number, craters: { c: V3; R: number; d: number }[]) {
  const surf = rockSurface(seed, craters);
  const base = icosphere(detail);
  const pos: V3[] = [], nrm: V3[] = [], tone: number[] = [];
  const e = 0.02;
  for (const n of base) {
    let t1: V3 = [n[1], -n[0], 0];
    if (t1[0] * t1[0] + t1[1] * t1[1] < 1e-4) t1 = [0, n[2], -n[1]];
    t1 = v3.norm(t1);
    const t2 = v3.cross(n, t1);
    const a = surf(n);
    const b = v3.sub(surf(v3.norm([n[0] + t1[0] * e, n[1] + t1[1] * e, n[2] + t1[2] * e])), a);
    const c = v3.sub(surf(v3.norm([n[0] + t2[0] * e, n[1] + t2[1] * e, n[2] + t2[2] * e])), a);
    let q = v3.norm(v3.cross(b, c));
    if (v3.dot(q, n) < 0) q = [-q[0], -q[1], -q[2]];
    pos.push(a);
    nrm.push(q);
    tone.push(craters.some((cr) => Math.acos(Math.min(1, v3.dot(n, cr.c))) / cr.R < 0.82) ? 0.62 : 1);
  }
  return { pos, nrm, tone };
}

// ---------- intersecciones ----------
/** Distancia a lo largo del rayo a la esfera (o −1). Con `far`, la cara de atrás. */
function hitSphere(o: V3, d: V3, c: V3, r: number, far = false): number {
  const ox = o[0] - c[0], oy = o[1] - c[1], oz = o[2] - c[2];
  const b = ox * d[0] + oy * d[1] + oz * d[2];
  const k = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - k;
  if (disc < 0) return -1;
  const s = Math.sqrt(disc);
  const t = far ? -b + s : -b - s;
  return t > NEAR ? t : -1;
}

export interface PosterHandle {
  /** Vuelve a calcular el póster (cambio de tamaño o de la placa). */
  redraw(): void;
  destroy(): void;
}

export interface PosterOpts {
  /** La sección del hero. */
  host: HTMLElement;
  /** Canvas de la escena 3D: el póster mide lo mismo que él. */
  sceneCanvas: HTMLCanvasElement;
  /** Contenedor con los tres canvas (data-layer = sky | static | moving). */
  root: HTMLElement;
  start: Date;
  /** Se llama cuando el póster ya está pintado (sin cielo todavía). */
  onPaint?: () => void;
}

const yieldTask = () => new Promise<void>((r) => {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (s?.yield) s.yield().then(r);
  else setTimeout(r, 0);
});

/**
 * Presupuesto de tiempo: el cálculo se reparte en tareas de ≤ 6 ms (≈ 25 ms con la CPU ×4 de
 * Lighthouse), así no hay tareas largas en el arranque. tick() devuelve true si hay que abandonar.
 */
class Budget {
  private t0 = performance.now();
  constructor(private readonly stop: () => boolean) {}
  async tick(): Promise<boolean> {
    if (performance.now() - this.t0 > 6) {
      await yieldTask();
      this.t0 = performance.now();
    }
    return this.stop();
  }
}

/**
 * Todos los canvas del póster van en memoria (willReadFrequently): sin lienzos de GPU no hay
 * lecturas ni subidas síncronas que dejen al hilo principal esperando al proceso de la GPU
 * (con SwiftShader, como en Lighthouse, eran tareas de ~450 ms).
 */
const CTX: CanvasRenderingContext2DSettings = { willReadFrequently: true };

const offscreen = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
};

/** Lienzos: tamaño CSS del canvas 3D, resolución propia. */
function fitCanvas(c: HTMLCanvasElement, w: number, h: number, k: number) {
  const W = Math.max(1, Math.round(w * k)), Hh = Math.max(1, Math.round(h * k));
  if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
  const g = c.getContext('2d', CTX)!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, W, Hh);
  return g;
}

/** Recorte del cielo equirectangular (filas y columnas que cubre la vista), en RGBA. */
interface SkyCut { data: Uint8ClampedArray; x0: number; y0: number; w: number; h: number; W: number; H: number }

export function drawPoster(o: PosterOpts): PosterHandle | null {
  const layers = {
    sky: o.root.querySelector<HTMLCanvasElement>('[data-layer="sky"]'),
    stat: o.root.querySelector<HTMLCanvasElement>('[data-layer="static"]'),
    mov: o.root.querySelector<HTMLCanvasElement>('[data-layer="moving"]'),
  };
  if (!layers.sky || !layers.stat || !layers.mov || !layers.sky.getContext('2d', CTX)) return null;
  const plateEl = o.host.querySelector<HTMLElement>('.hero__plate');
  const css = getComputedStyle(document.documentElement);
  const tok = (n: string) => css.getPropertyValue(n).trim();
  const col = (n: string) => hexLin(tok(n) || '#ff00ff');
  const pal = (n: string) => tok(n).split(/\s+/).filter(Boolean).map(hexLin);
  const C = {
    bg: col('--color-bg'), ink: col('--scene-ink'), orbit: tok('--scene-orbit') || '#1d3044', rock: col('--scene-rock'), tint: col('--scene-sun-light'),
  };

  // Semillas: las mismas de la escena (dependen de `small`, que depende del ancho).
  let seedsFor: boolean | null = null;
  let seeds: ReturnType<typeof sceneSeeds>;
  let rockGeo: ReturnType<typeof lump>[] = [];
  let beltGeoR = 0;
  const ensureSeeds = (small: boolean) => {
    if (seedsFor === small) return;
    seedsFor = small;
    seeds = sceneSeeds(rng(SCENE_SEED), small);
    rockGeo = [];
    if (!beltGeoR) {
      // radio medio del lump del cinturón (sin cráteres), para el elipsoide equivalente
      const b = lump(3.3, 1, []);
      beltGeoR = b.pos.reduce((s, p) => s + v3.len(p), 0) / b.pos.length;
    }
  };

  let sky: SkyCut | null = null;
  let skyFor = '';
  let skyImg: Promise<ImageBitmap | null> | null = null;
  let gen = 0;
  let dead = false;

  const loadSkyImage = (url: string) => {
    if (skyImg && skyFor === url) return skyImg;
    skyFor = url;
    // compartido con la vista fija de la escena (src/lib/still-sky.ts)
    skyImg = stillSkyBitmap(url).catch(() => null);
    return skyImg;
  };

  const render = async () => {
    const my = ++gen;
    const cw = o.sceneCanvas.clientWidth, ch = o.sceneCanvas.clientHeight;
    if (!cw || !ch) return;
    const f0 = parseFloat(getComputedStyle(o.sceneCanvas).getPropertyValue('--hero-frame0'));
    const fh = f0 > 0 ? Math.min(f0, ch) : ch;
    const small = isSmall(cw);
    ensureSeeds(small);
    const dpr = sceneDpr(devicePixelRatio || 1, small);
    const cr = o.sceneCanvas.getBoundingClientRect();
    const pb = plateEl?.getBoundingClientRect();
    const plate: Rect | null = pb && pb.width ? { x: pb.left - cr.left, y: pb.top - cr.top, w: pb.width, h: pb.height } : null;

    const cam = makeCam(cw, ch, fh, cameraTarget(cw, fh));
    const camLon = frameCamLon(cam, plate, o.start, 0);
    const halo = haloFit(cam, SUN_R, small, plate);
    const day = dayAt(o.start, 0);
    o.root.dataset.sun = `${halo.sx.toFixed(1)},${halo.sy.toFixed(1)},${halo.px.toFixed(1)}`; // como data-sun de la escena (pruebas)

    const skyUrl = posterSkyFile(small);
    const imgP = loadSkyImage(skyUrl);

    const b = new Budget(() => my !== gen || dead);
    // Todo se compone fuera de pantalla y se copia al final: un redibujado no deja el hero en blanco.
    const W = Math.round(cw * dpr), Hh = Math.round(ch * dpr);
    const stat = offscreen(W, Hh), mov = offscreen(W, Hh);
    const statCtx = stat.getContext('2d', CTX)!;
    drawOrbits(statCtx, cam, dpr);
    const bodies = solarObjects(cam, camLon, day, dpr);
    if (await b.tick()) return;
    const sunTex = await sunTexture(cam, day, seeds.spots, halo.px, b);
    if (!sunTex) return;
    const statBuf = new ImageData(W, Hh), movBuf = new ImageData(W, Hh);
    if (await traceSolar(cam, bodies, sunTex, statBuf, movBuf, dpr, b)) return;
    if (await drawRocks(movBuf, cw, ch, fh, dpr, halo, b)) return;
    const tmp = offscreen(W, Hh);
    tmp.getContext('2d', CTX)!.putImageData(statBuf, 0, 0);
    statCtx.drawImage(tmp, 0, 0);
    mov.getContext('2d', CTX)!.putImageData(movBuf, 0, 0);
    if (await b.tick()) return;
    fitCanvas(layers.stat!, cw, ch, dpr).drawImage(stat, 0, 0);
    fitCanvas(layers.mov!, cw, ch, dpr).drawImage(mov, 0, 0);
    o.root.classList.add('is-painted');
    o.onPaint?.();

    // --- cielo + halo (px CSS) ---
    const glow = await corona(cam, halo, cw, ch, b);
    if (!glow) return;
    const paintSky = async (img: ImageBitmap | null) => {
      const sk = offscreen(cw, ch);
      const g = sk.getContext('2d', CTX)!;
      if (img) {
        sky = cutSky(img, cam, camLon, cw, ch);
        if (await skyPixels(g, cam, camLon, cw, ch, sky, C.bg, b)) return false;
      } else {
        g.fillStyle = `rgb(${C.bg.map((v) => Math.round(toSrgb(v) * 255)).join(',')})`;
        g.fillRect(0, 0, cw, ch);
      }
      g.globalCompositeOperation = 'lighter';
      g.drawImage(glow.canvas, glow.x, glow.y);
      fitCanvas(layers.sky!, cw, ch, 1).drawImage(sk, 0, 0);
      return true;
    };
    // Si el cielo ya está (redibujado) o llega pronto, sin el paso oscuro intermedio.
    const img = await Promise.race([imgP, new Promise<undefined>((r) => setTimeout(r, 400))]);
    if (my !== gen || dead) return;
    if (img === undefined) {
      if (!(await paintSky(null))) return;
      o.root.classList.add('is-sky-dark');
    }
    const im = img === undefined ? await imgP : img;
    if (my !== gen || dead) return;
    if (!im) { if (img !== undefined) await paintSky(null); o.root.classList.add('is-sky-dark'); return; }
    if (!(await paintSky(im))) return;
    o.root.classList.add('is-sky-dark', 'is-sky-ready');
    o.root.dataset.sky = 'ready';
  };

  // ---------- órbitas: líneas de 1 px físico del color de la escena, recortadas en el plano cercano ----------
  function drawOrbits(g: CanvasRenderingContext2D, cam: Cam, dpr: number) {
    g.save();
    g.scale(dpr, dpr);
    g.strokeStyle = C.orbit;
    g.globalAlpha = 0.9;
    g.lineWidth = 1 / dpr;
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    const proj = (v: V3) => {
      const w = -v[2];
      return [((cam.px * v[0]) / w + 1) / 2 * cam.cw, (1 - (cam.py * v[1] + cam.by * v[2]) / w) / 2 * cam.ch];
    };
    for (const p of PLANETS) {
      const R = dist(p.a);
      g.beginPath();
      let prev: V3 | null = null;
      let pen = false;
      for (let k = 0; k <= 128; k++) {
        const t = (k / 128) * 2 * Math.PI;
        const v = toView(cam, [R * Math.sin(t), 0, R * Math.cos(t)]);
        if (prev) {
          let a = prev, b = v;
          const ina = -a[2] > NEAR, inb = -b[2] > NEAR;
          if (ina || inb) {
            if (!ina || !inb) {
              const s = (-NEAR - a[2]) / (b[2] - a[2]);
              const m: V3 = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, -NEAR];
              if (!ina) a = m; else b = m;
            }
            const pa = proj(a), pb = proj(b);
            if (!pen || !ina) g.moveTo(pa[0]!, pa[1]!);
            g.lineTo(pb[0]!, pb[1]!);
            pen = inb;
          } else pen = false;
        }
        prev = v;
      }
      g.stroke();
    }
    g.restore();
  }

  // ---------- Sol, planetas y cinturón como objetos analíticos ----------
  interface Obj {
    kind: 'sun' | 'planet' | 'belt';
    c: V3; r: number; rh: number;
    /** Caja en px físicos. */
    x0: number; y0: number; x1: number; y1: number;
    // planeta
    tilt?: number; spin?: number; look?: Look; P?: RGB[]; spot?: { c: RGB; at: V3 } | null;
    ring?: { n: V3; a: RGB; b: RGB } | null;
    // cinturón: semiejes del elipsoide y del contorno
    ax?: V3; axh?: V3; L?: RGB; S?: RGB;
  }

  function bbox(cam: Cam, c: V3, rb: number, dpr: number) {
    const v = toView(cam, c);
    const depth = -v[2];
    if (depth - rb < NEAR) return null;
    const w = depth;
    const sx = ((cam.px * v[0]) / w + 1) / 2 * cam.cw, sy = (1 - (cam.py * v[1] + cam.by * v[2]) / w) / 2 * cam.ch;
    const rp = (cam.focal * rb) / Math.max(depth - rb, NEAR) * 1.25 + 2;
    const x0 = Math.floor((sx - rp) * dpr), x1 = Math.ceil((sx + rp) * dpr), y0 = Math.floor((sy - rp) * dpr), y1 = Math.ceil((sy + rp) * dpr);
    if (x1 < 0 || y1 < 0 || x0 > cam.cw * dpr || y0 > cam.ch * dpr) return null;
    return { x0, y0, x1, y1, depth };
  }

  function solarObjects(cam: Cam, camLon: number, day: number, dpr: number): { stat: Obj[]; belt: Obj[] } {
    const stat: Obj[] = [];
    const sb = bbox(cam, [0, 0, 0], SUN_R, dpr);
    if (sb) stat.push({ kind: 'sun', c: [0, 0, 0], r: SUN_R, rh: SUN_R, ...sb });
    for (const p of PLANETS) {
      const th = orbitAngle(p, day, camLon);
      const R = dist(p.a);
      const c: V3 = [R * Math.sin(th), 0, R * Math.cos(th)];
      const r = size(p.R);
      const rh = r * (1 + Math.min(0.2, 0.012 / r));
      const b = bbox(cam, c, p.ring ? r * 2.3 : rh, dpr);
      if (!b) continue;
      const P = pal(`--scene-pal-${p.id}`);
      const spot = p.spot ? { c: col(`--scene-spot-${p.id}`), at: v3.norm([0.75, -0.35, 0.56]) } : null;
      let ring: Obj['ring'] = null;
      if (p.ring) {
        const [a, bb] = pal(`--scene-ring-${p.id}`);
        ring = { n: rotZ([0, 1, 0], (p.tilt * Math.PI) / 180), a: a!, b: bb! };
      }
      stat.push({ kind: 'planet', c, r, rh, ...b, tilt: (p.tilt * Math.PI) / 180, spin: spinAngle(p, day), look: p.look, P, spot, ring });
    }
    const belt: Obj[] = [];
    const L = C.rock, S = shadeOf(C.rock);
    for (const s of seeds.belt) {
      const th = s.th; // a los 0 s
      const c: V3 = [s.r * Math.sin(th), s.y, s.r * Math.cos(th)];
      const k = s.size * smoothstep(v3.len(v3.sub(c, cam.pos)), NEAR0, NEAR1);
      if (k <= 0) continue;
      const ax: V3 = [s.sq[0] * k * beltGeoR, s.sq[1] * k * beltGeoR, s.sq[2] * k * beltGeoR];
      const hs = 1 + (0.012 / Math.max(k, 0.012)) * 0.9;
      const axh: V3 = [ax[0] * hs, ax[1] * hs, ax[2] * hs];
      const rb = Math.max(...axh);
      const b = bbox(cam, c, rb, dpr);
      if (!b) continue;
      belt.push({ kind: 'belt', c, r: Math.max(...ax), rh: rb, ...b, ax, axh, L, S });
    }
    return { stat, belt };
  }

  const looks: Record<Look, (n: V3, P: RGB[]) => RGB> = {
    smooth: (n, P) => (Math.abs(n[1]) < 0.12 ? P[1]! : P[0]!),
    bands: (n, P) => P[Math.abs(Math.floor((n[1] * 0.5 + 0.5 + 0.03 * Math.sin(n[0] * 9 + n[2] * 7)) * 9)) % P.length]!,
    mottled: (n, P) => (Math.sin(n[0] * 11 + 1) * Math.sin(n[1] * 13 + 2) * Math.sin(n[2] * 12) > 0.3 ? P[1]! : P[0]!),
    earth: (n, P) => (Math.abs(n[1]) > 0.9 ? P[2]! : Math.sin(n[0] * 4.1 + 0.6) * Math.cos(n[2] * 3.7 - 1) + 0.5 * Math.sin(n[1] * 6 + n[0] * 5) > 0.42 ? P[1]! : P[0]!),
    mars: (n, P) => (Math.abs(n[1]) > 0.92 ? P[2]! : Math.sin(n[0] * 3.3 + 2) * Math.cos(n[2] * 4.4) + 0.4 * Math.sin(n[1] * 5) > 0.5 ? P[1]! : P[0]!),
  };

  /** Color del Sol en una cuadrícula de px CSS/2 alrededor del disco (el shader, simplificado). */
  async function sunTexture(cam: Cam, day: number, spotsRaw: V3[], rpx: number, bud: Budget) {
    const v = toView(cam, [0, 0, 0]);
    const w = -v[2];
    const sx = ((cam.px * v[0]) / w + 1) / 2 * cam.cw, sy = (1 - (cam.py * v[1] + cam.by * v[2]) / w) / 2 * cam.ch;
    const k = 0.75; // texeles por px CSS
    const half = rpx * 1.08 + 2;
    const n = Math.ceil(half * 2 * k) + 2;
    const x0 = sx - half, y0 = sy - half;
    const out = new Float32Array(n * n * 3);
    const rot = (-2 * Math.PI * day) / SUN_ROT_DAYS; // sunMesh.rotation.y
    const spots = spotsRaw.map((s) => v3.norm(s));
    const dark: RGB = [0.45, 0.05, 0.003], mid: RGB = [1, 0.34, 0.04], hot: RGB = [1, 0.66, 0.2];
    for (let j = 0; j < n; j++) {
      if (await bud.tick()) return null;
      for (let i = 0; i < n; i++) {
      const px = x0 + i / k, py = y0 + j / k;
      if (Math.hypot(px - sx, py - sy) > half + 2) continue; // esquinas: no se usan
      const d = rayAt(cam, px, py);
      let t = hitSphere(cam.pos, d, [0, 0, 0], SUN_R);
      let N: V3;
      if (t < 0) {
        // fuera del disco: el punto del limbo más cercano (para que el borde no se oscurezca al filtrar)
        const b = -v3.dot(cam.pos, d);
        const q: V3 = [cam.pos[0] + d[0] * b, cam.pos[1] + d[1] * b, cam.pos[2] + d[2] * b];
        N = v3.norm(q);
      } else {
        N = v3.norm([cam.pos[0] + d[0] * t, cam.pos[1] + d[1] * t, cam.pos[2] + d[2] * t]);
      }
      const mu = Math.max(0, Math.min(1, v3.dot(N, cam.z)));
      const ob = rotY(N, -rot); // espacio del Sol
      const wx = fbm(ob[0] * 2.6, ob[1] * 2.6, ob[2] * 2.6, 2), wy = fbm(ob[0] * 2.6 + 5.2, ob[1] * 2.6 + 5.2, ob[2] * 2.6 + 5.2, 2), wz = fbm(ob[0] * 2.6 + 9.1, ob[1] * 2.6 + 9.1, ob[2] * 2.6 + 9.1, 2);
      const fine = fbm(ob[0] * 34 + wx * 3, ob[1] * 34 + wy * 3, ob[2] * 34 + wz * 3, 2);
      const big = fbm(ob[0] * 1.7 + wx * 1.5, ob[1] * 1.7 + wy * 1.5, ob[2] * 1.7 + wz * 1.5, 2);
      const [f1, f2] = vor(ob[0] * 6.5 + (wx - 0.5) * 3.4, ob[1] * 6.5 + (wy - 0.5) * 3.4, ob[2] * 6.5 + (wz - 0.5) * 3.4);
      const cell = sstep(0, 0.65, f2 - f1 + 0.12 * (fine - 0.5));
      const rv = 1 - Math.abs(2 * fbm(ob[0] * 4.2 + wx * 2.8, ob[1] * 4.2 + wy * 2.8, ob[2] * 4.2 + wz * 2.8, 3) - 1);
      const vein = Math.pow(rv, 7);
      const heat = (cell * (0.55 + 0.45 * (1 - f1)) * (0.7 + 0.6 * fine) + vein * 0.5) * (0.68 + 0.75 * big);
      let c = mix(dark, mid, sstep(0.05, 0.6, heat));
      c = mix(c, hot, sstep(0.62, 1.15, heat));
      const I = 1 - 0.6 * (1 - Math.sqrt(mu));
      c = mul(c, mix([0.62, 0.4, 0.3], [1, 1, 1], I));
      const e = Math.pow(1 - mu, 5) * 0.75;
      c = [c[0] + e, c[1] + 0.62 * e, c[2] + 0.16 * e];
      let sp = 9, act = 0;
      const o2 = v3.norm(ob);
      for (let q = 0; q < 5; q++) {
        const s = spots[q]!;
        const dd = Math.hypot(o2[0] - s[0], o2[1] - s[1], o2[2] - s[2]);
        sp = Math.min(sp, dd);
        act += (1 - sstep(0.08, 0.24, dd)) * 0.6;
      }
      const pl = act * 0.5;
      c = [c[0] + 0.22 * pl, c[1] + 0.1 * pl, c[2] + 0.02 * pl];
      const pen = 1 - sstep(0.075, 0.095, sp), umb = 1 - sstep(0.048, 0.06, sp);
      const m = 1 + (0.45 + (0.12 - 0.45) * umb - 1) * pen;
      const p = (j * n + i) * 3;
      out[p] = c[0] * m; out[p + 1] = c[1] * m; out[p + 2] = c[2] * m;
      }
    }
    /** Color lineal del Sol en un px CSS (bilineal). */
    return (px: number, py: number): RGB => {
      const fx = Math.min(n - 1.001, Math.max(0, (px - x0) * k)), fy = Math.min(n - 1.001, Math.max(0, (py - y0) * k));
      const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, vv = fy - j;
      const a = (j * n + i) * 3, b = a + 3, c2 = a + n * 3, d2 = c2 + 3;
      return [0, 1, 2].map((ch) => (out[a + ch]! * (1 - u) + out[b + ch]! * u) * (1 - vv) + (out[c2 + ch]! * (1 - u) + out[d2 + ch]! * u) * vv) as RGB;
    };
  }

  /**
   * Trazador: por cada px de las cajas de los objetos, 2×2 muestras; el objeto más cercano gana.
   * Lo estático (Sol, planetas) va a statBuf; el cinturón a movBuf, solo si nada estático lo tapa.
   */
  async function traceSolar(cam: Cam, objs: { stat: Obj[]; belt: Obj[] }, sunTex: (x: number, y: number) => RGB, statBuf: ImageData, movBuf: ImageData, dpr: number, bud: Budget): Promise<boolean> {
    const W = statBuf.width, Hh = statBuf.height;
    const SS = dpr >= 2 ? 1 : 2;
    const all = [...objs.stat, ...objs.belt];
    const TILE = 32;
    const tx = Math.ceil(W / TILE), ty = Math.ceil(Hh / TILE);
    const tiles: number[][] = Array.from({ length: tx * ty }, () => []);
    all.forEach((ob, i) => {
      for (let y = Math.max(0, Math.floor(ob.y0 / TILE)); y <= Math.min(ty - 1, Math.floor(ob.y1 / TILE)); y++)
        for (let x = Math.max(0, Math.floor(ob.x0 / TILE)); x <= Math.min(tx - 1, Math.floor(ob.x1 / TILE)); x++) tiles[y * tx + x]!.push(i);
    });
    const ns = objs.stat.length;
    const sunL = C.tint;
    const cand: number[] = [];
    /** px físico en unidades de escena a distancia 1 (para saber si un px cae en un borde). */
    const pxW = 1 / (cam.focal * dpr);
    for (let tyi = 0; tyi < ty; tyi++) {
      for (let txi = 0; txi < tx; txi++) {
        const list = tiles[tyi * tx + txi]!;
        if (!list.length) continue;
        for (let py = tyi * TILE; py < Math.min(Hh, (tyi + 1) * TILE); py++) {
          if (await bud.tick()) return true;
          for (let px = txi * TILE; px < Math.min(W, (txi + 1) * TILE); px++) {
            cand.length = 0;
            for (const i of list) { const ob = all[i]!; if (px >= ob.x0 && px <= ob.x1 && py >= ob.y0 && py <= ob.y1) cand.push(i); }
            if (!cand.length) continue;
            // Muestreo adaptativo: 2×2 solo en los bordes (silueta, contorno, anillo, cinturón).
            let ss = 1;
            if (SS > 1) {
              const d0 = rayAt(cam, (px + 0.5) / dpr, (py + 0.5) / dpr);
              for (const i of cand) {
                const ob = all[i]!;
                if (ob.kind === 'belt' || ob.ring) { ss = SS; break; }
                const oc = v3.sub(ob.c, cam.pos);
                const tb = v3.dot(oc, d0);
                const m = Math.sqrt(Math.max(0, v3.dot(oc, oc) - tb * tb));
                const e = 2 * pxW * Math.abs(tb);
                if (Math.abs(m - ob.r) < e || Math.abs(m - ob.rh) < e) { ss = SS; break; }
              }
            }
            let sr = 0, sg = 0, sbb = 0, sa = 0, mr = 0, mg = 0, mb = 0, ma = 0;
            for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
              const cx = (px + (sx + 0.5) / ss) / dpr, cy = (py + (sy + 0.5) / ss) / dpr;
              const d = rayAt(cam, cx, cy);
              // estático más cercano
              let best = Infinity, bi = -1, part = 0;
              for (const i of cand) {
                if (i >= ns) continue;
                const ob = all[i]!;
                let t = hitSphere(cam.pos, d, ob.c, ob.r);
                let pp = 0;
                if (ob.ring) {
                  const den = v3.dot(d, ob.ring.n);
                  if (Math.abs(den) > 1e-6) {
                    const tr = v3.dot(v3.sub(ob.c, cam.pos), ob.ring.n) / den;
                    if (tr > NEAR && (t < 0 || tr < t)) {
                      const q = v3.sub([cam.pos[0] + d[0] * tr, cam.pos[1] + d[1] * tr, cam.pos[2] + d[2] * tr], ob.c);
                      const rr2 = v3.len(q) / ob.r;
                      if (rr2 >= 1.3 && rr2 <= 2.25) { t = tr; pp = 2; }
                    }
                  }
                }
                if (t < 0 && ob.rh > ob.r) { t = hitSphere(cam.pos, d, ob.c, ob.rh, true); pp = 1; }
                if (t > 0 && t < best) { best = t; bi = i; part = pp; }
              }
              if (bi >= 0) {
                const ob = all[bi]!;
                let c: RGB;
                if (ob.kind === 'sun') c = sunTex(cx, cy);
                else if (part === 1) c = C.ink;
                else if (part === 2) {
                  const q = v3.sub([cam.pos[0] + d[0] * best, cam.pos[1] + d[1] * best, cam.pos[2] + d[2] * best], ob.c);
                  const rr2 = v3.len(q) / ob.r;
                  c = rr2 < 1.9333 ? ob.ring!.a : mix(ob.ring!.a, ob.ring!.b, (rr2 - 1.9333) / (2.25 - 1.9333));
                } else {
                  const P: V3 = [cam.pos[0] + d[0] * best, cam.pos[1] + d[1] * best, cam.pos[2] + d[2] * best];
                  const N = v3.norm(v3.sub(P, ob.c));
                  const n = rotY(rotZ(N, -ob.tilt!), -ob.spin!);
                  const L = ob.spot && v3.dot(n, ob.spot.at) > 0.955 ? ob.spot.c : looks[ob.look!](n, ob.P!);
                  c = toon(L, shadeOf(L), sunL, v3.dot(N, v3.norm([-P[0], -P[1], -P[2]])), 0);
                }
                sr += toSrgb(Math.min(1, c[0])); sg += toSrgb(Math.min(1, c[1])); sbb += toSrgb(Math.min(1, c[2])); sa += 1;
              }
              // cinturón, si queda delante
              for (const i of cand) {
                if (i < ns) continue;
                const ob = all[i]!;
                const hit = (axs: V3, far: boolean) => {
                  const o2: V3 = [(cam.pos[0] - ob.c[0]) / axs[0], (cam.pos[1] - ob.c[1]) / axs[1], (cam.pos[2] - ob.c[2]) / axs[2]];
                  const d2: V3 = [d[0] / axs[0], d[1] / axs[1], d[2] / axs[2]];
                  const A = v3.dot(d2, d2), B = v3.dot(o2, d2), K = v3.dot(o2, o2) - 1;
                  const disc = B * B - A * K;
                  if (disc < 0) return -1;
                  const t = (-B + (far ? 1 : -1) * Math.sqrt(disc)) / A;
                  return t > NEAR ? t : -1;
                };
                let t = hit(ob.ax!, false), ink = false;
                if (t < 0) { t = hit(ob.axh!, true); ink = true; }
                if (t < 0 || t >= best) continue;
                let c: RGB;
                if (ink) c = C.ink;
                else {
                  const P: V3 = [cam.pos[0] + d[0] * t, cam.pos[1] + d[1] * t, cam.pos[2] + d[2] * t];
                  const q = v3.sub(P, ob.c);
                  const N = v3.norm([q[0] / (ob.ax![0] ** 2), q[1] / (ob.ax![1] ** 2), q[2] / (ob.ax![2] ** 2)]);
                  c = toon(ob.L!, ob.S!, sunL, v3.dot(N, v3.norm([-P[0], -P[1], -P[2]])), 0);
                }
                mr += toSrgb(c[0]); mg += toSrgb(c[1]); mb += toSrgb(c[2]); ma += 1;
                break;
              }
            }
            const n = ss * ss;
            const o4 = (py * W + px) * 4;
            if (sa) { const a = statBuf.data; a[o4] = (sr / sa) * 255; a[o4 + 1] = (sg / sa) * 255; a[o4 + 2] = (sbb / sa) * 255; a[o4 + 3] = (sa / n) * 255; }
            if (ma) { const a = movBuf.data; a[o4] = (mr / ma) * 255; a[o4 + 1] = (mg / ma) * 255; a[o4 + 2] = (mb / ma) * 255; a[o4 + 3] = (ma / n) * 255; }
          }
        }
      }
    }
    return false;
  }

  // ---------- rocas del primer plano (cámara ortográfica): rasterizado con z-buffer y normales interpoladas ----------
  async function drawRocks(buf: ImageData, cw: number, ch: number, fh: number, dpr: number, halo: { sx: number; sy: number }, bud: Budget): Promise<boolean> {
    const Wo = (H * cw) / fh; // ancho del marco ortográfico
    const params = { ...DEFAULTS, width: Wo };
    const N = seeds.sizes.length;
    const bodies = createBodies(N, BODY_SEED, params, seeds.lanes);
    // Luz desde el Sol en pantalla (sunOrtho de hero.ts)
    const Vx = (halo.sx / cw) * 2 - 1, Vy = 1 - (halo.sy / ch) * 2;
    const sun: V3 = [(Vx * Wo) / 2, H / 2 - (((1 - Vy) / 2) * ch * H) / fh, -4];
    const lit = C.rock, shd = shadeOf(C.rock);
    const SS = dpr >= 2 ? 2 : 3;
    const kx = (cw * dpr * SS) / Wo, ky = (fh * dpr * SS) / H;
    const toPx = (p: V3): V3 => [(p[0] + Wo / 2) * kx, (H / 2 - p[1]) * ky, p[2]];
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]!;
      if (await bud.tick()) return true;
      const s = seeds.sizes[i]!;
      const cr = seeds.craters[i]!;
      const g = (rockGeo[i] ??= lump(i * 7.3, 4, cr.map((k) => ({ c: v3.norm(k.c), R: k.R, d: k.d }))));
      if (await bud.tick()) return true;
      const q = b.q; // [w, x, y, z]
      const sc: V3 = [b.axes[0] * s, b.axes[1] * s, b.axes[2] * s];
      const kh = 1 + 0.022 / s;
      const world = (p: V3, k: number): V3 => {
        const r = rotQ([p[0] * k * sc[0], p[1] * k * sc[1], p[2] * k * sc[2]], q[1], q[2], q[3], q[0]);
        return [r[0] + b.r.x, r[1] + b.r.y, r[2]];
      };
      const nrmW = (n: V3): V3 => v3.norm(rotQ([n[0] * sc[0], n[1] * sc[1], n[2] * sc[2]], q[1], q[2], q[3], q[0]));
      const P = g.pos.map((p) => world(p, 1));
      const PH = g.pos.map((p) => world(p, kh));
      const NW = g.nrm.map(nrmW);
      const S = P.map(toPx), SH = PH.map(toPx);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of SH) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      // caja alineada a px físicos
      const bx0 = Math.floor(x0 / SS) * SS, by0 = Math.floor(y0 / SS) * SS;
      const bw = Math.ceil((x1 - bx0) / SS + 1) * SS, bh = Math.ceil((y1 - by0) / SS + 1) * SS;
      const zb = new Float32Array(bw * bh).fill(-Infinity);
      const cb = new Float32Array(bw * bh * 3);
      const cov = new Uint8Array(bw * bh);
      const raster = (A: V3, B: V3, Cc: V3, shade: (u: number, v: number, w: number) => RGB) => {
        const area = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]);
        if (Math.abs(area) < 1e-9) return;
        const mx0 = Math.max(0, Math.floor(Math.min(A[0], B[0], Cc[0]) - bx0)), mx1 = Math.min(bw - 1, Math.ceil(Math.max(A[0], B[0], Cc[0]) - bx0));
        const my0 = Math.max(0, Math.floor(Math.min(A[1], B[1], Cc[1]) - by0)), my1 = Math.min(bh - 1, Math.ceil(Math.max(A[1], B[1], Cc[1]) - by0));
        for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
          const X = x + bx0 + 0.5, Y = y + by0 + 0.5;
          const w0 = ((B[0] - X) * (Cc[1] - Y) - (B[1] - Y) * (Cc[0] - X)) / area;
          const w1 = ((Cc[0] - X) * (A[1] - Y) - (Cc[1] - Y) * (A[0] - X)) / area;
          const w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * A[2] + w1 * B[2] + w2 * Cc[2];
          const k = y * bw + x;
          if (z <= zb[k]!) continue;
          zb[k] = z;
          const c = shade(w0, w1, w2);
          cb[k * 3] = c[0]; cb[k * 3 + 1] = c[1]; cb[k * 3 + 2] = c[2];
          cov[k] = 1;
        }
      };
      /** z de la normal hacia afuera de la cara (la cámara mira hacia −z: > 0 = de frente). */
      const facing = (a: V3, bb: V3, c: V3) => {
        const n = v3.cross(v3.sub(bb, a), v3.sub(c, a));
        const out = v3.dot(n, [(a[0] + bb[0] + c[0]) / 3 - b.r.x, (a[1] + bb[1] + c[1]) / 3 - b.r.y, (a[2] + bb[2] + c[2]) / 3]);
        return out >= 0 ? n[2] : -n[2];
      };
      // contorno de tinta: caras traseras del casco agrandado (BackSide)
      for (let f = 0; f < SH.length; f += 3) {
        if (facing(PH[f]!, PH[f + 1]!, PH[f + 2]!) >= 0) continue;
        raster(SH[f]!, SH[f + 1]!, SH[f + 2]!, () => C.ink);
      }
      for (let f = 0; f < S.length; f += 3) {
        const a = P[f]!, bb = P[f + 1]!, c = P[f + 2]!;
        if (facing(a, bb, c) < 0) continue; // de espaldas: no
        const na = NW[f]!, nb = NW[f + 1]!, nc = NW[f + 2]!;
        const ta = g.tone[f]!, tb = g.tone[f + 1]!, tc = g.tone[f + 2]!;
        raster(S[f]!, S[f + 1]!, S[f + 2]!, (u, v, w) => {
          const n = v3.norm([na[0] * u + nb[0] * v + nc[0] * w, na[1] * u + nb[1] * v + nc[1] * w, na[2] * u + nb[2] * v + nc[2] * w]);
          const p: V3 = [a[0] * u + bb[0] * v + c[0] * w, a[1] * u + bb[1] * v + c[1] * w, a[2] * u + bb[2] * v + c[2] * w];
          const t = ta * u + tb * v + tc * w;
          return toon(scale(lit, t), scale(shd, t), C.tint, v3.dot(n, v3.norm(v3.sub(sun, p))), -0.12);
        });
      }
      // a px físicos, sobre la capa (las rocas van encima de todo)
      const data = buf.data, W = buf.width, Hb = buf.height;
      for (let y = 0; y < bh / SS; y++) for (let x = 0; x < bw / SS; x++) {
        const X = bx0 / SS + x, Y = by0 / SS + y;
        if (X < 0 || Y < 0 || X >= W || Y >= Hb) continue;
        let r = 0, gg = 0, bl = 0, a = 0;
        for (let j = 0; j < SS; j++) for (let k = 0; k < SS; k++) {
          const m = (y * SS + j) * bw + x * SS + k;
          if (!cov[m]) continue;
          r += toSrgb(Math.min(1, cb[m * 3]!)); gg += toSrgb(Math.min(1, cb[m * 3 + 1]!)); bl += toSrgb(Math.min(1, cb[m * 3 + 2]!)); a++;
        }
        if (!a) continue;
        const al = a / (SS * SS);
        const o4 = (Y * W + X) * 4;
        const da = data[o4 + 3]! / 255;
        const oa = al + da * (1 - al);
        const blend = (src: number, dst: number) => ((src / a) * 255 * al + dst * da * (1 - al)) / oa;
        data[o4] = blend(r, data[o4]!); data[o4 + 1] = blend(gg, data[o4 + 1]!); data[o4 + 2] = blend(bl, data[o4 + 2]!);
        data[o4 + 3] = oa * 255;
      }
    }
    return false;
  }

  // ---------- halo del Sol (corona sin llamaradas): px CSS, para sumar sobre el cielo ----------
  async function corona(cam: Cam, halo: { sx: number; sy: number; px: number; haloScale: number }, cw: number, ch: number, bud: Budget) {
    const v = toView(cam, [0, 0, 0]);
    const plane = (cam.focal * 2.1 * SUN_R) / -v[2]; // px de medio lado del plano de la corona
    const reach = Math.min(2.1, 1 + 0.75 / Math.max(1, halo.haloScale) + 0.1);
    const half = Math.ceil(plane * (reach / 2.1)) + 2;
    const x = Math.max(0, Math.floor(halo.sx - half)), y = Math.max(0, Math.floor(halo.sy - half));
    const w = Math.max(1, Math.min(cw, Math.ceil(halo.sx + half)) - x), h = Math.max(1, Math.min(ch, Math.ceil(halo.sy + half)) - y);
    const cv = offscreen(w, h);
    const g = cv.getContext('2d', CTX)!;
    const img = g.createImageData(w, h);
    // serpentinas y espículas solo dependen del ángulo: una tabla
    const NA = 720;
    const rays = new Float32Array(NA), spic = new Float32Array(NA);
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2 - Math.PI;
      const rx = Math.cos(a) * 2.2, ry = Math.sin(a) * 2.2;
      rays[i] = 0.75 + 0.5 * fbm(rx * 0.7, ry * 0.7, 0);
      spic[i] = sstep(0.45, 0.75, fbm(rx * 3, ry * 3, 0));
    }
    // arcos magnéticos del primer cuadro (storms.ts arranca con arcos a media vida)
    const st = createStorms(rng(STORM_SEED)).update(1);
    const loops: number[][] = [];
    for (let i = 0; i < STORM.loops; i++) loops.push([...st.loops.slice(i * 4, i * 4 + 4)]);
    const sc = halo.haloScale;
    for (let j = 0; j < h; j++) {
      if (await bud.tick()) return null;
      for (let i = 0; i < w; i++) {
      const ux = (x + i + 0.5 - halo.sx) / plane, uy = -(y + j + 0.5 - halo.sy) / plane;
      const r0 = Math.hypot(ux, uy) * 2.1;
      if (r0 < 0.9) continue;
      const r = 1 + (r0 - 1) * sc;
      const t = Math.max(r - 1, 0) / 0.6;
      if (t >= 1) continue;
      const a = Math.atan2(uy, ux);
      const ai = Math.min(NA - 1, Math.floor(((a + Math.PI) / (Math.PI * 2)) * NA));
      const k = Math.exp(-t * 5.5) * (1 - t) * rays[ai]!;
      let cr = 0.36 * k, cg = 0.4 * 0.36 * k, cb = 0.07 * 0.36 * k;
      const s = spic[ai]! * (1 - sstep(0, 0.07, t)) * 0.35;
      cr += s; cg += 0.36 * s; cb += 0.05 * s;
      // arcos: elipse apoyada en el limbo, con dos o tres hebras
      const hh = Math.max(r - 1, 0);
      let lp = 0, hot = 0;
      for (const L of loops) {
        if (L[1]! < 0) continue;
        const da = ((a - L[0]! + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        if (Math.abs(da) > L[3]! * 1.3) continue;
        const lf = L[1]!;
        const HL = L[2]! * sstep(0, 0.35, lf) * (1 - 0.6 * sstep(0.72, 1, lf));
        const br = sstep(0, 0.12, lf) * (1 - sstep(0.78, 1, lf));
        const peak = sstep(0.3, 0.5, lf) * (1 - sstep(0.5, 0.72, lf));
        const ex = da / L[3]!, ey = hh / Math.max(HL, 0.01);
        const er = Math.hypot(ex, ey), ph = Math.atan2(ey, Math.abs(ex) + 0.0001);
        const nn = n3(ph * 4, er * 3, L[0]! * 13);
        let tube = 0;
        for (let q = 0; q < 3; q++) {
          const off = (q - 1) * 0.09 + 0.03 * Math.sin(ph * 6 + q * 2);
          const th = 0.045 + 0.02 * h3(L[0]!, q, 2);
          tube += (1 - sstep(th * 0.3, th, Math.abs(er - 1 - off))) * (0.5 + 0.5 * h3(L[0]! * 3, q, 7));
        }
        tube = tube * (0.35 + 0.65 * sstep(0.15, 0.75, nn)) + 0.3 * Math.exp(-Math.abs(er - 1) / 0.18);
        tube *= sstep(0, 0.015, hh) * (1 - 0.45 * ey);
        const vv = tube * br * (1 + 0.8 * peak);
        lp += vv;
        hot += vv * peak;
      }
      if (lp > 0) {
        const m = Math.min(lp, 1.4) * 0.8, hc = Math.min(1, Math.max(0, hot));
        cr += (0.9 + 0.1 * hc) * m; cg += (0.24 + 0.38 * hc) * m; cb += (0.03 + 0.19 * hc) * m;
      }
      if (cr + cg + cb < 0.003) continue;
      const o4 = (j * w + i) * 4;
      img.data[o4] = toSrgb(Math.min(1, cr)) * 255; img.data[o4 + 1] = toSrgb(Math.min(1, cg)) * 255; img.data[o4 + 2] = toSrgb(Math.min(1, cb)) * 255; img.data[o4 + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return { canvas: cv, x, y };
  }

  // ---------- cielo: la misma cámara y la misma exposición que skymap.ts ----------
  /** Rango (u, v) del equirectangular que cubre la vista, recortado del archivo. */
  function cutSky(img: ImageBitmap, cam: Cam, camLon: number, cw: number, ch: number): SkyCut {
    const IW = img.width, IH = img.height;
    const M = transpose(eclipticToScene(camLon)); // escena → eclíptica
    const uvOf = (sx: number, sy: number) => {
      const d = rayAt(cam, sx, sy);
      const e: V3 = [M[0] * d[0] + M[1] * d[1] + M[2] * d[2], M[3] * d[0] + M[4] * d[1] + M[5] * d[2], M[6] * d[0] + M[7] * d[1] + M[8] * d[2]];
      return [fract(Math.atan2(e[1], e[0]) / 6.28318531), 0.5 - Math.asin(Math.max(-1, Math.min(1, e[2]))) / Math.PI];
    };
    const us: number[] = [], vs: number[] = [];
    for (let k = 0; k <= 16; k++) for (const [sx, sy] of [[(k / 16) * cw, 0], [(k / 16) * cw, ch], [0, (k / 16) * ch], [cw, (k / 16) * ch], [(k / 16) * cw, ch / 2]]) {
      const [u, v] = uvOf(sx!, sy!);
      us.push(u!); vs.push(v!);
    }
    // u puede cruzar 0/1: se desenrolla respecto del primero
    const u0 = us[0]!;
    const uu = us.map((u) => (u - u0 > 0.5 ? u - 1 : u - u0 < -0.5 ? u + 1 : u));
    const umin = Math.min(...uu), umax = Math.max(...uu);
    const vmin = Math.max(0, Math.min(...vs)), vmax = Math.min(1, Math.max(...vs));
    const full = umax - umin > 0.9;
    const x0 = full ? 0 : Math.floor(umin * IW) - 4, x1 = full ? IW : Math.ceil(umax * IW) + 4;
    const y0 = Math.max(0, Math.floor(vmin * IH) - 4), y1 = Math.min(IH, Math.ceil(vmax * IH) + 4);
    const w = x1 - x0, h = y1 - y0;
    const cv = offscreen(w, h);
    const g = cv.getContext('2d', CTX)!;
    // dos copias del archivo, una a cada lado, para el cruce de u = 0
    const ox = ((x0 % IW) + IW) % IW;
    g.drawImage(img, -ox, -y0);
    g.drawImage(img, IW - ox, -y0);
    return { data: g.getImageData(0, 0, w, h).data, x0: ox, y0, w, h, W: IW, H: IH };
  }

  async function skyPixels(g: CanvasRenderingContext2D, cam: Cam, camLon: number, cw: number, ch: number, cut: SkyCut, bg: RGB, bud: Budget): Promise<boolean> {
    const M = transpose(eclipticToScene(camLon));
    // tabla por canal: sRGB del archivo → bg + ganancia · lineal → sRGB (exposición de skymap.ts)
    const lut = [0, 1, 2].map((c) => {
      const t = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) t[v] = Math.round(toSrgb(Math.min(1, bg[c]! + SKY_GAIN * toLin(v / 255))) * 255);
      return t;
    });
    const img = g.createImageData(cw, ch);
    const out = img.data;
    const { data, w, h, W: IW, H: IH } = cut;
    const ox = cut.x0;
    // base de la cámara: rayo = x·vx + y·vy − z
    const ax = cam.x, ay = cam.y, az = cam.z;
    for (let sy = 0; sy < ch; sy++) {
      if (await bud.tick()) return true;
      const ny = 1 - ((sy + 0.5) / ch) * 2;
      const vy = (ny + cam.by) / cam.py;
      for (let sx = 0; sx < cw; sx++) {
        const nx = ((sx + 0.5) / cw) * 2 - 1;
        const vx = nx / cam.px;
        let dx = ax[0] * vx + ay[0] * vy - az[0], dy = ax[1] * vx + ay[1] * vy - az[1], dz = ax[2] * vx + ay[2] * vy - az[2];
        const l = Math.hypot(dx, dy, dz);
        dx /= l; dy /= l; dz /= l;
        const ex = M[0] * dx + M[1] * dy + M[2] * dz, ey = M[3] * dx + M[4] * dy + M[5] * dz, ez = M[6] * dx + M[7] * dy + M[8] * dz;
        const u = fract(Math.atan2(ey, ex) / 6.28318531), v = 0.5 - Math.asin(Math.max(-1, Math.min(1, ez))) / Math.PI;
        // bilineal con centros de texel (como el muestreador de WebGL)
        let fx = u * IW - 0.5 - ox;
        if (fx < -1) fx += IW; else if (fx > w) fx -= IW;
        let fy = v * IH - 0.5 - cut.y0;
        fx = Math.min(w - 1.001, Math.max(0, fx)); fy = Math.min(h - 1.001, Math.max(0, fy));
        const i = fx | 0, j = fy | 0, a = fx - i, b = fy - j;
        const p00 = (j * w + i) * 4, p10 = p00 + 4, p01 = p00 + w * 4, p11 = p01 + 4;
        const o4 = (sy * cw + sx) * 4;
        for (let c = 0; c < 3; c++) {
          const val = (data[p00 + c]! * (1 - a) + data[p10 + c]! * a) * (1 - b) + (data[p01 + c]! * (1 - a) + data[p11 + c]! * a) * b;
          out[o4 + c] = lut[c]![Math.round(val)]!;
        }
        out[o4 + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return false;
  }

  // ---------- ciclo de vida ----------
  let raf = 0;
  const queue = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; render().catch(() => posterFailed(o.root)); });
  };
  let lastKey = '';
  const ro = new ResizeObserver(() => {
    const key = `${o.sceneCanvas.clientWidth}x${o.sceneCanvas.clientHeight}|${plateEl ? Math.round(plateEl.getBoundingClientRect().height) + ':' + Math.round(plateEl.getBoundingClientRect().width) : ''}`;
    if (key === lastKey) return;
    lastKey = key;
    queue();
  });
  ro.observe(o.sceneCanvas);
  if (plateEl) ro.observe(plateEl);

  return {
    redraw: queue,
    destroy() { dead = true; ro.disconnect(); cancelAnimationFrame(raf); },
  };
}
