/**
 * Esqueleto del osito de «Academia Polar» y su animación con principios de animación de personajes (puro: sin DOM ni
 * three.js; lo usa src/scene/polar-oso-scene.ts y lo vigila vitest).
 *
 * - **Huesos** (20): raíz (cadera) → columna → pecho → cuello → cabeza → orejas; pecho → hombro → codo → muñeca de cada
 *   brazo y las dos tiras de la bufanda; raíz → cadera → rodilla → pie de cada pierna; cabeza → borla del birrete.
 *   En reposo todos sin giro: sus ejes son los del mundo (y arriba, frente +z) y basta con girarlos.
 * - **Pesos** calculados aquí, sin Blender: cada brazo y pierna reparte sus vértices a lo largo de la cadena con
 *   transiciones anchas (el codo se dobla en curva, como peluche, no como bisagra); la columna, por altura; orejas, tira
 *   de la bufanda y borla, con una zona de mezcla suave.
 * - **Pose** (`poseOso`): anticipación (se encoge antes de saludar), estirar y apretar (volumen constante), arcos,
 *   acción superpuesta (hombro → codo → muñeca con retraso: la pata «se deja llevar»), rebote al bajar y movimiento
 *   secundario (cuerpo, cabeza y piernas acompañan el saludo). Orejas, bufanda y borla van con resortes en la escena.
 */
export type V3 = [number, number, number];

/** Tiempos del saludo (s): anticipación, subida, meneo (Hz), bajada y total. */
export const SALUDO = { anticipa: 0.3, sube: 0.42, hz: 1.7, baja: 0.6, total: 3.1 } as const;
const saludoDur = () => SALUDO;

export type Hueso =
  | 'raiz' | 'columna' | 'pecho' | 'cuello' | 'cabeza' | 'oreja_i' | 'oreja_d' | 'borla'
  | 'hombro_d' | 'codo_d' | 'muneca_d' | 'hombro_i' | 'codo_i' | 'muneca_i'
  | 'cadera_d' | 'rodilla_d' | 'pie_d' | 'cadera_i' | 'rodilla_i' | 'pie_i'
  | 'bufanda_1' | 'bufanda_2';

/** Posición de cada articulación en reposo (coordenadas del mundo) y su padre. El orden respeta la jerarquía. */
export const HUESOS: readonly { n: Hueso; p: V3; padre: Hueso | null }[] = [
  { n: 'raiz', p: [0, 0.4, 0], padre: null },
  { n: 'columna', p: [0, 0.78, 0], padre: 'raiz' },
  { n: 'pecho', p: [0, 1.04, 0.02], padre: 'columna' },
  { n: 'cuello', p: [0, 1.22, 0.02], padre: 'pecho' },
  { n: 'cabeza', p: [0, 1.46, 0.04], padre: 'cuello' },
  { n: 'oreja_i', p: [-0.4, 2.06, -0.02], padre: 'cabeza' },
  { n: 'oreja_d', p: [0.4, 2.06, -0.02], padre: 'cabeza' },
  { n: 'borla', p: [0.42, 2.39, 0.03], padre: 'cabeza' },
  { n: 'hombro_d', p: [0.5, 1.06, 0.08], padre: 'pecho' },
  { n: 'codo_d', p: [0.555, 0.8, 0.25], padre: 'hombro_d' },
  { n: 'muneca_d', p: [0.545, 0.58, 0.38], padre: 'codo_d' },
  { n: 'hombro_i', p: [-0.5, 1.06, 0.08], padre: 'pecho' },
  { n: 'codo_i', p: [-0.555, 0.8, 0.25], padre: 'hombro_i' },
  { n: 'muneca_i', p: [-0.535, 0.58, 0.38], padre: 'codo_i' },
  { n: 'cadera_d', p: [0.3, 0.3, 0.02], padre: 'raiz' },
  { n: 'rodilla_d', p: [0.33, 0.22, 0.24], padre: 'cadera_d' },
  { n: 'pie_d', p: [0.33, 0.2, 0.44], padre: 'rodilla_d' },
  { n: 'cadera_i', p: [-0.3, 0.3, 0.02], padre: 'raiz' },
  { n: 'rodilla_i', p: [-0.33, 0.22, 0.24], padre: 'cadera_i' },
  { n: 'pie_i', p: [-0.33, 0.2, 0.44], padre: 'rodilla_i' },
  { n: 'bufanda_1', p: [0.22, 1.1, 0.5], padre: 'pecho' },
  { n: 'bufanda_2', p: [0.245, 0.92, 0.53], padre: 'bufanda_1' },
];
export const INDICE = Object.fromEntries(HUESOS.map((h, i) => [h.n, i])) as Record<Hueso, number>;
const P = Object.fromEntries(HUESOS.map((h) => [h.n, h.p])) as Record<Hueso, V3>;

