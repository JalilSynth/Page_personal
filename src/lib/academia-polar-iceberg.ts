/**
 * Iceberg de la ruta del temario de «Academia Polar» (sitio de muestra): geometría low-poly, camino de estrellas en espiral,
 * cámara que orbita con el avance, cielo, aurora y el póster SVG del estado final. Todo puro (sin DOM ni three.js): lo usan
 * la escena 3D (src/scene/polar-iceberg-scene.ts) y el póster que pinta el servidor, así los dos encuadran igual.
 * Ejes como en three.js: y hacia arriba; el agua es el plano y = 0.
 */
import { prng } from './prng';

export type V3 = [number, number, number];

/** Paleta de la marca (src/styles/academia-polar.css) y tonos del hielo. */
export const TONOS = {
  cielo: '#1a1446', // tinta de la marca
  agua: '#2b2a7c',
  hielo: '#f6f9ff',
  hieloMedio: '#dce8fb',
  hieloBajo: '#c3d7f5',
  hieloHondo: '#7fa3dc',
  apagada: '#8a80d4',
  amarillo: '#ffd23f',
  violeta: '#5b2ee0',
  menta: '#8fe3cf',
  lila: '#b9a2ff',
  estrellaCielo: '#eef3fb',
} as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- Iceberg ---------- */

/** Perfil nominal (radio por altura) de abajo (bajo el agua) hacia arriba; la punta va aparte. */
export const PERFIL: readonly { y: number; r: number }[] = [
  { y: -0.7, r: 1.0 },
  { y: -0.12, r: 1.28 },
  { y: 0.1, r: 1.34 },
  { y: 0.55, r: 1.1 },
  { y: 1.05, r: 0.86 },
  { y: 1.5, r: 0.55 },
  { y: 1.9, r: 0.26 },
];
export const LADOS = 9;
export const FONDO: V3 = [0.05, -1.55, 0.02];
export const CIMA: V3 = [0.12, 2.28, -0.06];

/** Radio nominal del iceberg a la altura y (interpolación lineal del perfil; 0 fuera de él). */
export function radioEn(y: number): number {
  if (y <= PERFIL[0]!.y) return 0;
  for (let i = 0; i < PERFIL.length - 1; i++) {
    const a = PERFIL[i]!, b = PERFIL[i + 1]!;
    if (y <= b.y) return lerp(a.r, b.r, (y - a.y) / (b.y - a.y));
  }
  const u = PERFIL[PERFIL.length - 1]!;
  return Math.max(0, lerp(u.r, 0, (y - u.y) / (CIMA[1] - u.y)));
}

/** Color del hielo por altura: azul hondo bajo el agua, blanco en la cima. */
export function colorHielo(y: number): string {
  if (y < -0.05) return TONOS.hieloHondo;
  if (y < 0.4) return TONOS.hieloBajo;
  if (y < 1.2) return TONOS.hieloMedio;
  return TONOS.hielo;
}

export interface Cara { v: [V3, V3, V3]; color: string }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const normalCara = (c: Cara) => norm(cross(sub(c.v[1], c.v[0]), sub(c.v[2], c.v[0])));
export const centroCara = (c: Cara): V3 => [0, 1, 2].map((k) => (c.v[0][k]! + c.v[1][k]! + c.v[2][k]!) / 3) as V3;

/**
 * Caras del iceberg (triángulos con su color, orientados hacia afuera). Determinista: la semilla fija el «tallado».
 * Anillos de LADOS vértices con un poco de ruido en ángulo, radio y altura, cerrados por un fondo y una cima.
 */
