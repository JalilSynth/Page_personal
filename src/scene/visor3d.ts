/**
 * Visor 3D común de los sitios de muestra (Grupo Basalto, Cafecito, Clínica Alba): el modelo de Blender
 * (tools/blender/muestras3d.py) con su atlas horneado, que se gira, inclina, acerca y aleja.
 * Chunk perezoso: solo lo importa src/scripts/visor3d.ts después de `load` y de un momento ocioso.
 *
 * - Modelo: GLB con meshopt (src/lib/glb.ts) + tres WebP: color (-c), normales (-n) y rugosidad/metal (-r: G y B,
 *   como el metallicRoughness de glTF).
 * - Look de estudio (src/scene/studio-look.ts): entorno PMREM, AgX y sombra de contacto. Sin sombras en tiempo real.
 * - Sin bucle de animación: solo dibuja cuando cambia la vista o el tamaño.
 *
 * Importa de 'three/src/Three.js' (no de 'three') para no partir ni agrandar el chunk 3D compartido.
 */
import {
  AgXToneMapping,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three/src/Three.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { readGlb } from '../lib/glb';
import { cameraPos, fitDistance, type Orbit } from '../lib/tierra-alta-orbit';
import { studioEnvironment } from './studio-look';

export interface VisorOptions {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  /** Ruta del modelo sin extensión, p. ej. /models/grupo-basalto/v1/torre-sauce */
  src: string;
  dpr: number;
  background: string;
  /** 'arch': sol alto y cálido (maquetas de obra); 'product': softbox de estudio. */
  look?: 'arch' | 'product';
}

export interface Visor {
  draw(o: Orbit): void;
  resize(): void;
  dispose(): void;
}

const FOV = 30;

async function texture(url: string, color: boolean): Promise<Texture> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`visor3d: ${url} ${res.status}`);
  const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
  const t = new Texture(bmp);
  t.flipY = false; // UV de glTF: la imagen va tal cual
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function contactShadow(size: number): Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(30,26,22,0.45)');
  grad.addColorStop(0.5, 'rgba(30,26,22,0.22)');
  grad.addColorStop(1, 'rgba(30,26,22,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

export async function createVisor(o: VisorOptions): Promise<Visor> {
  const [buf, map, normalMap, rm] = await Promise.all([
    fetch(`${o.src}.glb`).then((r) => { if (!r.ok) throw new Error('visor3d: glb'); return r.arrayBuffer(); }),
    texture(`${o.src}-c.webp`, true),
    texture(`${o.src}-n.webp`, false),
    texture(`${o.src}-r.webp`, false),
  ]);
  const model = await readGlb(buf, MeshoptDecoder);
  const arch = o.look === 'arch';

  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(new Color(o.background), 1);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = arch ? 1.1 : 1.25;
  const scene = new Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = arch ? 0.7 : 0.55;
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);

  scene.add(new HemisphereLight(arch ? '#eef3ff' : '#fff3e2', arch ? '#6b6355' : '#6a4a33', arch ? 1.3 : 1.1));
  const key = new DirectionalLight(arch ? '#fff1dc' : '#fff0dc', arch ? 2.8 : 2.4);
  key.position.set(-3, 5, 4);
  const fill = new DirectionalLight('#e8eeff', 0.5);
  fill.position.set(5, 2, 2);
  const rim = new DirectionalLight('#ffd9a8', 0.8);
  rim.position.set(2, 3, -5);
  scene.add(key, fill, rim);

  const mat = new MeshStandardMaterial({ map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, normalScale: new Vector2(1, -1) });
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of model.meshes) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal.array, 3, m.normal.normalized));
    g.setAttribute('uv', new BufferAttribute(m.uv.array, 2, m.uv.normalized));
    g.setIndex(new BufferAttribute(m.index, 1));
    g.computeBoundingBox();
    const b = g.boundingBox!;
    lo = [Math.min(lo[0]!, b.min.x), Math.min(lo[1]!, b.min.y), Math.min(lo[2]!, b.min.z)];
    hi = [Math.max(hi[0]!, b.max.x), Math.max(hi[1]!, b.max.y), Math.max(hi[2]!, b.max.z)];
    scene.add(new Mesh(g, mat));
  }
  // Escala libre (obras en metros, tazas en centímetros): la cámara y la sombra se ajustan a la caja del modelo.
  const target: [number, number, number] = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
  const radius = Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2;
  camera.near = radius / 200;
  camera.far = radius * 40;
  const shadow = contactShadow(Math.max(hi[0]! - lo[0]!, hi[2]! - lo[2]!) * 1.5);
  shadow.position.set(target[0], lo[1]! + radius * 0.001, target[2]);
  scene.add(shadow);

  let dist = fitDistance(radius, FOV, 1);
  let last: Orbit | null = null;
  const draw = (orbit: Orbit) => {
    last = orbit;
    const [x, y, z] = cameraPos(orbit, dist, target);
    camera.position.set(x, y, z);
    camera.lookAt(target[0], target[1], target[2]);
    renderer.render(scene, camera);
  };

  const resize = () => {
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.dpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dist = fitDistance(radius, FOV, w / h);
    if (last) draw(last);
  };

  const dispose = () => {
    scene.traverse((obj) => { if (obj instanceof Mesh) obj.geometry.dispose(); });
    mat.dispose();
    (shadow.material as MeshBasicMaterial).map?.dispose();
    (shadow.material as MeshBasicMaterial).dispose();
    for (const t of [map, normalMap, rm]) t.dispose();
    scene.environment?.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { draw, resize, dispose };
}
