/**
 * Maqueta de «Clínica Alba» (sitio de muestra): la planta de la clínica como modelo de arquitecto, con
 * muros cortados a media altura. Funciones puras (sin DOM ni three.js) que comparten la escena 3D
 * (src/scene/clinica-alba-maqueta.ts) y el póster SVG estático (maqueta.svg): ambos salen de las mismas
 * caras, así que el póster y el último cuadro del recorrido coinciden.
 *
 * Unidades en metros. Planta de 12 × 8: recepción (frente izquierda), sala de espera (frente derecha),
 * consultorio (fondo derecha), y al fondo izquierda un cuarto de curaciones y el baño.
 */
export type Vec3 = [number, number, number];
export type Mat = 'floor' | 'wall' | 'cut' | 'top' | 'accent' | 'cushion' | 'ink' | 'paper' | 'leaf' | 'pot';

/** Colores de la maqueta: blanco mate tibio con el azul-verde de la marca en pocos detalles (clinica-alba.css). */
export const PALETTE: Record<Mat, string> = {
  floor: '#f2f0ea', // la tabla de la maqueta, blanco papel tibio
  wall: '#fbfaf7',
  cut: '#d5e7e4', // el corte de los muros, como en una maqueta de arquitecto
  top: '#e4f2f0', // --mist
  accent: '#14727a', // --teal
  cushion: '#cfe6e3',
  ink: '#12302f', // --ink
  paper: '#ffffff',
  leaf: '#6d9c8f', // verde salvia, de la familia del teal
  pot: '#e9e4dc',
};

/** Pieza de la maqueta. `at` es el centro de la base; `size` = ancho (x), alto (y), fondo (z). */
export interface Item { shape: 'box' | 'prism' | 'gem'; at: Vec3; size: Vec3; mat: Mat; cut?: boolean }
export interface Face { pts: Vec3[]; n: Vec3; mat: Mat; ground?: boolean }

export const WALL_H = 1.1;
export const WALL_T = 0.12;
const PLATE = { w: 12, d: 8 };

const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat): Item => ({ shape: 'box', at: [x, y, z], size: [w, h, d], mat });

/** Muro recto de (x0, z0) a (x1, z1) (horizontal o vertical en planta), partido en tramos de ≤ 1 m y con huecos [a, b] en su eje. */
export function wall(x0: number, z0: number, x1: number, z1: number, gaps: Array<[number, number]> = [], h = WALL_H): Item[] {
  const alongX = z0 === z1;
  const a0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const a1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  // tramos sólidos (sin huecos)
  const spans: Array<[number, number]> = [];
  let cur = a0;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 > cur) spans.push([cur, Math.min(g0, a1)]);
    cur = Math.max(cur, g1);
  }
  if (cur < a1) spans.push([cur, a1]);
  const out: Item[] = [];
  for (const [s0, s1] of spans) {
    const n = Math.max(1, Math.ceil((s1 - s0) / 1));
    const step = (s1 - s0) / n;
    for (let i = 0; i < n; i++) {
      const c = s0 + step * (i + 0.5);
      out.push({ ...(alongX ? box(c, 0, z0, step, h, WALL_T, 'wall') : box(x0, 0, c, WALL_T, h, step, 'wall')), cut: true });
    }
  }
  return out;
}

/** Silla de sala de espera: base, cojín y respaldo. `face` = hacia dónde mira (+z o −z). */
function chair(x: number, z: number, face: 1 | -1, cushion: Mat = 'cushion'): Item[] {
  return [
    box(x, 0, z, 0.5, 0.4, 0.5, 'wall'),
    box(x, 0.4, z, 0.46, 0.07, 0.46, cushion),
    box(x, 0.4, z - face * 0.22, 0.5, 0.34, 0.07, 'wall'),
  ];
}

