/**
 * Cuentas puras de la portada 3D de «Un cafecito riquito riquito»: medidas de la taza, el platón y el cuernito
 * (las mismas que usa tools/blender/cafecito.py para modelarlos), etapas del vertido, la canela del final y la
 * cámara. Sin DOM ni three.js: se prueban con vitest.
 *
 * Coordenadas de three.js: Y arriba, +Z hacia la cámara, 1 unidad ≈ 10 cm. La taza está en el origen, directo
 * sobre un platón ovalado que también lleva el cuernito; el asa apunta a +X.
 */
export type V3 = [number, number, number];

export const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
/** Tramo a→b de p, normalizado y acotado a 0–1. */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const smooth = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const r4 = (n: number) => Math.round(n * 10000) / 10000 + 0; // + 0: sin −0

/* ---- Taza (perfil de torno; el script de Blender usa exactamente estas medidas) ---- */
export const CUP = { base: 0.045, z0: 0.07, z1: 0.64, rFoot: 0.27, rRim: 0.62, wall: 0.032, floor: 0.11 } as const;
/** Radio exterior de la taza a la altura y (forma de tazón: se abre rápido y cierra suave hacia el labio). */
export function outerRadiusAt(y: number): number {
  const u = clamp01((y - CUP.z0) / (CUP.z1 - CUP.z0));
  return CUP.rFoot + (CUP.rRim - CUP.rFoot) * (1 - (1 - u) ** 2.2);
}
/** Radio interior (donde toca el café) a la altura y. */
export const innerRadiusAt = (y: number) => outerRadiusAt(y) - CUP.wall;

/** Nivel del café: espresso solo (0) → taza llena de leche (1). */
export const LIQUID = { low: 0.5, high: 0.6 } as const;
export const liquidY = (level: number) => lerp(LIQUID.low, LIQUID.high, clamp01(level));

/* ---- Vertido ---- */
export interface Pour {
  /** Grosor del chorro de leche (0 = no hay chorro). */
  stream: number;
  /** Cuánto se agita la superficie (remolino y ondas del chorro). */
  flow: number;
  /** Tamaño de la mancha de leche, 0–1 del radio útil. */
  foam: number;
  /** Mancha redonda (0) → corazón (1). */
  heart: number;
  /** Nivel del café, 0–1. */
  level: number;
  /** Dónde cae el chorro sobre la superficie, en coordenadas del disco (x derecha, y hacia el fondo; radio 1). */
  pour: [number, number];
  /** Giro de la taza alrededor de Y (radianes); 0 al final, con el asa a la derecha como en el póster. */
  turn: number;
  /** Canela ya asentada sobre la espuma, 0–1 (crece mientras caen los granos). */
  dust: number;
}

/**
 * Etapas por avance p (0–1): el chorro aparece y llena, la leche se abre en una mancha, al final el chorro
 * adelgaza y cruza hacia el frente (eso «jala» la mancha y la vuelve corazón) y se corta. Con p = 1 queda el
 * corazón terminado y espolvoreado de canela, igual que el póster.
 */
export function pourAt(p: number): Pour {
  const q = clamp01(p);
  const cut = seg(q, 0.6, 0.84);
  return {
    stream: r4(seg(q, 0.04, 0.12) * (1 - 0.65 * seg(q, 0.6, 0.8)) * (1 - seg(q, 0.8, 0.86))),
    flow: r4(seg(q, 0.04, 0.14) * (1 - seg(q, 0.82, 0.96))),
    foam: r4(easeOut(seg(q, 0.14, 0.62))),
    heart: r4(smooth(seg(q, 0.6, 0.9))),
    level: r4(seg(q, 0.04, 0.8)),
    pour: [0, r4(lerp(0.12, -0.55, smooth(cut)))],
    turn: r4(-0.55 * (1 - smooth(q))),
    dust: r4(smooth(seg(q, CINNAMON.from + CINNAMON.fall * 0.6, CINNAMON.to))),
  };
}

/* ---- Canela (último ~20 % del scroll) ---- */
/**
 * Granos de canela molida que caen sobre el corazón: cada grano empieza a caer en `start` (entre from y
 * to − fall) y tarda `fall` de avance en llegar a la espuma. Todo depende solo del avance: al subir, regresan.
 */
export const CINNAMON = { from: 0.8, to: 0.98, fall: 0.07, count: 360, height: 0.7, spout: 0.15, land: 0.78 } as const;
/** Cuándo empieza a caer el grano con aleatorio u (0–1). */
export const grainStart = (u: number) => CINNAMON.from + (CINNAMON.to - CINNAMON.fall - CINNAMON.from) * clamp01(u);
/** Qué tanto ha caído un grano (0 arriba, sin verse; 1 ya en la espuma) en el avance p. El shader hace lo mismo. */
export const grainFall = (p: number, start: number) => seg(p, start, start + CINNAMON.fall);
/**
 * Dónde va un grano a media caída f (0–1). (lx, lz): dónde cae, en el disco del café de radio 1 (|·| ≤ land);
 * h: altura relativa (0.75–1.25). Sale de una columna angosta sobre el centro de la taza (radio spout · R, como de
 * un salero) y se abre en línea recta hasta su lugar en la espuma; baja con aceleración (f²). surfY y R: altura y
 * radio del café en ese momento. El shader de los granos hace exactamente esto.
 */
