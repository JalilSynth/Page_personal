/**
 * Esqueleto del osito polar de «Academia Polar» (de pie, estilo chibi) y su animación con principios de animación de
 * personajes (puro: sin DOM ni three.js; lo usa src/scene/polar-oso-scene.ts y lo vigila vitest).
 *
 * - **Huesos** (18): raíz (cadera) → columna → pecho → cuello → cabeza → orejas; pecho → hombro → codo → muñeca de cada
 *   brazo; raíz → cadera → rodilla → pie de cada pierna. En reposo todos sin giro: sus ejes son los del mundo (y arriba,
 *   frente +z) y basta con girarlos. Las articulaciones salen del modelo (src/lib/academia-polar-modelo.ts).
 * - **Pesos** calculados al cargar: cada brazo y pierna reparte sus vértices a lo largo de su cadena con transiciones
 *   anchas (el codo y la rodilla se doblan en curva, como peluche); el cuerpo por altura; las orejas con zona de mezcla.
 * - **Pose** (`poseOso`): la de la referencia (una mano en la cadera, la otra libre) más un reposo vivo (respira con
 *   volumen constante, pasa el peso de una pierna a otra, la cabeza llega tarde) y el saludo: anticipación, arcos,
 *   acción superpuesta (hombro → codo → muñeca con retraso), ojitos felices y rebote. Orejas: resortes en la escena.
 */
import { ART } from './academia-polar-modelo';

export type V3 = [number, number, number];

/** Tiempos del saludo (s): anticipación, subida, meneo (Hz), bajada y total. */
export const SALUDO = { anticipa: 0.3, sube: 0.45, hz: 1.8, baja: 0.6, total: 3.1 } as const;
const saludoDur = () => SALUDO;

export type Hueso =
  | 'raiz' | 'columna' | 'pecho' | 'cuello' | 'cabeza' | 'oreja_i' | 'oreja_d'
  | 'hombro_d' | 'codo_d' | 'muneca_d' | 'hombro_i' | 'codo_i' | 'muneca_i'
  | 'cadera_d' | 'rodilla_d' | 'pie_d' | 'cadera_i' | 'rodilla_i' | 'pie_i';

const e = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];
/** Posición de cada articulación en reposo (coordenadas del mundo) y su padre. El orden respeta la jerarquía. */
export const HUESOS: readonly { n: Hueso; p: V3; padre: Hueso | null }[] = [
  { n: 'raiz', p: [0, 0.56, 0], padre: null },
  { n: 'columna', p: [0, 0.8, 0], padre: 'raiz' },
  { n: 'pecho', p: [0, 1.04, 0], padre: 'columna' },
  { n: 'cuello', p: [0, 1.2, 0], padre: 'pecho' },
  { n: 'cabeza', p: [0, 1.4, 0.02], padre: 'cuello' },
  { n: 'oreja_i', p: [-0.42, 2.02, -0.05], padre: 'cabeza' },
  { n: 'oreja_d', p: [0.42, 2.02, -0.05], padre: 'cabeza' },
  ...(['d', 'i'] as const).flatMap((l) => {
    const s = l === 'd' ? 1 : -1;
    return [
      { n: `hombro_${l}` as Hueso, p: e(ART.hombro, s), padre: 'pecho' as Hueso },
      { n: `codo_${l}` as Hueso, p: e(ART.codo, s), padre: `hombro_${l}` as Hueso },
      { n: `muneca_${l}` as Hueso, p: e(ART.muneca, s), padre: `codo_${l}` as Hueso },
      { n: `cadera_${l}` as Hueso, p: e(ART.cadera, s), padre: 'raiz' as Hueso },
      { n: `rodilla_${l}` as Hueso, p: e(ART.rodilla, s), padre: `cadera_${l}` as Hueso },
      { n: `pie_${l}` as Hueso, p: e(ART.tobillo, s), padre: `rodilla_${l}` as Hueso },
    ];
  }),
];
export const INDICE = Object.fromEntries(HUESOS.map((h, i) => [h.n, i])) as Record<Hueso, number>;
const P = Object.fromEntries(HUESOS.map((h) => [h.n, h.p])) as Record<Hueso, V3>;

