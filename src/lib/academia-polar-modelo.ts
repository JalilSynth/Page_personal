/**
 * Modelo del osito polar de «Academia Polar», hecho por código (puro: sin DOM ni three.js; lo vigila vitest).
 *
 * Estilo de caricatura «chibi»: cabeza grande y redonda (más ancha en los cachetes), orejitas, hocico, barriga clara,
 * brazos y piernas cortos y suaves. Cada pieza es una función de distancia con signo (SDF: elipsoides y conos
 * redondeados unidos con unión suave) que se convierte en malla con «surface nets» al cargar la página: no se descarga
 * ningún modelo. Las piezas van separadas (cabeza, cuerpo, brazos, piernas) para que cada una tenga su contorno, como en
 * la ilustración, y para que los brazos no se fundan con el cuerpo al animarlos.
 *
 * Coordenadas de three.js: y arriba, frente +z, pies en y = 0. Alto ≈ 2.3 (orejas incluidas).
 */
export type V3 = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;

/* ---------- Primitivas ---------- */

/** Elipsoide (aproximación de Íñigo Quílez, suficiente para mallar). */
export const elipsoide = (c: V3, r: V3): Sdf => {
  const [cx, cy, cz] = c, ix = 1 / r[0], iy = 1 / r[1], iz = 1 / r[2], rmin = Math.min(...r);
  return (x, y, z) => {
    const px = (x - cx) * ix, py = (y - cy) * iy, pz = (z - cz) * iz;
    const k0 = Math.sqrt(px * px + py * py + pz * pz);
    const qx = px * ix, qy = py * iy, qz = pz * iz;
    const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
    return k1 === 0 ? -rmin : (k0 * (k0 - 1)) / k1;
  };
};

/** Cono redondeado: cápsula de a (radio ra) a b (radio rb). */
export const cono = (a: V3, b: V3, ra: number, rb: number): Sdf => {
  const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const [ax, ay, az] = a, [bx, by, bz] = ab;
  return (x, y, z) => {
    const t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / L2));
    const dx = x - ax - bx * t, dy = y - ay - by * t, dz = z - az - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
  };
};

/** Unión suave (polinómica): k = ancho de la «soldadura». */
export const union = (k: number, ...fs: Sdf[]): Sdf => (x, y, z) => {
  let d = fs[0]!(x, y, z);
  for (let i = 1; i < fs.length; i++) {
    const e = fs[i]!(x, y, z);
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - (h * h * k) / 4;
  }
  return d;
};

/* ---------- Piezas ---------- */

/** Articulaciones de reposo que comparten modelo y esqueleto (lado derecho del oso = +x; el izquierdo es espejo). */
export const ART = {
  hombro: [0.31, 1.1, 0] as V3,
  codo: [0.49, 0.86, 0.04] as V3,
  muneca: [0.63, 0.67, 0.07] as V3,
  pata: [0.67, 0.58, 0.09] as V3,
  cadera: [0.2, 0.56, 0] as V3,
  rodilla: [0.21, 0.36, 0.02] as V3,
  tobillo: [0.22, 0.17, 0.04] as V3,
  pie: [0.22, 0.11, 0.1] as V3,
};
const espejo = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];

export const CABEZA_C: V3 = [0, 1.72, 0];
export const OREJA: V3 = [0.47, 2.13, -0.05];
export const HOCICO: V3 = [0, 1.52, 0.42];