/** Cadenas: articulaciones en orden y la punta (fin del último hueso). */
interface Cadena { huesos: Hueso[]; punta: V3; mezcla: number }
const brazo = (l: 'd' | 'i', punta: V3): Cadena => ({ huesos: [`hombro_${l}`, `codo_${l}`, `muneca_${l}`] as Hueso[], punta, mezcla: 0.09 });
const pierna = (l: 'd' | 'i', sx: number): Cadena => ({ huesos: [`cadera_${l}`, `rodilla_${l}`, `pie_${l}`] as Hueso[], punta: [sx * 0.33, 0.2, 0.68], mezcla: 0.06 });
export const CADENAS = {
  brazo_d: brazo('d', [0.53, 0.4, 0.58]),
  brazo_i: brazo('i', [-0.52, 0.4, 0.58]),
  pierna_d: pierna('d', 1),
  pierna_i: pierna('i', -1),
  columna: { huesos: ['raiz', 'columna', 'pecho'] as Hueso[], punta: [0, 1.3, 0.02] as V3, mezcla: 0.14 },
  bufanda: { huesos: ['bufanda_1', 'bufanda_2'] as Hueso[], punta: [0.26, 0.72, 0.56] as V3, mezcla: 0.07 },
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

/** Máscara de cápsula (segmento a–b de radio r, borde de mezcla en unidades). */
function capsula(p: V3, a: V3, b: V3, r: number, borde: number): number {
  const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const u = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1);
  return 1 - suave((dist(p, [a[0] + ab[0] * u, a[1] + ab[1] * u, a[2] + ab[2] * u]) - r) / borde);
}

const mezclar = (base: Map<Hueso, number>, otro: Map<Hueso, number>, m: number) => {
  if (m <= 0) return base;
  const out = new Map<Hueso, number>();
  for (const [k, v] of base) out.set(k, v * (1 - m));
  for (const [k, v] of otro) out.set(k, (out.get(k) ?? 0) + v * m);
  return out;
};