export function icebergCaras(semilla = 7): Cara[] {
  const r = prng(semilla);
  const anillos: V3[][] = PERFIL.map((p, i) =>
    Array.from({ length: LADOS }, (_, j) => {
      const a = ((j + (r() - 0.5) * 0.5) / LADOS) * Math.PI * 2;
      const rad = p.r * (0.82 + r() * 0.34);
      // El anillo de la línea de flotación (i = 2) no se mueve en altura: el agua lo corta limpio.
      const y = p.y + (i === 2 ? 0 : (r() - 0.5) * 0.16);
      return [Math.cos(a) * rad, y, Math.sin(a) * rad] as V3;
    }),
  );
  const tris: [V3, V3, V3][] = [];
  for (let i = 0; i < anillos.length - 1; i++) {
    const lo = anillos[i]!, up = anillos[i + 1]!;
    for (let j = 0; j < LADOS; j++) {
      const k = (j + 1) % LADOS;
      tris.push([lo[j]!, lo[k]!, up[k]!], [lo[j]!, up[k]!, up[j]!]);
    }
  }
  const primero = anillos[0]!, ultimo = anillos[anillos.length - 1]!;
  for (let j = 0; j < LADOS; j++) {
    const k = (j + 1) % LADOS;
    tris.push([FONDO, primero[k]!, primero[j]!], [ultimo[j]!, ultimo[k]!, CIMA]);
  }
  // Orienta cada cara hacia afuera respecto a un punto interior (la forma es estrellada alrededor de él).
  const centro: V3 = [0, 0.3, 0];
  return tris.map((v) => {
    const c: Cara = { v, color: '' };
    const m = centroCara(c);
    if (dot(normalCara(c), sub(m, centro)) < 0) c.v = [v[0], v[2], v[1]];
    c.color = colorHielo(m[1]);
    return c;
  });
}

/* ---------- Camino de estrellas ---------- */

/** Ángulo inicial y vueltas del camino alrededor del iceberg. */
export const THETA0 = -0.35;
export const GIRO = Math.PI * 0.95;
/** Avance (0–1) de cada hito: primaria, secundaria, preparatoria y la meta. */
export const HITOS = [0, 1 / 3, 2 / 3, 1] as const;
/** Estrellas chicas entre cada par de hitos. */
export const ENTRE = 4;

export const anguloRuta = (t: number) => THETA0 + clamp01(t) * GIRO;

/** Punto del camino en t ∈ [0, 1]: sube en espiral pegado al hielo y termina flotando sobre la cima (la meta). */
export function puntoRuta(t: number): V3 {
  const k = clamp01(t);
  const y = lerp(0.22, 2.68, k);
  const rad = (radioEn(Math.min(y, 1.9)) + 0.42) * (1 - smooth(0.78, 1, k));
  const a = anguloRuta(k);
  return [Math.cos(a) * rad + CIMA[0] * smooth(0.78, 1, k), y, Math.sin(a) * rad + CIMA[2] * smooth(0.78, 1, k)];
}

export interface Tubo { posiciones: number[]; normales: number[]; indices: number[]; anillos: number; lados: number }

/**
 * Tubo delgado a lo largo del camino (en vez de TubeGeometry + curvas de three.js, que pesan en el chunk): `tramos` + 1
 * anillos de `lados` vértices, perpendiculares a la tangente. Los índices van en orden de avance, así dibujar los primeros
 * k · lados · 6 índices (drawRange) muestra el camino hasta k / tramos.
 */
