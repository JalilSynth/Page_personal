/**
 * Piezas comunes de las dos escenas 3D de Academia Polar (osito del hero e iceberg de la ruta): renderer con AgX y la
 * sombra de contacto horneada. Vite las deja en un chunk compartido chiquito. Sin el entorno PMREM del look de estudio:
 * en pelo mate y hielo facetado casi no se nota y así el JS 3D cabe en el presupuesto.
 */
import { AgXToneMapping, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Texture, WebGLRenderer } from 'three/src/Three.js';

export interface OpcionesRenderer {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado (el arranque lo usa para saber si hay WebGL2). */
  context: WebGL2RenderingContext;
  /** Tope de pixel ratio (1.5 en pantallas chicas). */
  dpr: number;
  /** Pantalla chica: sin antialias. */
  small: boolean;
}

export function crearRenderer(o: OpcionesRenderer, alpha: boolean, exposicion: number): WebGLRenderer {
  const r = new WebGLRenderer({ canvas: o.canvas, context: o.context, antialias: !o.small, alpha, premultipliedAlpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, o.dpr));
  r.toneMapping = AgXToneMapping; // altas luces suaves: el blanco del pelo y del hielo no se quema
  r.toneMappingExposure = exposicion;
  return r;
}

/** Sombra de contacto horneada: elipse difusa (más oscura al centro) en un plano horizontal de w × d. */
export function sombraContacto(w: number, d: number, opacidad: number, color = '#1a1446'): Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, color);
  grad.addColorStop(0.4, `${color}99`);
  grad.addColorStop(1, `${color}00`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new Texture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: tex, transparent: true, opacity: opacidad, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
