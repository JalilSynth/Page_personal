/**
 * Escena del jarrón de «Tierra Alta» (sitio de muestra): barro en el torno, hecho con
 * LatheGeometry a partir del perfil de `src/lib/tierra-alta-pot.ts`. Chunk perezoso: solo lo
 * importa src/scripts/tierra-alta-motion.ts después de `load` y de un momento ocioso.
 *
 * Importa de 'three/src/Three.js' (no de 'three') para que Vite haga tree-shaking de su propia
 * copia y no parta ni agrande el chunk 3D de la portada del sitio.
 *
 * Sin bucle de animación: solo dibuja cuando se llama a draw() (cambió el scroll o el arrastre).
 * dispose() libera geometrías, materiales y el contexto WebGL.
 */
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
  BoxGeometry,
  type BufferGeometry,
  type Material,
} from 'three/src/Three.js';
import { OUTER, PROFILE_LENGTH, potProfile, slipAt } from '../lib/tierra-alta-pot';

export interface PotSceneOptions {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado sobre `canvas` (el arranque lo usa para saber si hay WebGL). */
  context?: WebGL2RenderingContext;
  /** Tope de pixel ratio (1.5 en móvil). */
  dpr: number;
  /** 'hero': con torno y fondo transparente. 'visor': pieza sola sobre el color de la ficha. */
  mode: 'hero' | 'visor';
  /** Color de fondo opaco del visor (el mismo de la ilustración de la ficha). */
  background?: string | undefined;
  /** Menos segmentos en equipos modestos. */
  low?: boolean;
}

export interface PotScene {
  /** Dibuja un cuadro: t = cuánto se ha levantado el barro (0–1), angle = giro en radianes. */
  draw(t: number, angle: number): void;
  /** Ajusta el tamaño al del canvas en pantalla y vuelve a dibujar. */
  resize(): void;
  dispose(): void;
}

const CLAY = '#b4552f';
const CLAY_DARK = '#7d3a1f';
const SLIP = '#e9c9a3';
const INSIDE = '#5e2e19';

/** Ruido determinista por vértice (variación sutil del barro, sin texturas). */
const hash = (i: number, j: number) => {
  const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export function createPotScene(o: PotSceneOptions): PotScene {
  const hero = o.mode === 'hero';
  const segs = o.low ? 64 : 96;
  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(o.background ?? 0x000000, hero || !o.background ? 0 : 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  // Encuadre igual al de la ilustración estática (heroSvg: 132 px por unidad, vista a ~11.6°).
  if (hero) { camera.position.set(0, 1.99, 6.07); camera.lookAt(0, 0.74, 0); } else { camera.position.set(0, 1.6, 4.45); camera.lookAt(0, 0.8, 0); }

  scene.add(new HemisphereLight('#fff4e6', '#6f4a2f', 1.6));
  const sun = new DirectionalLight('#ffeedd', 2.6);
  sun.position.set(-2.5, 4, 3.5); // luz desde arriba a la izquierda, como el brillo del SVG
  scene.add(sun);

  const spin = new Group();
  scene.add(spin);

  // Jarrón: la geometría se crea una vez; al cambiar t se copian posiciones y normales nuevas.
  const vecs = Array.from({ length: PROFILE_LENGTH }, () => new Vector2());
  const toVecs = (t: number) => { potProfile(t).forEach((p, i) => vecs[i]!.set(p.x, p.y)); return vecs; };
  const geo = new LatheGeometry(toVecs(0.3), segs);
  const colors = new Float32Array(geo.attributes.position!.count * 3);
  const clay = new Color(CLAY), slip = new Color(SLIP), inside = new Color(INSIDE), dark = new Color(CLAY_DARK), c = new Color();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    for (let j = 0; j < PROFILE_LENGTH; j++) {
      const n = hash(i % segs, j);
      if (j >= 1 && j <= OUTER) {
        const u = (j - 1) / (OUTER - 1);
        c.copy(clay).lerp(slip, slipAt(u, a));
        // Anillos del torneado y grano del barro: ±4 % de brillo.
        c.multiplyScalar(0.97 + 0.03 * Math.sin(u * 70) + (n - 0.5) * 0.05);
        if (u > 0.985) c.lerp(dark, 0.6); // labio más oscuro
      } else {
        c.copy(j === 0 ? dark : inside).multiplyScalar(0.95 + n * 0.1);
      }
      colors.set([c.r, c.g, c.b], (i * PROFILE_LENGTH + j) * 3);
    }
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const potMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: DoubleSide });
  const pot = new Mesh(geo, potMat);
  pot.frustumCulled = false; // la caja de la geometría cambia al subir el barro
  spin.add(pot);

  let shownT = -1;
  const shape = (t: number) => {
    const q = Math.round(t * 200) / 200; // no rehacer el perfil por cambios imperceptibles
    if (q === shownT) return;
    shownT = q;
    const tmp = new LatheGeometry(toVecs(q), segs);
    (geo.attributes.position!.array as Float32Array).set(tmp.attributes.position!.array as Float32Array);
    (geo.attributes.normal!.array as Float32Array).set(tmp.attributes.normal!.array as Float32Array);
    geo.attributes.position!.needsUpdate = true;
    geo.attributes.normal!.needsUpdate = true;
    tmp.dispose();
  };

  if (hero) {
    // Cabeza del torno (gira con el barro) y pedestal fijo.
    const side = new MeshStandardMaterial({ color: '#4e2f1c', roughness: 0.8 });
    const top = new MeshStandardMaterial({ color: '#8a6a50', roughness: 0.85 });
    const head = new Mesh(new CylinderGeometry(1.27, 1.27, 0.136, segs), [side, top, side]);
    head.position.y = -0.069;
    spin.add(head);
    const ring = new Mesh(new CylinderGeometry(0.91, 0.91, 0.004, segs), new MeshStandardMaterial({ color: '#7a5a42', roughness: 0.9 }));
    ring.position.y = 0.002;
    spin.add(ring);
    // Marcas de barbotina en la cabeza: sin ellas no se notaría que gira.
    const markMat = new MeshStandardMaterial({ color: '#6b4c36', roughness: 0.9 });
    const markGeo = new BoxGeometry(0.06, 0.006, 0.24);
    for (let k = 0; k < 3; k++) {
      const m = new Mesh(markGeo, markMat);
      const a = (k / 3) * Math.PI * 2 + 0.4;
      m.position.set(Math.sin(a) * 1.08, 0.004, Math.cos(a) * 1.08);
      m.rotation.y = a;
      spin.add(m);
    }
    const base = new Mesh(new CylinderGeometry(0.42, 0.55, 0.5, 32), new MeshStandardMaterial({ color: '#5e3a24', roughness: 0.85 }));
    base.position.y = -0.386;
    scene.add(base);
  } else {
    // Sombra de contacto plana bajo la pieza.
    const shadow = new Mesh(new CircleGeometry(0.75, 48), new MeshBasicMaterial({ color: '#3a2417', transparent: true, opacity: 0.14, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.001;
    scene.add(shadow);
  }

  let last = { t: 1, angle: 0 };
  const draw = (t: number, angle: number) => {
    last = { t, angle };
    shape(t);
    spin.rotation.y = angle;
    renderer.render(scene, camera);
  };

  const resize = () => {
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.dpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw(last.t, last.angle);
  };

  const dispose = () => {
    const geos = new Set<BufferGeometry>();
    const mats = new Set<Material>();
    scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        geos.add(obj.geometry);
        for (const m of [obj.material].flat()) mats.add(m);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { draw, resize, dispose };
}