export function tuboRuta(tramos: number, radio: number, lados: number): Tubo {
  const posiciones: number[] = [], normales: number[] = [], indices: number[] = [];
  for (let i = 0; i <= tramos; i++) {
    const t = i / tramos;
    const p = puntoRuta(t);
    const tan = norm(sub(puntoRuta(Math.min(1, t + 1e-3)), puntoRuta(Math.max(0, t - 1e-3))));
    // Base perpendicular a la tangente; «arriba» de referencia cambia si la tangente se vuelve casi vertical.
    const ref: V3 = Math.abs(tan[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    const a = norm(cross(tan, ref)), b = cross(tan, a);
    for (let j = 0; j < lados; j++) {
      const ang = (j / lados) * Math.PI * 2;
      const n: V3 = [0, 1, 2].map((k) => a[k]! * Math.cos(ang) + b[k]! * Math.sin(ang)) as V3;
      normales.push(...n);
      posiciones.push(p[0] + n[0] * radio, p[1] + n[1] * radio, p[2] + n[2] * radio);
    }
  }
  for (let i = 0; i < tramos; i++) {
    for (let j = 0; j < lados; j++) {
      const k = (j + 1) % lados;
      const a0 = i * lados + j, a1 = i * lados + k, b0 = a0 + lados, b1 = a1 + lados;
      indices.push(a0, b0, a1, a1, b0, b1);
    }
  }
  return { posiciones, normales, indices, anillos: tramos + 1, lados };
}

export interface EstrellaRuta { t: number; grande: boolean; hito: number }

/** Las estrellas del camino en orden: 4 grandes (hitos) y ENTRE chicas entre cada par. */
export function estrellasRuta(): EstrellaRuta[] {
  const out: EstrellaRuta[] = [];
  for (let h = 0; h < HITOS.length; h++) {
    out.push({ t: HITOS[h]!, grande: true, hito: h });
    if (h === HITOS.length - 1) break;
    for (let m = 1; m <= ENTRE; m++) out.push({ t: lerp(HITOS[h]!, HITOS[h + 1]!, m / (ENTRE + 1)), grande: false, hito: h });
  }
  return out;
}

/** ¿Está encendida la estrella del camino situada en t con el avance p? (tolerancia por redondeos) */
export const estrellaEncendida = (p: number, t: number) => p + 1e-4 >= t;

/**
 * Estrella «inflada» de 5 puntas: 10 vértices en el contorno (plano XY) y un vértice al frente y otro atrás (eje Z).
 * Devuelve triángulos planos (9 números por cara), orientados hacia afuera. 20 caras.
 */
export function estrellaPrisma(exterior: number, interior: number, grosor: number): number[] {
  const borde: V3[] = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? interior : exterior;
    return [Math.cos(a) * r, Math.sin(a) * r, 0];
  });
  const frente: V3 = [0, 0, grosor], atras: V3 = [0, 0, -grosor];
  const out: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = borde[i]!, b = borde[(i + 1) % 10]!;
    out.push(...a, ...b, ...frente, ...b, ...a, ...atras);
  }
  return out;
}

/* ---------- Cámara ---------- */

export interface Camara { pos: V3; target: V3; fov: number }

export const DISTANCIA = 8.6;
/** Campo vertical según la proporción del escenario: en vertical necesita más para que quepa el ancho. */
export const fovPara = (aspecto: number) => (aspecto < 1 ? 38 : 30);

/** Ángulo de la cámara alrededor del iceberg: sigue a la estrella que se enciende con un poco de retraso. */
export const anguloCamara = (p: number) => lerp(THETA0 - 0.25, THETA0 + GIRO * 0.5, clamp01(p));

/**
 * La cámara orbita despacio (unos 110°) siguiendo al camino y sube poco a poco hasta mirar la cima. Al final mira al
 * centro del camino, así las cuatro estrellas grandes quedan a la vista en el póster.
 */
export function camaraRuta(p: number, aspecto: number): Camara {
  const k = clamp01(p);
  const a = anguloCamara(k);
  const d = aspecto < 1 ? DISTANCIA : DISTANCIA * 0.78;
  return {
    pos: [Math.cos(a) * d, lerp(1.05, 2.1, k), Math.sin(a) * d],
    target: [0, lerp(0.8, 1.38, k), 0],
    fov: fovPara(aspecto),
  };
}

/* ---------- Cielo y aurora ---------- */

/** Estrellas del cielo sobre una cúpula de radio 30 (solo arriba del horizonte). */
export function cieloEstrellas(n = 140, semilla = 11): V3[] {
  const r = prng(semilla);
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const el = 0.04 + Math.asin(r()) * 0.9; // más densas cerca del horizonte, pocas arriba
    return [Math.cos(a) * Math.cos(el) * 30, Math.sin(el) * 30, Math.sin(a) * Math.cos(el) * 30];
  });
}