export const PIEZAS: Record<'cabeza' | 'cuerpo' | 'brazo_d' | 'brazo_i' | 'pierna_d' | 'pierna_i', { sdf: Sdf; min: V3; max: V3 }> = {
  cabeza: {
    sdf: union(
      0.07,
      union(0.22, elipsoide(CABEZA_C, [0.64, 0.52, 0.52]), elipsoide([0, 1.56, 0.04], [0.69, 0.35, 0.47])),
      elipsoide(OREJA, [0.18, 0.18, 0.12]),
      elipsoide(espejo(OREJA, -1), [0.18, 0.18, 0.12]),
      elipsoide(HOCICO, [0.2, 0.15, 0.13]),
    ),
    min: [-0.78, 1.1, -0.6], max: [0.78, 2.36, 0.62],
  },
  cuerpo: {
    sdf: union(0.18, elipsoide([0, 0.92, 0], [0.4, 0.42, 0.36]), elipsoide([0, 0.68, 0.02], [0.46, 0.33, 0.4]), elipsoide([0, 0.56, -0.38], [0.09, 0.09, 0.08])),
    min: [-0.52, 0.28, -0.56], max: [0.52, 1.38, 0.46],
  },
  ...Object.fromEntries((['d', 'i'] as const).flatMap((l) => {
    const s = l === 'd' ? 1 : -1;
    return [
      [`brazo_${l}`, {
        sdf: union(0.09, cono(espejo(ART.hombro, s), espejo(ART.muneca, s), 0.15, 0.13), elipsoide(espejo(ART.pata, s), [0.155, 0.16, 0.15])),
        min: [s > 0 ? 0.1 : -0.86, 0.38, -0.2], max: [s > 0 ? 0.86 : -0.1, 1.3, 0.3],
      }],
      [`pierna_${l}`, {
        sdf: union(0.08, cono(espejo(ART.cadera, s), espejo(ART.tobillo, s), 0.19, 0.165), elipsoide(espejo(ART.pie, s), [0.18, 0.11, 0.23])),
        min: [s > 0 ? -0.02 : -0.44, -0.08, -0.24], max: [s > 0 ? 0.44 : 0.02, 0.78, 0.36],
      }],
    ];
  })) as Record<'brazo_d' | 'brazo_i' | 'pierna_d' | 'pierna_i', { sdf: Sdf; min: V3; max: V3 }>,
};
export type Pieza = keyof typeof PIEZAS;

/* ---------- Mallado (surface nets) ---------- */

export interface MallaSdf { pos: Float32Array; nor: Float32Array; index: Uint32Array }

/**
 * Convierte una SDF en malla con «surface nets»: un vértice por celda que cruza la superficie (promedio de los cruces en
 * sus aristas, luego proyectado sobre la superficie con un paso de Newton) y un cuadrilátero por cada arista de la
 * rejilla que cambia de signo. Normales = gradiente de la SDF. h = tamaño de celda.
 */
export function mallar(sdf: Sdf, min: V3, max: V3, h: number): MallaSdf {
  const n = [0, 1, 2].map((c) => Math.ceil((max[c]! - min[c]!) / h) + 1) as V3;
  const [nx, ny, nz] = n;
  const campo = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    campo[id(i, j, k)] = sdf(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  }
  const celda = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const ESQ = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const ARISTAS = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const g = (x: number, y: number, z: number): V3 => {
    const e = h * 0.5;
    return [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)];
  };
  const OFF = ESQ.map(([a, b, c]) => a! + nx * (b! + ny * c!));
  const v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const base = id(i, j, k);
    let dentro = 0;
    for (let q = 0; q < 8; q++) { const x = campo[base + OFF[q]!]!; v[q] = x; if (x < 0) dentro++; }
    if (dentro === 0 || dentro === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of ARISTAS) {
      const va = v[a!]!, vb = v[b!]!;
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      const ea = ESQ[a!]!, eb = ESQ[b!]!;
      sx += ea[0]! + (eb[0]! - ea[0]!) * t; sy += ea[1]! + (eb[1]! - ea[1]!) * t; sz += ea[2]! + (eb[2]! - ea[2]!) * t;
      m++;
    }
    let x = min[0] + (i + sx / m) * h, y = min[1] + (j + sy / m) * h, z = min[2] + (k + sz / m) * h;
    // Un paso de Newton hacia la superficie: más suave que el promedio solo.
    const gr = g(x, y, z), l2 = gr[0] ** 2 + gr[1] ** 2 + gr[2] ** 2;
    if (l2 > 1e-12) {
      const d = sdf(x, y, z), f = (d * h) / l2; // gradiente sin dividir entre h
      x -= gr[0] * f; y -= gr[1] * f; z -= gr[2] * f;
    }
    celda[id(i, j, k)] = pos.length / 3;
    pos.push(x, y, z);
  }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, voltear: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (voltear) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = campo[id(i, j, k)]! < 0;
    // Arista en x: celdas (i, j-1..j, k-1..k).
    if (v0 !== campo[id(i + 1, j, k)]! < 0) quad(celda[id(i, j - 1, k - 1)]!, celda[id(i, j, k - 1)]!, celda[id(i, j, k)]!, celda[id(i, j - 1, k)]!, !v0);
    if (v0 !== campo[id(i, j + 1, k)]! < 0) quad(celda[id(i - 1, j, k - 1)]!, celda[id(i - 1, j, k)]!, celda[id(i, j, k)]!, celda[id(i, j, k - 1)]!, !v0);
    if (v0 !== campo[id(i, j, k + 1)]! < 0) quad(celda[id(i - 1, j - 1, k)]!, celda[id(i, j - 1, k)]!, celda[id(i, j, k)]!, celda[id(i - 1, j, k)]!, !v0);
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length);
  for (let v = 0; v < P.length; v += 3) {
    const gr = g(P[v]!, P[v + 1]!, P[v + 2]!), l = Math.hypot(...gr) || 1;
    N[v] = gr[0] / l; N[v + 1] = gr[1] / l; N[v + 2] = gr[2] / l;
  }
  // Orientación: cada triángulo mira hacia afuera (su normal coincide con el gradiente).
  const I = Uint32Array.from(index);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]! * 3, b = I[t + 1]! * 3, c = I[t + 2]! * 3;
    const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!;
    const vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * (N[a]! + N[b]! + N[c]!) + fy * (N[a + 1]! + N[b + 1]! + N[c + 1]!) + fz * (N[a + 2]! + N[b + 2]! + N[c + 2]!) < 0) {
      I[t + 1] = c / 3; I[t + 2] = b / 3;
    }
  }
  return { pos: P, nor: N, index: I };
}

