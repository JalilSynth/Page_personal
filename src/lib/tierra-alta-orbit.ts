/**
 * Cuentas del visor 3D de las fichas de cerámica de «Tierra Alta» (sitio de muestra): órbita de la cámara alrededor
 * de la pieza (girar, inclinar, acercar y alejar). Sin DOM ni three.js, con pruebas en tierra-alta-orbit.test.ts.
 *
 * theta = vuelta alrededor de la pieza (0 = de frente), phi = ángulo desde la vertical (0 = desde arriba,
 * π/2 = a ras de la mesa), zoom = multiplicador de la distancia que encuadra la pieza (1 = entera, < 1 = más cerca).
 */
import type { Product } from './tierra-alta';

export interface Orbit { theta: number; phi: number; zoom: number }

export const ORBIT = {
  phiMin: 0.12,
  phiMax: 1.5,
  zoomMin: 0.4,
  zoomMax: 1.8,
  /** Vista inicial: tres cuartos, un poco desde arriba (como una foto de producto). */
  home: { theta: -0.5, phi: 1.12, zoom: 1 } as Orbit,
  /** Paso del teclado y de los botones. */
  keyAngle: (15 * Math.PI) / 180,
  keyZoom: 1.2,
};

/** Todas las piezas del catálogo tienen modelo de Blender (tools/blender/tierra-alta.py). */
export const has3d = (p: Pick<Product, 'slug'>) => p.slug in LOOK;
export const MODELS = '/models/tierra-alta/v1/';

/**
 * Material de cada pieza. Cerámica y cestería: color, rugosidad y normales una sola vez sobre la pieza.
 * Textiles: la trama es un mapa de normales chico que se repite `weave` veces (lo imprime el script de Blender) y
 * llevan brillo de tela (sheen). Los soportes (mesa, vara) son la malla «prop», de madera lisa.
 */
export interface Look { weave?: [number, number] }
export const LOOK: Record<string, Look> = {
  'jarron-ceniza': {}, 'cuenco-maiz': {}, 'plato-sol-bajo': {}, 'jarra-olivo': {}, 'taza-barro-par': {},
  'canasta-palma': {}, 'charola-carrizo': {},
  'mantel-surco': { weave: [62.5, 96.49] },
  'camino-trama': { weave: [14.58, 70.18] },
  'rebozo-alba': { weave: [38.89, 128.65] },
  'tapete-rombos': { weave: [20, 31.58] },
  'funda-aurora': { weave: [22.5, 47.37] },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (a: number) => {
  const t = (a + Math.PI) % (2 * Math.PI);
  return (t < 0 ? t + 2 * Math.PI : t) - Math.PI;
};

export function clampOrbit(o: Orbit): Orbit {
  return { theta: wrap(o.theta), phi: clamp(o.phi, ORBIT.phiMin, ORBIT.phiMax), zoom: clamp(o.zoom, ORBIT.zoomMin, ORBIT.zoomMax) };
}

/** Arrastre en px → giro. Cruzar el visor a lo ancho da una vuelta; a lo alto, media inclinación. */
export function rotateBy(o: Orbit, dx: number, dy: number, w: number, h: number): Orbit {
  const s = Math.max(1, Math.min(w, h || w));
  return clampOrbit({ ...o, theta: o.theta - (dx / s) * Math.PI * 1.6, phi: o.phi - (dy / s) * Math.PI * 0.8 });
}

/** factor > 1 aleja, < 1 acerca. */
export function zoomBy(o: Orbit, factor: number): Orbit {
  return clampOrbit({ ...o, zoom: o.zoom * (Number.isFinite(factor) && factor > 0 ? factor : 1) });
}

/** Rueda del mouse o del touchpad → factor de zoom (deltaMode 1 = líneas, 2 = páginas). */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const px = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  return Math.exp(clamp(px, -200, 200) * 0.0015);
}

/** ¿Este zoom ya no puede ir más en esa dirección? Entonces la rueda vuelve a desplazar la página. */
export function atZoomLimit(o: Orbit, factor: number): boolean {
  return (factor > 1 && o.zoom >= ORBIT.zoomMax - 1e-6) || (factor < 1 && o.zoom <= ORBIT.zoomMin + 1e-6);
}

/** Pellizco: distancia entre dedos antes/después → factor de zoom. */
export const pinchFactor = (before: number, after: number) => (before > 0 && after > 0 ? before / after : 1);

/**
 * Teclado: flechas giran e inclinan (Shift = paso triple), + y − acercan y alejan, Inicio restablece.
 * Devuelve null si la tecla no es del visor (para no robarle el Tab ni nada más a la página).
 */
export function keyOrbit(o: Orbit, key: string, shift = false): Orbit | null {
  const a = ORBIT.keyAngle * (shift ? 3 : 1);
  switch (key) {
    case 'ArrowLeft': return clampOrbit({ ...o, theta: o.theta + a });
    case 'ArrowRight': return clampOrbit({ ...o, theta: o.theta - a });
    case 'ArrowUp': return clampOrbit({ ...o, phi: o.phi - a });
    case 'ArrowDown': return clampOrbit({ ...o, phi: o.phi + a });
    case '+': case '=': case 'Add': return zoomBy(o, 1 / ORBIT.keyZoom);
    case '-': case '_': case 'Subtract': return zoomBy(o, ORBIT.keyZoom);
    case 'Home': case '0': return { ...ORBIT.home };
    default: return null;
  }
}

/** Distancia para que una esfera de radio r quepa en el cuadro (fov vertical en grados), con 12 % de aire. */
export function fitDistance(r: number, fovDeg: number, aspect: number): number {
  const v = (fovDeg * Math.PI) / 360;
  const h = Math.atan(Math.tan(v) * Math.max(0.2, aspect));
  return (r / Math.sin(Math.min(v, h))) * 1.12;
}

/** Posición de la cámara (y arriba) alrededor de target. */
export function cameraPos(o: Orbit, dist: number, target: [number, number, number]): [number, number, number] {
  const d = dist * o.zoom;
  return [target[0] + d * Math.sin(o.phi) * Math.sin(o.theta), target[1] + d * Math.cos(o.phi), target[2] + d * Math.sin(o.phi) * Math.cos(o.theta)];
}

/** Texto para lectores de pantalla: desde dónde se ve y cuánto zoom. */
export function describe(o: Orbit): string {
  const deg = Math.round((wrap(o.theta) * 180) / Math.PI);
  const side = Math.abs(deg) <= 25 ? 'de frente' : Math.abs(deg) >= 155 ? 'por detrás' : deg < 0 ? 'por la izquierda' : 'por la derecha';
  const tilt = o.phi < 0.55 ? 'desde arriba' : o.phi > 1.3 ? 'a ras de la mesa' : 'un poco desde arriba';
  return `Vista ${side}, ${tilt}, zoom ${Math.round(100 / o.zoom)} %`;
}
