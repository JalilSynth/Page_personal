/**
 * Osito polar 3D del hero de «Academia Polar» (sitio de muestra). Chunk perezoso: lo importa
 * src/scripts/academia-polar-motion.ts con el primer gesto o a los 4 s (nunca durante la carga).
 *
 * - Modelo: GLB propio (tools/blender/academia-polar-oso.py + pack-mesh.mjs --meshopt no), leído con
 *   src/lib/glb-mini.ts: 8 mallas cuantizadas con color de vértice. Las piezas que se mueven van aparte (sin huesos):
 *   la cabeza con sus rasgos y el birrete, el brazo que saluda y cada ojo (el parpadeo los aplasta).
 * - Pelo: textura repetible de mechones (albedo + mapa de normales, WebP) sobre el color de vértice, rugosidad alta y
 *   un emisivo cálido muy bajo que imita la luz que se cuela en el pelo blanco (subsuperficie falsa). Ojos y nariz
 *   brillantes; bufanda y birrete con el mismo relieve más fino, como tejido.
 * - Luz con volumen: hemisferio suave + principal arriba-izquierda + contraluz lila + relleno, AgX y sombra de
 *   contacto, con la misma dirección que el render de Cycles del póster.
 * - Sin bucle propio: quien lo usa llama a animar() en su rAF (solo con el hero a la vista y la pestaña activa).
 */
import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Texture,
  type Material,
} from 'three/src/Three.js';
import { leerGlbMini } from '../lib/glb-mini';
import {
  CAMARA, GRUPO, MATERIAL, OJO_D, OJO_I, OSO_URL, PELO_N_URL, PELO_URL, PIV_BRAZO, PIV_CABEZA, REPETIR_PELO, REPETIR_TELA, SALUDO_S,
  acercar, aperturaOjos, mirada, respiracion, saludo, type V3,
} from '../lib/academia-polar-oso';
import { crearRenderer, sombraContacto, type OpcionesRenderer } from './polar-comun';

export interface OsoAssets { glb: ArrayBuffer; pelo: HTMLImageElement; peloN: HTMLImageElement }

const imagen = async (url: string) => {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
};

/** Baja el modelo y las dos texturas en paralelo (~310 KB, caché inmutable). */
export async function cargarOso(): Promise<OsoAssets> {
  const [glb, pelo, peloN] = await Promise.all([fetch(OSO_URL).then((r) => { if (!r.ok) throw new Error('oso'); return r.arrayBuffer(); }), imagen(PELO_URL), imagen(PELO_N_URL)]);
  return { glb, pelo, peloN };
}

export interface PoseOso {
  /** Giro del brazo sobre el eje del frente (rad; positivo = sube). */
  brazo: number;
  /** Cabeceo (abajo +), giro y ladeo de la cabeza (rad). */
  cabeza: { x: number; y: number; z: number };
  /** Apertura de los ojos (1 abiertos). */
  ojos: number;
  /** Escala vertical por la respiración. */
  respira: number;
}

/** Lo que mueve al oso en cada cuadro (lo mide academia-polar-motion.ts). */
export interface EntradaOso {
  /** Puntero respecto al centro del oso, de −1 a 1 (derecha y arriba positivos). */
  px: number;
  py: number;
  /** Cuánto se ha bajado por el hero (0–1): al bajar mira hacia la ruta. */
  baja: number;
  /** Segundos desde que empezó el saludo (negativo = sin saludo). */
  saludo: number;
}

export interface OsoScene {
  pose(p: PoseOso): void;
  /** Pose del instante t (s): respiración, parpadeo, saludo y mirada suavizada; dibuja. Devuelve true si sigue saludando. */
  animar(t: number, e: EntradaOso): boolean;
  render(): void;
  resize(w: number, h: number): void;
  warm(): Promise<void>;
  dispose(): void;
}