export function grainPos(f: number, lx: number, lz: number, h: number, surfY: number, R: number): V3 {
  const k = clamp01(f), open = R * (CINNAMON.spout + (1 - CINNAMON.spout) * k);
  return [lx * open, surfY + CINNAMON.height * h * (1 - k * k), -lz * open];
}

/* ---- Platón ovalado (debajo de la taza y del cuernito) ---- */
/**
 * Perfil de torno (radio, altura) de un platón redondo que luego se estira SX en x: pie anular, panza que sube, ala
 * con grosor y orilla redondeada levantada, y un fondo poco hondo (`floor`) donde se apoyan la taza y el cuernito.
 * `well`: radio del fondo plano; `rim`: radio exterior. Centro en (cx, cz).
 */
export const PLATE = { cx: -0.62, cz: 0.3, sx: 1.42, well: 1.1, rim: 1.45, floor: 0.045, lip: 0.2 } as const;
/** ¿El punto (x, z) cae en el fondo plano del platón, con margen m (en unidades del radio)? */
export function onPlateFloor(x: number, z: number, m = 0): boolean {
  const dx = (x - PLATE.cx) / PLATE.sx, dz = z - PLATE.cz;
  return Math.hypot(dx, dz) <= PLATE.well - m;
}

/* ---- Cuernito ---- */
/**
 * Media luna de siete lóbulos (el del centro más gordo), base plana, puntas delgadas que se curvan hacia adentro.
 * Las capas de la masa enrollada cruzan en diagonal (en «V» hacia el centro): `skew`.
 */
export const CROISSANT = { R: 0.36, rMax: 0.2, rTip: 0.018, lobes: 7, spread: 1.95, belly: 1.0, flat: 0.32, skew: 0.55 } as const;
const bump = (s: number) => Math.sin(Math.PI * s) ** 0.6;

/** Radio de la sección del cuernito en t (0–1 de punta a punta) y ángulo θ (0 = hacia afuera, π/2 = arriba). */
export function croissantRadius(t: number, theta: number): number {
  const k = clamp01(t);
  const base = Math.max(CROISSANT.rTip, CROISSANT.rMax * Math.sin(Math.PI * k) ** 1.15); // cuernos largos y delgados
  const s = (((k * CROISSANT.lobes + CROISSANT.skew * Math.sin(theta) * (2 * k - 1)) % 1) + 1) % 1;
  return base * (0.74 + 0.26 * bump(s));
}

/**
 * Punto de la superficie del cuernito (sin girar ni mover): media luna acostada con la panza hacia +Z, base plana
 * apoyada en y = 0. Blender usa la misma fórmula.
 */
export function croissantPoint(t: number, theta: number): V3 {
  const k = clamp01(t);
  const phi = (k - 0.5) * 2 * CROISSANT.spread;
  const nx = Math.sin(phi), nz = Math.cos(phi);
  const r = croissantRadius(k, theta);
  const s = Math.sin(theta);
  const up = s >= 0 ? r * CROISSANT.belly * s : r * CROISSANT.flat * s;
  const cy = r * CROISSANT.flat;
  const out = r * Math.cos(theta);
  return [r4(nx * (CROISSANT.R + out)), r4(cy + up), r4(nz * (CROISSANT.R + out))];
}

/** Dónde descansa el cuernito: en el platón, a la izquierda de la taza, con los cuernos hacia la cámara (así se lee la media luna). Sin brincos. */
export const CROISSANT_POSE = { x: -1.5, z: 0.5, yaw: 2.75, scale: 1.5 } as const;
/** Punto del cuernito ya escalado, girado y puesto en su lugar (sobre el fondo del platón). */
export function croissantWorld(t: number, theta: number): V3 {
  const [x0, y0, z0] = croissantPoint(t, theta);
  const { x, z, yaw, scale } = CROISSANT_POSE;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const lx = x0 * scale, lz = z0 * scale;
  return [r4(lx * c + lz * s + x), r4(y0 * scale + PLATE.floor), r4(-lx * s + lz * c + z)];
}

/** Caja del cuernito ya puesto en el platón ([mín, máx], un poco holgada). La prueba revisa que lo contiene. */
export const CROISSANT_BOX: [V3, V3] = [[-2.08, 0.04, -0.32], [-0.77, 0.45, 0.9]];

/* ---- Cámara ---- */
export interface Cam { pos: V3; target: V3 }
/** Campo de visión vertical (grados) y aspecto por defecto del canvas (CSS: aspect-ratio 640 / 520). */
export const FOV = 30;
export const ASPECT = 640 / 520;
/** Margen: lo que debe caber, en coordenadas normalizadas (1 = orilla del cuadro). */
export const FRAME_MARGIN = 0.9;
const CAM0 = { target: [-0.62, 0.3, 0.3] as V3, dist: 6.9, elev: 0.55, azim: -0.1 };
const CAM1 = { target: [-0.55, 0.3, 0.2] as V3, dist: 5.8, elev: 0.85, azim: 0.06 };