/** Pesos de un vértice según la malla a la que pertenece. Las mallas rígidas (ojos, rasgos) no pasan por aquí. */
export function pesosVertice(malla: string, p: V3): Map<Hueso, number> {
  switch (malla) {
    case 'brazo':
      return pesosCadena(p, CADENAS.brazo_d);
    case 'cuerpo': {
      let w = pesosCadena(p, CADENAS.columna);
      // Brazo izquierdo fundido con el cuerpo: cápsula del hombro a la pata; piernas: elipsoide de cada pata trasera.
      const mBrazo = p[1] < 1.12 ? capsula(p, [-0.5, 1.02, 0.12], [-0.52, 0.47, 0.47], 0.17, 0.08) : 0;
      const mPierna = (sx: number) => mascara(p, [sx * 0.33, 0.2, 0.38], [0.25, 0.22, 0.32], 0.25);
      const md = mPierna(1), mi = mPierna(-1);
      // Donde la pata del brazo descansa sobre la pierna, manda el brazo (así se puede levantar).
      w = mezclar(w, pesosCadena(p, CADENAS.pierna_d), md);
      w = mezclar(w, pesosCadena(p, CADENAS.pierna_i), mi * (1 - mBrazo));
      w = mezclar(w, pesosCadena(p, CADENAS.brazo_i), mBrazo);
      return w;
    }
    case 'cabeza': {
      let w = new Map<Hueso, number>([['cabeza', 1]]);
      for (const [l, sx] of [['oreja_i', -1], ['oreja_d', 1]] as const) {
        w = mezclar(w, new Map([[l, 1]]), mascara(p, [sx * 0.48, 2.22, -0.02], [0.2, 0.17, 0.16], 0.5));
      }
      return w;
    }
    case 'bufanda': {
      // Anillo con el pecho; la punta que cuelga, con su cadena (mezcla al salir del anillo).
      const m = p[2] > 0.3 ? 1 - suave((p[1] - 1.02) / 0.1) : 0;
      return mezclar(new Map([['pecho', 1]]), pesosCadena(p, CADENAS.bufanda), m);
    }
    case 'birrete': {
      const m = p[0] > 0.33 ? 1 - suave((p[1] - 2.36) / 0.05) : 0;
      return mezclar(new Map([['cabeza', 1]]), new Map([['borla', 1]]), m);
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

/**
 * Brazo que saluda a los t segundos de empezar (0 ≤ t < SALUDO_S). Devuelve hombro, codo y muñeca: cada uno sigue su
 * propia curva con retraso respecto al anterior (acción superpuesta), así el brazo dibuja un arco y la pata llega al
 * último, floja. Fuera del saludo todo en 0.
 */
export function brazoSaludo(t: number): { hombro: V3; codo: V3; muneca: V3 } {
  const D = saludoDur();
  const cero: V3 = [0, 0, 0];
  if (!(t > 0) || t >= D.total) return { hombro: cero, codo: cero, muneca: cero };
  // Subida (con anticipación hacia adentro) y bajada; cada articulación con su retraso.
  const subida = (tt: number) => {
    if (tt < D.anticipa) return -0.18 * suave(tt / D.anticipa); // se recoge antes de subir
    const k = (tt - D.anticipa) / D.sube;
    const arriba = -0.18 + 1.18 * back(k);
    const baja = suave((tt - (D.total - D.baja)) / (D.baja * 0.85));
    return arriba * (1 - baja);
  };
  const fase = (tt: number) => TAU * D.hz * Math.max(0, tt - D.anticipa - D.sube * 0.6);
  const meneo = (tt: number) => ventana(tt, D.anticipa + D.sube * 0.5, D.anticipa + D.sube + 0.15, D.total - D.baja - 0.2, D.total - D.baja + 0.15);
  // Mientras sube o baja, el codo se dobla de más (el brazo viaja recogido en arco y nunca pasa estirado como palo).
  const transito = (tt: number) => {
    const k1 = (tt - D.anticipa * 0.6) / (D.sube + D.anticipa * 0.4), k2 = (tt - (D.total - D.baja)) / D.baja;
    return (k1 > 0 && k1 < 1 ? s(Math.PI * k1) : 0) + (k2 > 0 && k2 < 1 ? s(Math.PI * k2) : 0);
  };
  const u = subida(t), uc = subida(t - 0.07), um = subida(t - 0.13);
  const tr = transito(t);
  const hombro: V3 = [-0.38 * Math.max(0, u), 0.12 * Math.max(0, u), 2.3 * u + 0.08 * s(fase(t) + 2.6) * meneo(t)];
  // El codo dobla el antebrazo hacia arriba y lo menea de lado a lado (eje principal del saludo).
  const codo: V3 = [-0.2 * Math.max(0, uc) - 0.35 * tr, 0, 0.42 * Math.max(0, uc) + 0.75 * tr + 0.48 * s(fase(t - 0.04)) * meneo(t)];
  // La muñeca va detrás del codo: cuando el antebrazo regresa, la pata sigue un instante (seguimiento).
  const muneca: V3 = [-0.25 * Math.max(0, um) - 0.2 * transito(t - 0.06), 0, 0.15 * Math.max(0, um) + 0.35 * transito(t - 0.06) + 0.45 * s(fase(t - 0.13) - 0.9) * meneo(t)];
  return { hombro, codo, muneca };
}

export interface EntradaPose {
  /** Segundos desde que cargó (idle). */
  t: number;
  /** Segundos desde que empezó el saludo (< 0 = sin saludo). */
  saludo: number;
  /** Mirada suavizada (cabeceo, giro, ladeo). */
  mira: V3;
}

/**
 * Pose completa de un instante: reposo vivo (respira con volumen constante, se mece despacio, la cabeza se reparte
 * entre cuello y cabeza para girar en arco) más el saludo con todo el cuerpo.
 */
export function poseOso(e: EntradaPose): PoseCompleta {
  const D = saludoDur();
  const { t } = e;
  const ts = e.saludo;
  const enSaludo = ts > 0 && ts < D.total;
  const tt = enSaludo ? ts : -1;

  // Reposo: respiración (4 s) y un vaivén lento de peso (5.6 s) que la cabeza compensa con retraso.
  const resp = s((TAU * t) / 3.6);
  const vaiven = s((TAU * t) / 5.6);
  const vaivenTarde = s((TAU * (t - 0.45)) / 5.6);

  // Saludo con todo el cuerpo.
  const ant = enSaludo ? ventana(tt, 0, D.anticipa * 0.9, D.anticipa, D.anticipa + 0.25) : 0; // agacharse
  const arriba = enSaludo ? ventana(tt, D.anticipa, D.anticipa + D.sube, D.total - D.baja, D.total - 0.05) : 0;
  const fase = enSaludo ? TAU * D.hz * Math.max(0, tt - D.anticipa - D.sube * 0.6) : 0;
  // Rebote al terminar: el cuerpo se aplasta un poco y regresa (asentamiento).
  const rebote = ts >= D.total - D.baja * 0.5 && ts < D.total + 0.7 ? Math.exp(-6 * Math.max(0, ts - D.total + 0.12)) * s(TAU * 1.7 * Math.max(0, ts - D.total + 0.12)) : 0;
  const b = brazoSaludo(ts);

  const estira = 1 + 0.012 * resp - 0.05 * ant + 0.035 * arriba * (0.6 + 0.4 * s(fase * 2)) - 0.03 * rebote;
  const [mx, my, mz] = e.mira;
  const huesos: Pose = {
    // Se inclina hacia el lado del brazo que saluda (z −) y un poco hacia adelante al agacharse.
    raiz: [0.06 * ant, 0, 0.018 * vaiven - 0.06 * arriba + 0.025 * s(fase) * arriba],
    columna: [0.015 * resp + 0.05 * ant, 0, 0.012 * vaivenTarde - 0.03 * arriba],
    pecho: [0.01 * resp, 0.04 * arriba, -0.02 * s(fase - 0.6) * arriba],
    // La mirada se reparte: el cuello lleva 40 % y la cabeza 60 % (gira en arco, no como bisagra).
    cuello: [0.4 * mx + 0.08 * ant, 0.4 * my, 0.4 * mz - 0.01 * vaivenTarde + 0.05 * arriba],
    cabeza: [0.6 * mx + 0.03 * resp - 0.05 * arriba, 0.6 * my + 0.08 * arriba, 0.6 * mz - 0.17 * arriba - 0.05 * s(fase - 1.1) * arriba],
    hombro_d: b.hombro,
    codo_d: b.codo,
    muneca_d: b.muneca,
    // El otro brazo acompaña: se abre apenas con la emoción y respira.
    hombro_i: [-0.05 * arriba, 0, -0.012 * resp - 0.08 * arriba - 0.03 * s(fase + 1) * arriba],
    // Patitas: pataleo alterno chiquito, de gusto, mientras saluda.
    pie_d: [-0.12 * arriba * (0.5 + 0.5 * s(fase * 0.5)), 0, 0],
    pie_i: [-0.12 * arriba * (0.5 + 0.5 * s(fase * 0.5 + Math.PI)), 0, 0],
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