/** Planta en maceta: maceta prismática y follaje facetado. */
function plant(x: number, z: number, s = 1): Item[] {
  return [
    { shape: 'prism', at: [x, 0, z], size: [0.42 * s, 0.42 * s, 0.42 * s], mat: 'pot' },
    { shape: 'gem', at: [x, 0.42 * s, z], size: [0.7 * s, 0.8 * s, 0.7 * s], mat: 'leaf' },
  ];
}

/** Escritorio: cubierta y dos costados. */
function desk(x: number, z: number, w: number, d: number): Item[] {
  return [box(x, 0.7, z, w, 0.05, d, 'top'), box(x - w / 2 + 0.04, 0, z, 0.06, 0.7, d - 0.06, 'wall'), box(x + w / 2 - 0.04, 0, z, 0.06, 0.7, d - 0.06, 'wall')];
}

function buildLayout(): Item[] {
  const L: Item[] = [];
  // Tabla de la maqueta (el piso): sin tabla extra alrededor; el borde se funde con la sombra de contacto
  L.push(box(0, -0.08, 0, PLATE.w + 0.2, 0.08, PLATE.d + 0.2, 'floor'));
  // Perímetro: fondo y costados completos; el frente es un ventanal (repisa baja con parteluces) con la entrada.
  L.push(...wall(-6, -4, 6, -4), ...wall(-6, -4, -6, 4), ...wall(6, -4, 6, 4));
  L.push(...wall(-6, 4, 6, 4, [[-4.6, -3.4]], 0.35));
  for (const x of [-6, -4.6, -3.4, 6]) L.push({ ...box(x, 0, 4, 0.14, WALL_H, 0.14, 'wall'), cut: true });
  // Interiores: muro del fondo con puertas a curaciones y al consultorio; consultorio y baño.
  L.push(...wall(-6, 0, 6, 0, [[-3.0, -2.1], [1.7, 2.6]]));
  L.push(...wall(0.6, -4, 0.6, 0));
  L.push(...wall(-3.6, -4, -3.6, -1.0));

  // Recepción: mostrador en L con panel al frente en el color de la marca, monitor y silla.
  L.push(box(-3.6, 0, 1.3, 2.4, 0.92, 0.5, 'wall'));
  L.push(box(-3.6, 0.12, 1.565, 2.3, 0.62, 0.03, 'accent'));
  L.push(box(-3.6, 0.92, 1.3, 2.52, 0.05, 0.62, 'top'));
  L.push(box(-5.0, 0, 0.8, 0.5, 0.92, 1.0, 'wall'), box(-5.0, 0.92, 0.8, 0.62, 0.05, 1.12, 'top'));
  L.push(box(-3.2, 0.97, 1.22, 0.5, 0.32, 0.04, 'ink'));
  L.push(...chair(-3.4, 0.55, 1));
  L.push(...plant(-5.45, 3.45), ...plant(-0.75, 3.45, 0.85));

  // Sala de espera: dos filas encontradas con mesa baja al centro; dos cojines en el color de la marca.
  for (const x of [0.3, 0.9, 1.5, 3.4, 4.0, 4.6]) L.push(...chair(x, 3.2, -1, x === 0.9 || x === 4.0 ? 'accent' : 'cushion'));
  for (const x of [0.3, 0.9, 3.4, 4.0, 4.6]) L.push(...chair(x, 1.0, 1));
  L.push(box(0.9, 0, 2.1, 1.3, 0.36, 0.6, 'wall'), box(0.9, 0.36, 2.1, 1.36, 0.04, 0.66, 'top'));
  L.push(box(4.0, 0, 2.1, 1.3, 0.36, 0.6, 'wall'), box(4.0, 0.36, 2.1, 1.36, 0.04, 0.66, 'top'));
  L.push(box(4.0, 0.4, 2.0, 0.3, 0.02, 0.22, 'paper'));
  L.push(...plant(5.45, 3.45), ...plant(5.45, 0.6, 0.9));

  // Consultorio: cama de exploración, escritorio con monitor, silla del médico y dos para el paciente.
  L.push(box(2.0, 0, -3.45, 1.9, 0.6, 0.66, 'wall'));
  L.push(box(2.0, 0.6, -3.45, 1.9, 0.1, 0.66, 'accent'));
  L.push(box(1.3, 0.7, -3.45, 0.42, 0.08, 0.5, 'paper'));
  L.push(box(3.2, 0, -3.6, 0.36, 0.22, 0.3, 'wall')); // escalón
  L.push(...desk(4.6, -2.0, 1.5, 0.75));
  L.push(box(4.85, 0.75, -2.15, 0.5, 0.32, 0.04, 'ink'));
  L.push(...chair(4.6, -2.75, 1, 'accent'));
  L.push(...chair(4.25, -1.15, -1), ...chair(4.95, -1.15, -1));
  L.push(box(5.72, 0, -0.75, 0.4, 0.9, 0.9, 'wall'), box(5.72, 0.9, -0.75, 0.44, 0.04, 0.94, 'top'));
  L.push(box(1.0, 0, -0.45, 0.6, 0.85, 0.45, 'wall'), box(1.0, 0.85, -0.45, 0.64, 0.04, 0.5, 'top')); // lavabo
  L.push(...plant(5.5, -3.5));

  // Curaciones y baño (fondo izquierda): gabinete, banco, lavabo.
  L.push(box(-1.5, 0, -3.72, 2.2, 0.9, 0.45, 'wall'), box(-1.5, 0.9, -3.72, 2.24, 0.04, 0.5, 'top'));
  L.push(box(-1.2, 0, -2.0, 1.7, 0.55, 0.6, 'wall'), box(-1.2, 0.55, -2.0, 1.7, 0.08, 0.6, 'cushion'));
  L.push(box(-5.7, 0, -2.6, 0.4, 0.8, 0.6, 'wall'), box(-5.7, 0.8, -2.6, 0.44, 0.04, 0.64, 'top'));
  L.push(box(-4.4, 0, -3.62, 0.42, 0.42, 0.6, 'paper'));
  return L;
}