export function createOsoScene(o: OpcionesRenderer, assets: OsoAssets): OsoScene {
  const renderer = crearRenderer(o, true, 2.1);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  scene.add(new HemisphereLight(0xf2f4ff, 0xb3b9dd, 1.25));
  const luz = (color: number, k: number, p: V3) => { const l = new DirectionalLight(color, k); l.position.set(...p); scene.add(l); };
  luz(0xfff2e0, 2.5, [-3, 5, 4]); // principal
  luz(0xcabdff, 2.1, [3.2, 3, -4]); // contraluz lila: separa la silueta del fondo violeta
  luz(0xe6ecff, 0.5, [3.5, 1.2, 3.5]); // relleno

  const textura = (img: HTMLImageElement, srgb: boolean, rep: number) => {
    const t = new Texture(img);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rep, rep);
    t.flipY = false; // UV de glTF (origen arriba)
    if (srgb) t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const pelo = textura(assets.pelo, true, REPETIR_PELO);
  const peloN = textura(assets.peloN, false, REPETIR_PELO);
  const telaN = textura(assets.peloN, false, REPETIR_TELA);
  const texs = [pelo, peloN, telaN];
  const mats: Record<'pelo' | 'brillo' | 'tela', Material> = {
    pelo: new MeshStandardMaterial({ vertexColors: true, map: pelo, normalMap: peloN, roughness: 0.86, emissive: 0xffeedd, emissiveIntensity: 0.1 }),
    brillo: new MeshStandardMaterial({ vertexColors: true, roughness: 0.14 }),
    tela: new MeshStandardMaterial({ vertexColors: true, normalMap: telaN, roughness: 0.82 }),
  };
  (mats.tela as MeshStandardMaterial).normalScale.set(0.6, 0.6);

  // Jerarquía: respira (pivote en el piso) → cabeza (cuello) → ojos; respira → brazo (hombro).
  const respira = new Group();
  const cabeza = new Group();
  const brazo = new Group();
  const ojos = { ojo_i: new Group(), ojo_d: new Group() };
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  cabeza.position.set(...PIV_CABEZA);
  brazo.position.set(...PIV_BRAZO);
  ojos.ojo_i.position.set(...sub(OJO_I, PIV_CABEZA));
  ojos.ojo_d.position.set(...sub(OJO_D, PIV_CABEZA));
  cabeza.add(ojos.ojo_i, ojos.ojo_d);
  respira.add(cabeza, brazo);
  scene.add(respira);
  const grupos = { cuerpo: { g: respira, piv: [0, 0, 0] as V3 }, cabeza: { g: cabeza, piv: PIV_CABEZA }, brazo: { g: brazo, piv: PIV_BRAZO }, ojo_i: { g: ojos.ojo_i, piv: OJO_I }, ojo_d: { g: ojos.ojo_d, piv: OJO_D } };

  const geos: BufferGeometry[] = [];
  for (const m of leerGlbMini(assets.glb)) {
    const g = new BufferGeometry();
    const attr = (a: { array: ArrayLike<number> & ArrayBufferView; itemSize: number; normalized: boolean }) => new BufferAttribute(a.array as Float32Array, a.itemSize, a.normalized);
    g.setAttribute('position', attr(m.position));
    g.setAttribute('normal', attr(m.normal));
    if (m.uv) g.setAttribute('uv', attr(m.uv));
    if (m.color) g.setAttribute('color', attr(m.color));
    g.setIndex(new BufferAttribute(m.index, 1));
    geos.push(g);
    const destino = grupos[GRUPO[m.name] ?? 'cuerpo'];
    const mesh = new Mesh(g, mats[MATERIAL[m.name] ?? 'pelo']);
    // Posición del nodo (deshace la cuantización) menos el pivote del grupo, en coordenadas del mundo.
    mesh.position.set(...sub(m.translation, destino.piv));
    mesh.scale.set(...m.scale);
    destino.g.add(mesh);
  }
  const sombra = sombraContacto(2.5, 1.7, 0.38);
  sombra.position.y = 0.005;
  scene.add(sombra);

  const camera = new PerspectiveCamera(CAMARA.fov, 5 / 6, 0.1, 50);
  camera.position.set(...CAMARA.pos);
  camera.lookAt(...CAMARA.target);

  const pose = (p: PoseOso) => {
    respira.scale.y = p.respira;
    brazo.rotation.z = p.brazo;
    cabeza.rotation.set(p.cabeza.x, p.cabeza.y, p.cabeza.z);
    ojos.ojo_i.scale.y = ojos.ojo_d.scale.y = p.ojos;
  };
  const render = () => renderer.render(scene, camera);
  // Mirada suavizada (independiente de los cuadros por segundo).
  const mira = { x: 0, y: 0, z: 0 };
  let tPrev = -1;
  const animar = (t: number, e: EntradaOso) => {
    const dt = tPrev < 0 ? 0 : Math.min(0.1, t - tPrev);
    tPrev = t;
    const meta = mirada(e.px, e.py, e.baja);
    mira.x = acercar(mira.x, meta.x, dt, 4);
    mira.y = acercar(mira.y, meta.y, dt, 4);
    mira.z = acercar(mira.z, meta.z, dt, 4);
    const s = saludo(e.saludo);
    pose({ brazo: s.brazo, cabeza: { x: mira.x, y: mira.y, z: mira.z + s.ladeo }, ojos: aperturaOjos(t), respira: respiracion(t) });
    render();
    return e.saludo >= 0 && e.saludo < SALUDO_S;
  };
  const resize = (w: number, h: number) => {
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const warm = () => renderer.compileAsync(scene, camera).then(() => {}, () => {});
  const dispose = () => {
    geos.forEach((g) => g.dispose());
    texs.forEach((t) => t.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    (sombra.material as MeshStandardMaterial).map?.dispose();
    (sombra.material as Material).dispose();
    sombra.geometry.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return { pose, animar, render, resize, warm, dispose };
}