export interface Cinta { base: V3[]; alto: number; color: string; opacidad: number }

/** Dos cintas de aurora: arcos ondulados lejos del iceberg (menta y lila de la marca, color único cada una). */
export function auroraCintas(): Cinta[] {
  const arco = (desde: number, hasta: number, radio: number, y: number, ondas: number, fase: number): V3[] =>
    Array.from({ length: 33 }, (_, i) => {
      const u = i / 32;
      const a = lerp(desde, hasta, u);
      const rr = radio + Math.sin(u * Math.PI * ondas + fase) * 1.6;
      return [Math.cos(a) * rr, y + Math.sin(u * Math.PI * (ondas + 0.5) + fase) * 1.3, Math.sin(a) * rr];
    });
  const atras = anguloCamara(1) + Math.PI; // detrás del iceberg visto desde la cámara final
  return [
    { base: arco(atras - 1.5, atras + 0.5, 20, 4.6, 3, 0.4), alto: 4.2, color: TONOS.menta, opacidad: 0.55 },
    { base: arco(atras - 0.2, atras + 1.7, 22, 6, 2, 1.7), alto: 3.4, color: TONOS.lila, opacidad: 0.4 },
  ];
}

/** Opacidad de la aurora en (u a lo largo, v hacia arriba): cae hacia arriba y se desvanece en los extremos. */
export const opacidadAurora = (u: number, v: number) => Math.pow(1 - clamp01(v), 1.6) * Math.sin(Math.PI * clamp01(u));

/* ---------- Proyección y póster ---------- */

export interface Proyectado { x: number; y: number; z: number }

/** Proyección en perspectiva (como PerspectiveCamera + lookAt) a un lienzo de w × h. z = profundidad (> 0 delante). */
export function proyectar(p: V3, cam: Camara, w: number, h: number): Proyectado {
  const f = norm(sub(cam.target, cam.pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const v = sub(p, cam.pos);
  const z = dot(v, f);
  const t = Math.tan((cam.fov * Math.PI) / 360);
  const nx = dot(v, r) / (z * t * (w / h));
  const ny = dot(v, u) / (z * t);
  return { x: ((nx + 1) / 2) * w, y: ((1 - ny) / 2) * h, z };
}

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const sombrear = (c: string, k: number) => `#${hex(c).map((v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join('')}`;
const LUZ = norm([-3, 5, 4]);

function estrellaPath(x: number, y: number, r: number): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    return `${n1(x + Math.cos(a) * rr)} ${n1(y + Math.sin(a) * rr)}`;
  });
  return `M${pts.join('L')}Z`;
}

/**
 * Póster del estado final (todas las estrellas encendidas), con el mismo encuadre que la cámara 3D en p = 1. Es lo primero
 * que se pinta (LCP ligero) y el respaldo fijo. Un mini «render» a SVG: caras visibles ordenadas por profundidad con un
 * sombreado plano (Lambert), agua translúcida sobre la parte sumergida, aurora en bandas y el camino de estrellas.
 */