export const LAYOUT: readonly Item[] = /* @__PURE__ */ buildLayout();

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const normalize = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Normal de un polígono convexo con vértices en sentido antihorario visto desde afuera. */
const faceNormal = (pts: Vec3[]): Vec3 => normalize(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)));

/** Caras de una pieza (sin la de abajo, que nunca se ve). Antihorario visto desde afuera. */
export function itemFaces(it: Item): Face[] {
  const [cx, y0, cz] = it.at;
  const [w, h, d] = it.size;
  const out: Face[] = [];
  const add = (pts: Vec3[], mat: Mat = it.mat) => out.push({ pts, n: faceNormal(pts), mat });
  if (it.shape === 'box') {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y0 + h;
    add([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], it.cut ? 'cut' : it.mat); // arriba (el corte, en los muros)
    add([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]); // frente (+z)
    add([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]); // fondo (−z)
    add([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]); // derecha (+x)
    add([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]); // izquierda (−x)
  } else if (it.shape === 'prism') {
    // maceta octagonal que se abre un poco hacia arriba
    const n = 8, r0 = w * 0.38, r1 = w / 2, y1 = y0 + h;
    const ring = (r: number, y: number) => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
    const lo = ring(r0, y0), hi = ring(r1, y1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; add([lo[i]!, hi[i]!, hi[j]!, lo[j]!]); }
    add([...hi].reverse());
  } else {
    // follaje: arbusto facetado de dos anillos girados entre sí (low-poly), más ancho abajo que arriba
    const n = 7, y1 = y0 + h;
    const top: Vec3 = [cx, y1, cz], bot: Vec3 = [cx, y0 + h * 0.08, cz];
    const ring = (k: number, rf: number, yf: number) => Array.from({ length: n }, (_, i): Vec3 => {
      const a = ((i + k * 0.5) / n) * Math.PI * 2;
      return [cx + Math.cos(a) * rf * w / 2, y0 + yf * h, cz + Math.sin(a) * rf * d / 2];
    });
    const lo = ring(0, 1, 0.38), hi = ring(1, 0.78, 0.74);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      add([lo[i]!, bot, lo[j]!].reverse());
      add([lo[j]!, lo[i]!, hi[i]!]);
      add([lo[j]!, hi[i]!, hi[j]!]);
      add([hi[j]!, hi[i]!, top]);
    }
  }
  // el piso se pinta primero en el póster (orden del pintor)
  if (it.mat === 'floor') out.forEach((f) => { f.ground = true; });
  return out;
}

