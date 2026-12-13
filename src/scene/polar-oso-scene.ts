/**
 * Osito polar 3D del hero de «Academia Polar» (sitio de muestra). Chunk perezoso: lo importa
 * src/scripts/academia-polar-motion.ts con el primer gesto o a los 4 s (nunca durante la carga).
 *
 * - Modelo: GLB propio (tools/blender/academia-polar-oso.py + pack-mesh.mjs --meshopt no), leído con
 *   src/lib/glb-mini.ts: 8 mallas cuantizadas con color de vértice.
 * - Esqueleto de 22 huesos armado aquí (src/lib/academia-polar-rig.ts): cuerpo, brazos, piernas, cabeza, orejas,
 *   bufanda y birrete son SkinnedMesh con pesos calculados por vértice al cargar (brazos que se doblan en curva, no
 *   palitos rígidos). Ojos y rasgos van rígidos en el hueso de la cabeza. Orejas, bufanda y borla: resortes.
 * - Estilo caricatura pintada (2026-12-13): MeshToonMaterial con color de vértice, rampa de dos tonos con borde suave,
 *   sombras frías por la luz de cielo lila y un borde de luz en la silueta. Sin texturas ni mapas de normales.
 * - El póster es un cuadro de esta misma escena en reposo (tools/academia-polar-oso-poster.mjs).
 * - Sin bucle propio: quien lo usa llama a animar() en su rAF (solo con el hero a la vista y la pestaña activa).
 */
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  DataTexture,
  LinearFilter,
  type MeshBasicMaterial,
  MeshToonMaterial,
  NoToneMapping,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  type Material,
} from 'three/src/Three.js';
import { leerGlbMini } from '../lib/glb-mini';
import {
  CAMARA, MATERIAL, OJO_D, OJO_I, OSO_URL, SALUDO_S,
  acercar, aperturaOjos, mirada, type V3,
} from '../lib/academia-polar-oso';
import { HUESOS, INDICE, pesosVertice, poseOso, resorte, top4, type Hueso, type PoseCompleta } from '../lib/academia-polar-rig';
import { crearRenderer, sombraContacto, type OpcionesRenderer } from './polar-comun';

export interface OsoAssets { glb: ArrayBuffer }

/** Baja el modelo (~240 KB, caché inmutable). El estilo caricatura no usa texturas de pelo. */
export async function cargarOso(): Promise<OsoAssets> {
  const glb = await fetch(OSO_URL).then((r) => { if (!r.ok) throw new Error('oso'); return r.arrayBuffer(); });
  return { glb };
}

/**
 * Rampa de sombreado de caricatura: sombra (0.5) y luz (1) con un borde suave y estrecho, como pintado a mano. La usa
 * MeshToonMaterial con N·L: menos cálculo que el material físico y sin texturas.
 */
function rampaToon(): DataTexture {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const k = Math.min(1, Math.max(0, (u - 0.5) / 0.16));
    const v = Math.round(255 * (0.5 + 0.5 * k * k * (3 - 2 * k)));
    d.set([v, v, v, 255], i * 4);
  }
  const t = new DataTexture(d, n, 1);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Material de caricatura con color de vértice y un borde de luz (rim) que separa la silueta del fondo violeta. */
function toon(rampa: DataTexture, rim: number): MeshToonMaterial {
  const m = new MeshToonMaterial({ vertexColors: true, gradientMap: rampa });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight += vec3(1.0, 0.97, 1.0) * ${rim.toFixed(2)} * smoothstep(0.68, 0.8, 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0));\n#include <opaque_fragment>`,
    );
  };
  return m;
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

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Divisor de un entero normalizado de glTF (KHR_mesh_quantization). */
const divisor = (a: ArrayBufferView) => (a instanceof Int16Array ? 32767 : a instanceof Uint16Array ? 65535 : a instanceof Int8Array ? 127 : a instanceof Uint8Array ? 255 : 1);