/** Cadenas: articulaciones en orden y la punta (fin del último hueso). */
interface Cadena { huesos: Hueso[]; punta: V3; mezcla: number }
const brazo = (l: 'd' | 'i'): Cadena => ({ huesos: [`hombro_${l}`, `codo_${l}`, `muneca_${l}`] as Hueso[], punta: e([0.7, 0.48, 0.1], l === 'd' ? 1 : -1), mezcla: 0.09 });
const pierna = (l: 'd' | 'i'): Cadena => ({ huesos: [`cadera_${l}`, `rodilla_${l}`, `pie_${l}`] as Hueso[], punta: e([0.22, 0.08, 0.32], l === 'd' ? 1 : -1), mezcla: 0.07 });
export const CADENAS = {
  brazo_d: brazo('d'),
  brazo_i: brazo('i'),
  pierna_d: pierna('d'),
  pierna_i: pierna('i'),
  columna: { huesos: ['raiz', 'columna', 'pecho'] as Hueso[], punta: [0, 1.4, 0] as V3, mezcla: 0.12 },
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const suave = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Pesos (hueso → peso) de un punto a lo largo de una cadena: proyecta el punto en la polilínea y mezcla en cada junta. */
export function pesosCadena(p: V3, c: Cadena): Map<Hueso, number> {
  const pts = [...c.huesos.map((h) => P[h]), c.punta];
  // Longitud acumulada hasta cada junta y la del punto proyectado.
  const acum = [0];
  let mejor = Infinity, s = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k]!, b = pts[k + 1]!;
    const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(...ab);
    const u = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (L * L), 0, 1);
    const d = dist(p, [a[0] + ab[0] * u, a[1] + ab[1] * u, a[2] + ab[2] * u]);
    if (d < mejor) { mejor = d; s = acum[k]! + u * L; }
    acum.push(acum[k]! + L);
  }
  const w = new Map<Hueso, number>();
  const h = c.mezcla;
  c.huesos.forEach((nombre, k) => {
    // Sube en la junta k (excepto la primera) y baja en la k + 1 (excepto la última): partición de la unidad.
    const sube = k === 0 ? 1 : suave((s - acum[k]! + h) / (2 * h));
    const baja = k === c.huesos.length - 1 ? 0 : suave((s - acum[k + 1]! + h) / (2 * h));
    const v = sube - baja;
    if (v > 1e-4) w.set(nombre, v);
  });
  return w;
}

/** Máscara suave (1 dentro, 0 fuera) de un elipsoide con un borde de mezcla relativo. */
export function mascara(p: V3, c: V3, r: V3, borde = 0.35): number {
  const d = Math.sqrt(((p[0] - c[0]) / r[0]) ** 2 + ((p[1] - c[1]) / r[1]) ** 2 + ((p[2] - c[2]) / r[2]) ** 2);
  return 1 - suave((d - 1) / borde);
}

const mezclar = (base: Map<Hueso, number>, otro: Map<Hueso, number>, m: number) => {
  if (m <= 0) return base;
  const out = new Map<Hueso, number>();
  for (const [k, v] of base) out.set(k, v * (1 - m));
  for (const [k, v] of otro) out.set(k, (out.get(k) ?? 0) + v * m);
  return out;
};

/** Pesos de un vértice según la pieza a la que pertenece. Ojos, nariz y boca van rígidos (no pasan por aquí). */
export function pesosVertice(pieza: string, p: V3): Map<Hueso, number> {
  switch (pieza) {
    case 'brazo_d': return pesosCadena(p, CADENAS.brazo_d);
    case 'brazo_i': return pesosCadena(p, CADENAS.brazo_i);
    case 'pierna_d': return pesosCadena(p, CADENAS.pierna_d);
    case 'pierna_i': return pesosCadena(p, CADENAS.pierna_i);
    case 'cuerpo': return pesosCadena(p, CADENAS.columna);
    case 'cabeza': {
      let w = new Map<Hueso, number>([['cabeza', 1]]);
      for (const [l, sx] of [['oreja_i', -1], ['oreja_d', 1]] as const) {
        w = mezclar(w, new Map([[l, 1]]), mascara(p, [sx * 0.48, 2.15, -0.05], [0.2, 0.17, 0.16], 0.5));
      }
      return w;
    }
    default:
      return new Map([['cabeza', 1]]);
  }
}