export const allFaces = (): Face[] => LAYOUT.flatMap(itemFaces);

/** Triángulos por material para la escena 3D: posiciones y normales planas (look facetado). */
export function meshData(): Record<Mat, { position: Float32Array; normal: Float32Array }> {
  const acc = {} as Record<Mat, { p: number[]; n: number[] }>;
  for (const f of allFaces()) {
    const a = (acc[f.mat] ??= { p: [], n: [] });
    for (let i = 1; i < f.pts.length - 1; i++) {
      for (const v of [f.pts[0]!, f.pts[i]!, f.pts[i + 1]!]) { a.p.push(...v); a.n.push(...f.n); }
    }
  }
  const out = {} as Record<Mat, { position: Float32Array; normal: Float32Array }>;
  for (const k of Object.keys(acc) as Mat[]) out[k] = { position: new Float32Array(acc[k].p), normal: new Float32Array(acc[k].n) };
  return out;
}

/** Puntos del recorrido: recepción → sala de espera → consultorio. */
export interface CamKey { room: string; pos: Vec3; target: Vec3 }
export const CAM_KEYS: readonly CamKey[] = [
  { room: 'Recepción', pos: [-0.4, 4.8, 7.8], target: [-3.2, 0.2, 1.4] },
  { room: 'Sala de espera', pos: [5.0, 5.4, 8.2], target: [2.4, 0.1, 1.8] },
  { room: 'Consultorio', pos: [8.2, 6.0, 3.0], target: [3.1, 0.1, -2.0] },
];
/** Campo de visión vertical con el escenario a 16:10. */
export const FOV = 38;
/** Fracción del avance que la cámara se queda quieta en cada punto (a cada lado). */
export const HOLD = 0.1;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Suavizado con arranque y llegada lentos (smootherstep). */
export const ease = (t: number) => { const x = clamp01(t); return x * x * x * (x * (x * 6 - 15) + 10); };

/** Avance 0…1 → tramo `i` (entre el punto i y el i+1) y mezcla suavizada `f`, con pausas en cada punto. */
export function legAt(p: number, n = CAM_KEYS.length, hold = HOLD): { i: number; f: number } {
  const legs = n - 1;
  const s = clamp01(p) * legs;
  const i = Math.min(legs - 1, Math.floor(s));
  const local = s - i; // 0…1 dentro del tramo
  const h = hold * legs; // la pausa en unidades de tramo
  return { i, f: ease((local - h) / (1 - 2 * h)) };
}

/** Cámara a un avance dado: posición, objetivo y cuarto más cercano (índice). */
export function cameraAt(p: number, keys: readonly CamKey[] = CAM_KEYS): { pos: Vec3; target: Vec3; room: number } {
  const { i, f } = legAt(p, keys.length);
  const a = keys[i]!, b = keys[i + 1]!;
  const mix = (u: Vec3, v: Vec3): Vec3 => [u[0] * (1 - f) + v[0] * f, u[1] * (1 - f) + v[1] * f, u[2] * (1 - f) + v[2] * f];
  return { pos: mix(a.pos, b.pos), target: mix(a.target, b.target), room: i + (f >= 0.5 ? 1 : 0) };
}