/** Punto de la superficie de una SDF mirando desde el frente (+z) en (x, y): para pegar ojos, nariz y boca. */
export function alFrente(sdf: Sdf, x: number, y: number, z0 = 1.2): number {
  let z = z0;
  for (let i = 0; i < 80; i++) {
    const d = sdf(x, y, z);
    if (d < 1e-4) break;
    z -= Math.max(d, 1e-3);
  }
  return z;
}

/* ---------- Color por vértice ---------- */

export const COLORES = {
  pelo: '#f5f2ee', crema: '#fde6c8', oreja: '#f6c8b6', mejilla: '#f59fa5', cojin: '#3b3350', sombraCuello: '#dcd5e8',
  ojo: '#1e1a29', nariz: '#2b2436', boca: '#6a2738', lengua: '#ef8694', contorno: '#34294d', brillo: '#ffffff',
} as const;

export const rgb = (hex: string): V3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V3;
const mezcla = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const suave = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** 1 dentro del elipsoide (c, r), 0 fuera, con borde suave relativo. */
const dentro = (p: V3, c: V3, r: V3, borde = 0.25) => 1 - suave((Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1) / borde + 0.5);

/** Color (sRGB 0–1) del vértice p de una pieza, con su normal n. */
export function colorVertice(pieza: Pieza, p: V3, n: V3): V3 {
  const C = Object.fromEntries(Object.entries(COLORES).map(([k, v]) => [k, rgb(v)])) as Record<keyof typeof COLORES, V3>;
  let c = C.pelo;
  if (pieza === 'cabeza') {
    c = mezcla(c, C.crema, dentro(p, HOCICO, [0.21, 0.165, 0.2], 0.1)); // hocico
    for (const s of [1, -1]) {
      // Interior de la oreja: la cara del frente.
      if (n[2] > 0.15) c = mezcla(c, C.oreja, dentro(p, [s * 0.47, 2.12, 0.05], [0.1, 0.1, 0.12], 0.3));
      c = mezcla(c, C.mejilla, 0.85 * dentro(p, [s * 0.43, 1.55, 0.42], [0.085, 0.07, 0.3], 0.25)); // mejillas
    }
  } else if (pieza === 'cuerpo') {
    if (n[2] > 0) c = mezcla(c, C.crema, dentro(p, [0, 0.74, 0.4], [0.26, 0.28, 0.25], 0.05)); // barriga
    c = mezcla(c, C.sombraCuello, 0.9 * suave((p[1] - 1.08) / 0.12)); // sombra que proyecta la cabeza
  } else if (pieza === 'brazo_d') {
    c = mezcla(c, C.sombraCuello, 0.6 * suave((p[1] - 1.0) / 0.12));
  } else if (pieza === 'brazo_i') {
    c = mezcla(c, C.sombraCuello, 0.6 * suave((p[1] - 1.0) / 0.12));
  }
  return c;
}