/** Los 4 pesos mayores (normalizados) en el formato de skinIndex / skinWeight. */
export function top4(w: Map<Hueso, number>): { i: [number, number, number, number]; w: [number, number, number, number] } {
  const orden = [...w].filter(([, v]) => v > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const suma = orden.reduce((s, [, v]) => s + v, 0) || 1;
  const i: [number, number, number, number] = [0, 0, 0, 0];
  const ww: [number, number, number, number] = [0, 0, 0, 0];
  orden.forEach(([n, v], k) => { i[k] = INDICE[n]; ww[k] = v / suma; });
  if (!orden.length) ww[0] = 1;
  return { i, w: ww };
}

/* ---------- Pose ---------- */

/** Giro (x, y, z en rad, orden XYZ) de cada hueso; los que faltan quedan en reposo. */
export type Pose = Partial<Record<Hueso, V3>>;
export interface PoseCompleta {
  huesos: Pose;
  /** Estirar (> 1) o apretar (< 1) el cuerpo desde el piso, con volumen constante. */
  estira: number;
  /** Apertura extra de los ojos: 1 normal, < 1 ojitos felices entrecerrados. */
  ojos: number;
}

const s = Math.sin;
const TAU = Math.PI * 2;
/** Curva que sube a 1 entre a y b y regresa a 0 entre c y d (suavizada). */
const ventana = (t: number, a: number, b: number, c: number, d: number) => suave((t - a) / (b - a)) * (1 - suave((t - c) / (d - c)));
/** easeOutBack: llega con un pequeño rebase (arco con «remate»). */
const back = (t: number, k = 1.9) => { const u = clamp(t, 0, 1) - 1; return 1 + (k + 1) * u ** 3 + k * u ** 2; };

/** Pose base de la referencia: brazo izquierdo con la mano en la cadera (codo afuera y un poco atrás). */
export const MANO_CADERA = { hombro: [0.05, -0.32, -0.62] as V3, codo: [0.2, 0.25, 1.95] as V3, muneca: [0, 0, 0.55] as V3 };
/** Brazo derecho relajado, pegadito al cuerpo. */
export const BRAZO_SUELTO: V3 = [0, 0, -0.22];

/**
 * Brazo que saluda a los t segundos de empezar (0 ≤ t < SALUDO.total): giros extra sobre el brazo suelto. Cada
 * articulación sigue su propia curva con retraso respecto a la anterior (acción superpuesta): el brazo dibuja un arco
 * con el codo doblado y la pata llega al último, floja. Fuera del saludo todo en 0.
 */
export function brazoSaludo(t: number): { hombro: V3; codo: V3; muneca: V3 } {
  const D = saludoDur();
  const cero: V3 = [0, 0, 0];
  if (!(t > 0) || t >= D.total) return { hombro: cero, codo: cero, muneca: cero };
  const subida = (tt: number) => {
    if (tt < D.anticipa) return -0.12 * suave(tt / D.anticipa); // se recoge antes de subir
    const k = (tt - D.anticipa) / D.sube;
    const arriba = -0.12 + 1.12 * back(k);
    const baja = suave((tt - (D.total - D.baja)) / (D.baja * 0.85));
    return arriba * (1 - baja);
  };
  // Mientras sube o baja, el codo se dobla de más (el brazo viaja recogido en arco, nunca estirado como palo).
  const transito = (tt: number) => {
    const k1 = (tt - D.anticipa * 0.6) / (D.sube + D.anticipa * 0.4), k2 = (tt - (D.total - D.baja)) / D.baja;
    return (k1 > 0 && k1 < 1 ? s(Math.PI * k1) : 0) + (k2 > 0 && k2 < 1 ? s(Math.PI * k2) : 0);
  };
  const fase = (tt: number) => TAU * D.hz * Math.max(0, tt - D.anticipa - D.sube * 0.6);
  const meneo = (tt: number) => ventana(tt, D.anticipa + D.sube * 0.5, D.anticipa + D.sube + 0.15, D.total - D.baja - 0.2, D.total - D.baja + 0.15);
  const u = subida(t), uc = subida(t - 0.07), um = subida(t - 0.13);
  const tr = transito(t);
  const up = Math.max(0, u), upc = Math.max(0, uc), upm = Math.max(0, um);
  // Arriba (como en la ilustración): brazo casi horizontal hacia afuera y antebrazo vertical, con la pata al lado del
  // cachete y la palma al frente. Se menea desde el codo; la muñeca va detrás.
  const hombro: V3 = [0.3 * up, -0.1 * up, 1.24 * u + 0.06 * s(fase(t) + 2.6) * meneo(t)];
  const codo: V3 = [0.1 * upc - 0.25 * tr, 0, 1.35 * upc + 0.65 * tr + 0.38 * s(fase(t - 0.04)) * meneo(t)];
  const muneca: V3 = [-0.1 * upm - 0.15 * transito(t - 0.06), 0, 0.05 * upm + 0.3 * transito(t - 0.06) + 0.42 * s(fase(t - 0.13) - 0.9) * meneo(t)];
  return { hombro, codo, muneca };
}

export interface EntradaPose {
  /** Segundos desde que cargó (reposo). */
  t: number;
  /** Segundos desde que empezó el saludo (< 0 = sin saludo). */
  saludo: number;
  /** Mirada suavizada (cabeceo, giro, ladeo). */
  mira: V3;
}

const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/**
 * Pose completa de un instante: la de la referencia, un reposo vivo (respira con volumen constante; pasa el peso de una
 * pierna a la otra con la cadera, el pecho compensa y la cabeza llega tarde; la mirada se reparte entre cuello y
 * cabeza) más el saludo con todo el cuerpo.
 */
export function poseOso(ent: EntradaPose): PoseCompleta {
  const D = saludoDur();
  const { t } = ent;
  const ts = ent.saludo;
  const enSaludo = ts > 0 && ts < D.total;
  const tt = enSaludo ? ts : -1;

  const resp = s((TAU * t) / 3.6);
  const peso = s((TAU * t) / 6.2); // paso de peso lento
  const pesoTarde = s((TAU * (t - 0.5)) / 6.2);

  const ant = enSaludo ? ventana(tt, 0, D.anticipa * 0.9, D.anticipa, D.anticipa + 0.25) : 0;
  const arriba = enSaludo ? ventana(tt, D.anticipa, D.anticipa + D.sube, D.total - D.baja, D.total - 0.05) : 0;
  const fase = enSaludo ? TAU * D.hz * Math.max(0, tt - D.anticipa - D.sube * 0.6) : 0;
  const rebote = ts >= D.total - D.baja * 0.5 && ts < D.total + 0.7 ? Math.exp(-6 * Math.max(0, ts - D.total + 0.12)) * s(TAU * 1.7 * Math.max(0, ts - D.total + 0.12)) : 0;
  const b = brazoSaludo(ts);

  const estira = 1 + 0.012 * resp - 0.05 * ant + 0.03 * arriba * (0.6 + 0.4 * s(fase * 2)) - 0.03 * rebote;
  const [mx, my, mz] = ent.mira;
  // Paso de peso: la cadera se ladea hacia un lado; la pierna de ese lado se estira y la otra dobla poquito la rodilla.
  const cadera = 0.035 * peso - 0.035 * arriba;
  const huesos: Pose = {
    raiz: [0.05 * ant, 0.03 * pesoTarde, cadera + 0.02 * s(fase) * arriba],
    columna: [0.015 * resp + 0.05 * ant, 0, -0.6 * cadera - 0.02 * arriba],
    pecho: [0.01 * resp, 0.05 * arriba, -0.3 * cadera - 0.02 * s(fase - 0.6) * arriba],
    cuello: [0.4 * mx + 0.07 * ant, 0.4 * my, 0.4 * mz - 0.012 * pesoTarde + 0.04 * arriba],
    cabeza: [0.6 * mx + 0.025 * resp - 0.04 * arriba, 0.6 * my + 0.08 * arriba, 0.6 * mz - 0.016 * pesoTarde - 0.16 * arriba - 0.05 * s(fase - 1.1) * arriba],
    hombro_d: suma(BRAZO_SUELTO, suma([0, 0, -0.012 * resp], b.hombro)),
    codo_d: suma([0, 0, 0.1], b.codo),
    // En reposo la palma (con sus cojinetes) mira al cuerpo; al saludar gira al frente.
    muneca_d: suma(b.muneca, [0, -1.8 * (1 - Math.min(1, Math.max(0, b.hombro[2] / 1.0))), 0]),
    hombro_i: suma(MANO_CADERA.hombro, [0, 0, 0.01 * resp]),
    codo_i: MANO_CADERA.codo,
    muneca_i: MANO_CADERA.muneca,
    // Las piernas contrarrestan la cadera para que los pies sigan plantados; una rodilla se afloja con el peso.
    cadera_d: [-0.05 * Math.max(0, -peso), 0, -cadera],
    rodilla_d: [0.08 * Math.max(0, -peso) + 0.05 * ant, 0, 0],
    pie_d: [-0.03 * Math.max(0, -peso), 0, 0],
    cadera_i: [-0.05 * Math.max(0, peso), 0, -cadera],
    rodilla_i: [0.08 * Math.max(0, peso) + 0.05 * ant, 0, 0],
    pie_i: [-0.03 * Math.max(0, peso), 0, 0],
  };
  return { huesos, estira, ojos: 1 - 0.38 * arriba };
}

/* ---------- Resortes (movimiento secundario) ---------- */

export interface Resorte { x: number; v: number }

/**
 * Un paso de resorte amortiguado (subamortiguado: rebota un par de veces) hacia `meta`, estable con dt variables
 * (subpasos de ≤ 1/120 s). k = rigidez, c = amortiguamiento.
 */
export function resorte(r: Resorte, meta: number, dt: number, k = 90, c = 7): Resorte {
  let { x, v } = r;
  const n = Math.max(1, Math.ceil(Math.max(0, dt) * 120));
  const h = Math.max(0, dt) / n;
  for (let i = 0; i < n; i++) {
    v += (k * (meta - x) - c * v) * h;
    x += v * h;
  }
  return { x, v };
}