/** Lo que siempre debe verse: orilla del platón (arriba y en el pie), taza con el asa a cualquier lado, cuernito y vapor. */
export const FRAME_POINTS: V3[] = (() => {
  const pts: V3[] = [];
  const R = 1.47; // radio exterior del ala (perfil de Blender: 1.462)
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    pts.push([PLATE.cx + R * PLATE.sx * c, PLATE.lip, PLATE.cz + R * sn], [PLATE.cx + R * PLATE.sx * c, 0, PLATE.cz + R * sn]);
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    pts.push([CUP.rRim * c, CUP.z1, CUP.rRim * sn], [0.86 * c, 0.42, 0.86 * sn]);
  }
  // cuernito: esquinas de su caja en el mundo (no su fórmula: así la escena no carga esas cuentas; la prueba la revisa)
  for (let c = 0; c < 8; c++) pts.push([0, 1, 2].map((i) => CROISSANT_BOX[(c >> i) & 1]![i]!) as V3);
  // vapor: puntas de los velos de la taza (~1.5) y del cuernito (~1)
  pts.push([-0.2, 1.55, 0], [0.26, 1.6, 0.07], [CROISSANT_POSE.x, 1.0, CROISSANT_POSE.z]);
  return pts;
})();

const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit3 = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const TAN = Math.tan((FOV * Math.PI) / 360);
/** Ejes de la cámara (adelante, derecha, arriba), como lookAt con Y arriba. */
function axes(cam: Cam): [V3, V3, V3] {
  const f = unit3(sub3(cam.target, cam.pos)), r = unit3([-f[2], 0, f[0]]); // f × (0, 1, 0)
  return [f, r, [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]];
}
/** Proyección a coordenadas normalizadas (−1…1 en cada eje), igual que la PerspectiveCamera de la escena. */
export function projectNdc(p: V3, cam: Cam, aspect = ASPECT): [number, number] {
  const [f, r, u] = axes(cam), d = sub3(p, cam.pos), z = dot3(d, f) * TAN;
  return [dot3(d, r) / (z * aspect), dot3(d, u) / z];
}
const place = (target: V3, d: number, e: number, a: number): Cam =>
  ({ target, pos: [target[0] + d * Math.cos(e) * Math.sin(a), target[1] + d * Math.sin(e), target[2] + d * Math.cos(e) * Math.cos(a)] });
/** Recuadro proyectado de FRAME_POINTS: [x mín, x máx, y mín, y máx]. */
function extent(cam: Cam, aspect: number): number[] {
  const b = [Infinity, -Infinity, Infinity, -Infinity];
  for (const q of FRAME_POINTS) {
    const [x, y] = projectNdc(q, cam, aspect);
    b[0] = Math.min(b[0]!, x); b[1] = Math.max(b[1]!, x); b[2] = Math.min(b[2]!, y); b[3] = Math.max(b[3]!, y);
  }
  return b;
}

/**
 * Cámara a 3/4 desde arriba: al avanzar sube y gira hasta quedar más sobre el corazón. En cada avance y para
 * cualquier aspecto se centra en el conjunto y se pone a la distancia justa para que platón, taza, cuernito y vapor
 * quepan con margen (FRAME_MARGIN): un canvas angosto (celular) se aleja más. CAMx.dist solo es el punto de partida.
 */
export function cameraAt(p: number, aspect = ASPECT): Cam {
  const k = smooth(p);
  let target = CAM0.target.map((v, i) => lerp(v, CAM1.target[i]!, k)) as V3;
  const e = lerp(CAM0.elev, CAM1.elev, k), a = lerp(CAM0.azim, CAM1.azim, k);
  let d = lerp(CAM0.dist, CAM1.dist, k);
  for (let it = 0; it < 3; it++) {
    // centrar: mover el objetivo hacia el centro del recuadro proyectado
    const cam = place(target, d, e, a), b = extent(cam, aspect), [, r, u] = axes(cam);
    const sx = ((b[0]! + b[1]!) / 2) * TAN * aspect * d, sy = ((b[2]! + b[3]!) / 2) * TAN * d;
    target = target.map((v, i) => v + r[i]! * sx + u[i]! * sy) as V3;
    // la distancia más corta a la que todo cabe (búsqueda binaria): ni cortado ni perdido en un cuadro ancho
    let lo = 3, hi = 24;
    for (let i = 0; i < 16; i++) {
      const m = (lo + hi) / 2, q = extent(place(target, m, e, a), aspect);
      if (Math.max(-q[0]!, q[1]!, -q[2]!, q[3]!) <= FRAME_MARGIN) hi = m; else lo = m;
    }
    d = hi;
  }
  const c = place(target, d, e, a);
  return { target: c.target.map(r4) as V3, pos: c.pos.map(r4) as V3 };
}