export function createOsoScene(o: OpcionesRenderer, assets: OsoAssets): OsoScene {
  const renderer = crearRenderer(o, true, 1);
  renderer.toneMapping = NoToneMapping; // colores planos de caricatura: sin compresión de altas luces
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  // Estilo caricatura pintada: luz de cielo lila (las sombras quedan frías, no grises) y una sola luz principal
  // cálida arriba a la izquierda. El sombreado lo hace la rampa de abajo, en dos tonos con borde suave.
  scene.add(new HemisphereLight(0xdfe4ff, 0x8a7fd6, 0.85));
  const sol = new DirectionalLight(0xfff1dc, 2.3);
  sol.position.set(-4.5, 4, 1.6);
  scene.add(sol);

  const rampa = rampaToon();
  const mats: Record<'pelo' | 'brillo' | 'tela', Material> = {
    pelo: toon(rampa, 0.26),
    brillo: toon(rampa, 0.12),
    tela: toon(rampa, 0.18),
  };

  // Esqueleto (src/lib/academia-polar-rig.ts): 22 huesos sin giro en reposo. Todo va dentro de `cuerpo`, que se
  // estira y aprieta desde el piso con volumen constante.
  const cuerpo = new Group();
  scene.add(cuerpo);
  const huesos = HUESOS.map((h) => { const b = new Bone(); b.name = h.n; return b; });
  HUESOS.forEach((h, i) => {
    const b = huesos[i]!;
    if (h.padre) { const pp = HUESOS[INDICE[h.padre]]!.p; b.position.set(h.p[0] - pp[0], h.p[1] - pp[1], h.p[2] - pp[2]); huesos[INDICE[h.padre]]!.add(b); }
    else { b.position.set(...h.p); cuerpo.add(b); }
  });
  cuerpo.updateMatrixWorld(true);
  const esqueleto = new Skeleton(huesos);
  const hueso = (n: Hueso) => huesos[INDICE[n]]!;
  const cabezaB = hueso('cabeza');
  const pCabeza = HUESOS[INDICE.cabeza]!.p;
  // Ojos (el parpadeo los aplasta) y rasgos van rígidos en el hueso de la cabeza.
  const ojos = { ojo_i: new Group(), ojo_d: new Group() };
  ojos.ojo_i.position.set(...sub(OJO_I, pCabeza));
  ojos.ojo_d.position.set(...sub(OJO_D, pCabeza));
  cabezaB.add(ojos.ojo_i, ojos.ojo_d);

  const geos: BufferGeometry[] = [];
  for (const m of leerGlbMini(assets.glb)) {
    const g = new BufferGeometry();
    const attr = (a: { array: ArrayLike<number> & ArrayBufferView; itemSize: number; normalized: boolean }) => new BufferAttribute(a.array as Float32Array, a.itemSize, a.normalized);
    if (m.uv) g.setAttribute('uv', attr(m.uv));
    if (m.color) g.setAttribute('color', attr(m.color));
    g.setIndex(new BufferAttribute(m.index, 1));
    geos.push(g);
    const mat = mats[MATERIAL[m.name] ?? 'pelo'];
    const rigida = m.name === 'ojo_i' || m.name === 'ojo_d' || m.name === 'rasgos';
    if (rigida) {
      g.setAttribute('position', attr(m.position));
      g.setAttribute('normal', attr(m.normal));
      const destino = m.name === 'rasgos' ? { g: cabezaB as Object3D, piv: pCabeza } : { g: ojos[m.name as 'ojo_i'], piv: m.name === 'ojo_i' ? OJO_I : OJO_D };
      const mesh = new Mesh(g, mat);
      mesh.position.set(...sub(m.translation, destino.piv));
      mesh.scale.set(...m.scale);
      destino.g.add(mesh);
      continue;
    }
    // Malla con piel: posiciones y normales sin cuantizar (en el mundo) y pesos calculados por vértice.
    const n = m.position.array.length / 3;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    const idx = new Uint16Array(n * 4), pes = new Float32Array(n * 4);
    const kp = m.position.normalized ? divisor(m.position.array) : 1, kn = m.normal.normalized ? divisor(m.normal.array) : 1;
    for (let i = 0; i < n; i++) {
      const p: V3 = [0, 0, 0];
      let l = 0;
      for (let c = 0; c < 3; c++) {
        p[c] = pos[i * 3 + c] = (m.position.array[i * 3 + c]! / kp) * m.scale[c]! + m.translation[c]!;
        nor[i * 3 + c] = m.normal.array[i * 3 + c]! / kn / m.scale[c]!;
        l += nor[i * 3 + c]! ** 2;
      }
      l = Math.sqrt(l) || 1;
      for (let c = 0; c < 3; c++) nor[i * 3 + c]! /= l;
      const w = top4(pesosVertice(m.name, p));
      idx.set(w.i, i * 4);
      pes.set(w.w, i * 4);
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('skinIndex', new BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new BufferAttribute(pes, 4));
    const mesh = new SkinnedMesh(g, mat);
    mesh.frustumCulled = false; // la caja de reposo no cubre el brazo arriba
    cuerpo.add(mesh);
    mesh.bind(esqueleto);
  }
  const sombra = sombraContacto(2.5, 1.7, 0.38);
  sombra.position.y = 0.005;
  scene.add(sombra);

  const camera = new PerspectiveCamera(CAMARA.fov, 5 / 6, 0.1, 50);
  camera.position.set(...CAMARA.pos);
  camera.lookAt(...CAMARA.target);

  const aplicar = (p: PoseCompleta, parpadeo: number) => {
    for (const b of huesos) b.rotation.set(0, 0, 0);
    for (const [n, r] of Object.entries(p.huesos) as [Hueso, V3][]) hueso(n).rotation.set(...r);
    // Estirar y apretar con volumen constante, desde el piso.
    const lado = 1 / Math.sqrt(p.estira);
    cuerpo.scale.set(lado, p.estira, lado);
    ojos.ojo_i.scale.y = ojos.ojo_d.scale.y = parpadeo * p.ojos;
  };
  const pose = (p: PoseOso) => {
    aplicar({ huesos: { hombro_d: [0, 0, p.brazo], cabeza: [p.cabeza.x, p.cabeza.y, p.cabeza.z] }, estira: p.respira, ojos: 1 }, p.ojos);
  };
  const render = () => renderer.render(scene, camera);

  // Movimiento secundario con resortes: orejas (siguen a la cabeza con retraso y rebotan), bufanda y borla (péndulos
  // que cuelgan hacia el piso y se balancean cuando el cuerpo se mueve).
  const r = { orejaX: { x: 0, v: 0 }, orejaZ: { x: 0, v: 0 }, buf1: { x: 0, v: 0 }, buf2: { x: 0, v: 0 }, bufX: { x: 0, v: 0 }, borla: { x: 0, v: 0 }, borlaX: { x: 0, v: 0 } };
  const suma = (p: PoseCompleta, ns: Hueso[], eje: 0 | 2) => ns.reduce((s, n) => s + (p.huesos[n]?.[eje] ?? 0), 0);
  const mira = { x: 0, y: 0, z: 0 };
  let tPrev = -1;
  const animar = (t: number, e: EntradaOso) => {
    const dt = tPrev < 0 ? 0 : Math.min(0.1, t - tPrev);
    tPrev = t;
    const meta = mirada(e.px, e.py, e.baja);
    mira.x = acercar(mira.x, meta.x, dt, 4);
    mira.y = acercar(mira.y, meta.y, dt, 4);
    mira.z = acercar(mira.z, meta.z, dt, 4);
    const p = poseOso({ t, saludo: e.saludo, mira: [mira.x, mira.y, mira.z] });
    const cab = ['raiz', 'columna', 'pecho', 'cuello', 'cabeza'] as Hueso[];
    const zCab = suma(p, cab, 2), xCab = suma(p, cab, 0);
    const zPecho = suma(p, cab.slice(0, 3), 2), xPecho = suma(p, cab.slice(0, 3), 0);
    r.orejaZ = resorte(r.orejaZ, zCab, dt, 140, 9);
    r.orejaX = resorte(r.orejaX, xCab, dt, 140, 9);
    const oz = Math.max(-0.35, Math.min(0.35, 1.6 * (r.orejaZ.x - zCab))), ox = Math.max(-0.3, Math.min(0.3, 1.6 * (r.orejaX.x - xCab)));
    p.huesos.oreja_i = [ox, 0, oz];
    p.huesos.oreja_d = [ox, 0, oz];
    // Péndulos: tienden a colgar derecho (ángulo 0 en el mundo) con un poco del giro del padre.
    r.buf1 = resorte(r.buf1, 0.25 * zPecho, dt, 60, 5);
    r.buf2 = resorte(r.buf2, r.buf1.x, dt, 80, 6);
    r.bufX = resorte(r.bufX, 0.3 * xPecho, dt, 60, 5);
    p.huesos.bufanda_1 = [r.bufX.x - xPecho, 0, r.buf1.x - zPecho];
    p.huesos.bufanda_2 = [0.5 * (r.bufX.x - xPecho), 0, r.buf2.x - r.buf1.x];
    r.borla = resorte(r.borla, 0, dt, 45, 3.5);
    r.borlaX = resorte(r.borlaX, 0, dt, 45, 3.5);
    if (dt === 0) { r.borla.x = zCab; r.borlaX.x = xCab; }
    p.huesos.borla = [Math.max(-0.8, Math.min(0.8, r.borlaX.x - xCab)), 0, Math.max(-0.8, Math.min(0.8, r.borla.x - zCab))];
    aplicar(p, aperturaOjos(t));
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
    rampa.dispose();
    Object.values(mats).forEach((m) => m.dispose());
    (sombra.material as MeshBasicMaterial).map?.dispose();
    (sombra.material as Material).dispose();
    sombra.geometry.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return { pose, animar, render, resize, warm, dispose };
}