export function posterSvg(aspecto: number, etiqueta: string): string {
  const W = 400, H = Math.round(W / aspecto);
  const cam = camaraRuta(1, aspecto);
  const P = (p: V3) => proyectar(p, cam, W, H);
  // Horizonte: un punto muy lejano a ras del agua, hacia donde mira la cámara.
  const f = norm([cam.target[0] - cam.pos[0], 0, cam.target[2] - cam.pos[2]]);
  const hor = P([cam.pos[0] + f[0] * 2000, 0, cam.pos[2] + f[2] * 2000]).y;

  const capas: string[] = [];
  capas.push(`<rect width="${W}" height="${H}" fill="${TONOS.cielo}"/>`);
  // Estrellas del cielo: un solo trazo con un punto cuadrado por estrella.
  const puntos = cieloEstrellas().map(P).filter((q) => q.z > 0 && q.y < hor - 2 && q.x > 0 && q.x < W && q.y > 0);
  capas.push(`<path d="${puntos.map((q) => `M${Math.round(q.x)} ${Math.round(q.y)}h2v2h-2z`).join('')}" fill="${TONOS.estrellaCielo}"/>`);
  // Aurora: cada cinta en 3 bandas de altura y 8 tramos a lo largo; la opacidad cae hacia arriba y en los extremos.
  const BANDAS = 3, TRAMOS = 8;
  for (const c of auroraCintas()) {
    const paso = (c.base.length - 1) / TRAMOS;
    const tramos: string[] = [];
    for (let b = 0; b < BANDAS; b++) {
      for (let t = 0; t < TRAMOS; t++) {
        const op = c.opacidad * opacidadAurora((t + 0.5) / TRAMOS, (b + 0.5) / BANDAS);
        if (op < 0.03) continue;
        const tramo = c.base.slice(t * paso, (t + 1) * paso + 1);
        const alto = (k: number) => (p: V3): V3 => [p[0], p[1] + (c.alto * k) / BANDAS, p[2]];
        const q = [...tramo.map(alto(b)), ...[...tramo].reverse().map(alto(b + 1))].map(P);
        if (q.some((v) => v.z <= 0)) continue;
        tramos.push(`<path d="M${q.map((v) => `${Math.round(v.x)} ${Math.round(v.y)}`).join('L')}Z" fill-opacity="${op.toFixed(2)}"/>`);
      }
    }
    capas.push(`<g fill="${c.color}">${tramos.join('')}</g>`);
  }

  const visibles = icebergCaras().filter((c) => dot(normalCara(c), sub(cam.pos, centroCara(c))) > 0);
  const cara = (c: Cara) => {
    const k = 0.8 + 0.28 * Math.max(0, dot(normalCara(c), LUZ));
    const q = c.v.map(P);
    const tono = sombrear(c.color, k);
    // Trazo del mismo color: tapa las rendijas de antialias entre caras vecinas.
    return `<path d="M${q.map((v) => `${n1(v.x)} ${n1(v.y)}`).join('L')}Z" fill="${tono}" stroke="${tono}" stroke-width=".6"/>`;
  };
  const prof = (c: Cara) => P(centroCara(c)).z;
  const bajo = visibles.filter((c) => centroCara(c)[1] < 0).sort((a, b) => prof(b) - prof(a));
  for (const c of bajo) capas.push(cara(c));
  capas.push(`<rect y="${n1(hor)}" width="${W}" height="${n1(H - hor)}" fill="${TONOS.agua}" fill-opacity="0.88"/>`);

  // Encima del agua: caras, tramos del camino y estrellas, de lejos a cerca.
  const piezas: { z: number; svg: string }[] = [];
  for (const c of visibles) if (centroCara(c)[1] >= 0) piezas.push({ z: prof(c), svg: cara(c) });
  const N = 48;
  for (let i = 0; i < N; i++) {
    const a = P(puntoRuta(i / N)), b = P(puntoRuta((i + 1) / N));
    piezas.push({ z: (a.z + b.z) / 2 - 0.05, svg: `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" stroke="${TONOS.amarillo}" stroke-width="2"/>` });
  }
  const escala = H / (2 * Math.tan((cam.fov * Math.PI) / 360)); // px por unidad a profundidad 1
  for (const e of estrellasRuta()) {
    const q = P(puntoRuta(e.t));
    const r = ((e.grande ? 0.24 : 0.09) * escala) / q.z;
    piezas.push({ z: q.z - 0.1, svg: `<path d="${estrellaPath(q.x, q.y, r)}" fill="${TONOS.amarillo}"/>` });
  }
  piezas.sort((a, b) => b.z - a.z);
  capas.push(...piezas.map((p) => p.svg));

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${etiqueta}" focusable="false" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" stroke-linecap="round">${capas.join('')}</svg>`;
}