/**
 * Avance del recorrido según dónde está el escenario en la pantalla: 0 cuando su centro está al 90 % de la
 * altura de la ventana (entrando por abajo), 1 cuando llega al 25 % (saliendo por arriba).
 */
export function walkProgress(centerY: number, viewportH: number): number {
  if (viewportH <= 0) return 0;
  return clamp01((viewportH * 0.9 - centerY) / (viewportH * 0.65));
}

/** Campo de visión vertical para otra proporción: conserva el ancho visible de 16:10 sin pasar de 60°. */
export function fovFor(aspect: number, base = FOV): number {
  const ref = 16 / 10;
  if (aspect >= ref) return base;
  const t = Math.tan((base * Math.PI) / 360) * (ref / Math.max(aspect, 0.3));
  return Math.min(60, (Math.atan(t) * 360) / Math.PI);
}

/** Proyección en perspectiva igual a la de PerspectiveCamera de three.js (fov vertical, lookAt con +y arriba). */
export function projector(pos: Vec3, target: Vec3, fovDeg: number, w: number, h: number) {
  const f = normalize(sub(target, pos));
  const r = normalize(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const k = 1 / Math.tan((fovDeg * Math.PI) / 360);
  const aspect = w / h;
  return (p: Vec3): [number, number, number] => {
    const d = sub(p, pos);
    const z = Math.max(1e-3, dot(d, f));
    const x = (dot(d, r) * k) / (z * aspect), y = (dot(d, u) * k) / z;
    return [((x + 1) / 2) * w, ((1 - y) / 2) * h, z];
  };
}

/** Luz común a la escena y al póster: tono cálido desde arriba a la izquierda y al frente. */
export const KEY_DIR: Vec3 = normalize([-4, 8, 5]);

const hex = (c: string): Vec3 => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as Vec3;
const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Sombreado plano del póster: hemisferio suave + luz principal cálida, con un poco de compresión de altas luces. */
export function shade(color: string, n: Vec3): string {
  const sky = 0.62 + 0.3 * (n[1] * 0.5 + 0.5);
  const key = Math.max(0, dot(n, KEY_DIR)) * 0.55;
  const warm: Vec3 = [1, 0.96, 0.9];
  const c = hex(color).map((v, i) => {
    const lin = toLin(v) * (sky + key * warm[i]!);
    return toSrgb((lin / (1 + lin * 0.12)) * 1.0);
  });
  return '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
}

/**
 * Póster SVG del último cuadro (consultorio): orden del pintor por distancia del centro de cada cara a la
 * cámara, con las caras traseras descartadas. Los muros van en tramos cortos para que el orden no falle.
 */
export function posterSvg(w = 960, h = 600, key: CamKey = CAM_KEYS[CAM_KEYS.length - 1]!): string {
  const proj = projector(key.pos, key.target, fovFor(w / h), w, h);
  const faces = allFaces()
    .filter((f) => dot(f.n, sub(key.pos, f.pts[0]!)) > 0)
    .map((f) => {
      const c = f.pts.reduce<Vec3>((s, p) => [s[0] + p[0] / f.pts.length, s[1] + p[1] / f.pts.length, s[2] + p[2] / f.pts.length], [0, 0, 0]);
      return { f, dist: Math.hypot(...sub(c, key.pos)) };
    })
    .sort((a, b) => (a.f.ground === b.f.ground ? b.dist - a.dist : a.f.ground ? -1 : 1));
  const r = (v: number) => Math.round(v).toString();
  const polys = faces.map(({ f }) => {
    const pts = f.pts.map((p) => { const [x, y] = proj(p); return `${r(x)},${r(y)}`; }).join(' ');
    const fill = shade(PALETTE[f.mat], f.n);
    return `<polygon points="${pts}" fill="${fill}" stroke="${fill}" stroke-width="0.6" stroke-linejoin="round"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6fbfa"/><stop offset="1" stop-color="#e4f2f0"/></linearGradient></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#bg)"/>${polys.join('')}</svg>`;
}
