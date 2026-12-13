/**
 * Visor 3D de las fichas de cerámica de «Tierra Alta» (sitio de muestra): la pieza modelada en Blender
 * (tools/blender/tierra-alta.py) con sus texturas (barro, engobe, vidriado, palma, carrizo, algodón, lana), que se gira,
 * inclina, acerca y aleja. Las telas vienen simuladas sobre su soporte (mesa o vara, malla «prop»).
 * Chunk perezoso: solo lo importa src/scripts/tierra-alta-motion.ts después de `load` y de un momento ocioso.
 *
 * - Modelo: GLB con meshopt (src/lib/glb.ts) + tres WebP: color, normales y rugosidad (canal G).
 * - Look de estudio (src/scene/studio-look.ts): entorno PMREM de softbox (reflejos largos en el vidriado), AgX y
 *   sombra de contacto horneada. Sin sombras en tiempo real.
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
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLRenderer,
  type Material,
} from 'three/src/Three.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { readGlb } from '../lib/glb';
import { LOOK, MODELS, cameraPos, fitDistance, type Orbit } from '../lib/tierra-alta-orbit';
import { studioEnvironment } from './studio-look';

export interface VisorOptions {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  slug: string;
  dpr: number;
  /** Color de fondo (el de la ilustración de la ficha). */
  background: string;
}

export interface Visor {
  draw(o: Orbit): void;
  resize(): void;
  dispose(): void;
}

const FOV = 30;

async function texture(url: string, color: boolean): Promise<Texture> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`tierra-alta: ${url} ${res.status}`);
  // igual que ImageBitmapLoader de three: sin premultiplicar ni convertir color
  const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
  const t = new Texture(bmp);
  t.flipY = false; // UV de glTF: la imagen va tal cual
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Sombra de contacto: elipse difusa en un lienzo (sin sombras en tiempo real). */
function contactShadow(size: number): Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(40,24,14,0.55)');
  grad.addColorStop(0.45, 'rgba(40,24,14,0.32)');
  grad.addColorStop(1, 'rgba(40,24,14,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.renderOrder = -1;
  return mesh;
}

export async function createVisor(o: VisorOptions): Promise<Visor> {
  const base = `${MODELS}${o.slug}`;
  const [buf, map, normalMap, roughnessMap] = await Promise.all([
    fetch(`${base}.glb`).then((r) => { if (!r.ok) throw new Error('tierra-alta: glb'); return r.arrayBuffer(); }),
    texture(`${base}.webp`, true),
    texture(`${base}-n.webp`, false),
    texture(`${base}-r.webp`, false),
  ]);
  const model = await readGlb(buf, MeshoptDecoder);

  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(new Color(o.background), 1);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = 0.55;
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);

  scene.add(new HemisphereLight('#fff3e2', '#6a4a33', 1.1));
  const key = new DirectionalLight('#fff0dc', 2.4);
  key.position.set(-3, 5, 4);
  const fill = new DirectionalLight('#e8eeff', 0.5);
  fill.position.set(5, 2, 2);
  const rim = new DirectionalLight('#ffd9a8', 0.9);
  rim.position.set(2, 3, -5);
  scene.add(key, fill, rim);

  // Cerámica y cestería: el vidriado, el bruñido y el tejido salen de los mapas (rugosidad por píxel y normales).
  // Textiles: la trama se repite y la tela lleva sheen (el brillo suave del algodón y la lana en los pliegues).
  const weave = LOOK[o.slug]?.weave;
  let mat: MeshStandardMaterial;
  if (weave) {
    normalMap.wrapS = normalMap.wrapT = RepeatWrapping;
    normalMap.repeat.set(weave[0], weave[1]);
    mat = new MeshPhysicalMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, normalScale: new Vector2(0.7, -0.7), sheen: 0.6, sheenRoughness: 0.5, sheenColor: new Color('#fff6ea') });
  } else {
    mat = new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, normalScale: new Vector2(1, -1) });
  }
  const wood = new MeshStandardMaterial({ color: '#5b3a24', roughness: 0.55, metalness: 0 });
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
    scene.add(new Mesh(g, m.name.startsWith('prop') ? wood : mat));
  }
  const target: [number, number, number] = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
  const radius = Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2;
  const shadow = contactShadow(Math.max(hi[0]! - lo[0]!, hi[2]! - lo[2]!) * 1.5);
  shadow.position.x = target[0];
  shadow.position.z = target[2];
  shadow.position.y = lo[1]! + 0.002;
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
    const mats = new Set<Material>();
    scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose();
        mats.add(obj.material as Material);
      }
    });
    mats.forEach((m) => m.dispose());
    for (const t of [map, normalMap, roughnessMap]) t.dispose();
    (shadow.material as MeshBasicMaterial).map?.dispose();
    scene.environment?.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { draw, resize, dispose };
}
