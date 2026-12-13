/**
 * Osito polar 3D del hero de «Academia Polar» (sitio de muestra). Chunk perezoso: lo importa
 * src/scripts/academia-polar-motion.ts con el primer gesto o a los 4 s (nunca durante la carga).
 *
 * - Modelo por código (src/lib/academia-polar-modelo.ts): cada pieza es una SDF que se malla aquí con «surface nets».
 *   No se descarga ningún modelo ni textura. Se malla pieza por pieza cediendo el hilo entre una y otra.
 * - Esqueleto de 19 huesos (src/lib/academia-polar-rig.ts): cabeza, cuerpo, brazos y piernas son SkinnedMesh con pesos
 *   calculados por vértice; ojos, nariz y boca van rígidos en el hueso de la cabeza. Orejas con resortes.
 * - Estilo caricatura: MeshToonMaterial con color de vértice y rampa de dos tonos de borde suave, sombras frías por la
 *   luz de cielo lila, y contorno oscuro con la técnica del casco invertido (la misma malla, inflada por la normal y
 *   dibujada por dentro), que también marca dónde el brazo pasa sobre el cuerpo, como en una ilustración.
 * - El póster es un cuadro de esta misma escena en reposo (tools/academia-polar-oso/capturar.mjs).
 * - Sin bucle propio: quien lo usa llama a animar() en su rAF (solo con el hero a la vista y la pestaña activa).
 */
import {
  BackSide,
  Bone,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  LinearFilter,
  Mesh,
  type MeshBasicMaterial,
  MeshBasicMaterial as Basic,
  MeshToonMaterial,
  NoToneMapping,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  type Material,
} from 'three/src/Three.js';
import { CAMARA, SALUDO_S, acercar, aperturaOjos, mirada, type V3 } from '../lib/academia-polar-oso';
import { ART, COLORES, PIEZAS, alFrente, colorVertice, mallar, rgb, type MallaSdf, type Pieza } from '../lib/academia-polar-modelo';
import { HUESOS, INDICE, pesosVertice, poseOso, resorte, top4, type Hueso, type PoseCompleta } from '../lib/academia-polar-rig';
import { crearRenderer, sombraContacto, type OpcionesRenderer } from './polar-comun';

export type OsoAssets = Record<Pieza, MallaSdf>;

const ceder = () => new Promise<void>((r) => setTimeout(r, 0));

/** Malla las piezas del modelo (~60 ms en escritorio), una por tarea para no trabar el hilo. h = tamaño de celda. */
export async function cargarOso(h = 0.03): Promise<OsoAssets> {
  const out: Partial<OsoAssets> = {};
  for (const [n, p] of Object.entries(PIEZAS) as [Pieza, (typeof PIEZAS)[Pieza]][]) {
    out[n] = mallar(p.sdf, p.min, p.max, n === 'cuerpo' ? h * 0.8 : h); // la barriga pide más detalle
    await ceder();
  }
  return out as OsoAssets;
}

/** Rampa de sombreado de caricatura: sombra (0.6) y luz (1) con un borde suave y estrecho, como pintado a mano. */
function rampaToon(): DataTexture {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const k = Math.min(1, Math.max(0, (i / (n - 1) - 0.47) / 0.1));
    const v = Math.round(255 * (0.6 + 0.4 * k * k * (3 - 2 * k)));
    d.set([v, v, v, 255], i * 4);
  }
  const t = new DataTexture(d, n, 1);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Contorno: la malla inflada por su normal (después de la piel) y dibujada por dentro, de un solo color. */
function contorno(grosor: number): MeshBasicMaterial {
  const [r, g, b] = rgb(COLORES.contorno);
  const m = new Basic({ side: BackSide });
  m.color.setRGB(r, g, b, 'srgb');
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\ntransformed += normalize(objectNormal) * ${grosor.toFixed(4)};`);
  };
  return m;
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
  /** Pose del instante t (s): reposo vivo, saludo, parpadeo y mirada suavizada; dibuja. Devuelve true si sigue saludando. */
  animar(t: number, e: EntradaOso): boolean;
  render(): void;
  resize(w: number, h: number): void;
  warm(): Promise<void>;
  dispose(): void;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function createOsoScene(o: OpcionesRenderer, assets: OsoAssets): OsoScene {
  const renderer = crearRenderer(o, true, 1);
  renderer.toneMapping = NoToneMapping; // colores planos de caricatura
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  scene.add(new HemisphereLight(0xeceeff, 0x9187d8, 1.15));
  const sol = new DirectionalLight(0xfff3e2, 2.2);
  sol.position.set(-3.5, 4.5, 3);
  scene.add(sol);

  const rampa = rampaToon();
  const piel = new MeshToonMaterial({ vertexColors: true, gradientMap: rampa });
  const linea = contorno(0.016);
  const plano = (hex: string, brillo = false) => {
    const m = brillo ? new Basic() : new MeshToonMaterial({ gradientMap: rampa });
    const [r, g, b] = rgb(hex);
    m.color.setRGB(r, g, b, 'srgb');
    return m;
  };
  const mats: Material[] = [piel, linea];

  // Esqueleto: huesos sin giro en reposo. Todo va dentro de `cuerpo`, que se estira y aprieta desde el piso.
  const cuerpo = new Group();
  scene.add(cuerpo);
  const huesos = HUESOS.map((h) => { const b = new Bone(); b.name = h.n; return b; });
  HUESOS.forEach((h, i) => {
    const b = huesos[i]!;
    if (h.padre) { const pp = HUESOS[INDICE[h.padre]]!.p; b.position.set(...sub(h.p, pp)); huesos[INDICE[h.padre]]!.add(b); }
    else { b.position.set(...h.p); cuerpo.add(b); }
  });
  cuerpo.updateMatrixWorld(true);
  const esqueleto = new Skeleton(huesos);
  const hueso = (n: Hueso) => huesos[INDICE[n]]!;
  const cabezaB = hueso('cabeza');
  const pCabeza = HUESOS[INDICE.cabeza]!.p;

  const geos: BufferGeometry[] = [];
  for (const [nombre, m] of Object.entries(assets) as [Pieza, MallaSdf][]) {
    const n = m.pos.length / 3;
    const col = new Float32Array(n * 3), idx = new Uint16Array(n * 4), pes = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const p: V3 = [m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!];
      const c = colorVertice(nombre, p, [m.nor[i * 3]!, m.nor[i * 3 + 1]!, m.nor[i * 3 + 2]!]);
      // Color de vértice en lineal (three lo espera así).
      for (let k = 0; k < 3; k++) col[i * 3 + k] = c[k]! <= 0.04045 ? c[k]! / 12.92 : ((c[k]! + 0.055) / 1.055) ** 2.4;
      const w = top4(pesosVertice(nombre, p));
      idx.set(w.i, i * 4);
      pes.set(w.w, i * 4);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new BufferAttribute(m.nor, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new BufferAttribute(pes, 4));
    g.setIndex(new BufferAttribute(m.index, 1));
    geos.push(g);
    for (const mat of [piel, linea]) {
      const mesh = new SkinnedMesh(g, mat);
      mesh.frustumCulled = false; // la caja de reposo no cubre el brazo arriba
      cuerpo.add(mesh);
      mesh.bind(esqueleto);
    }
  }

  // Rasgos rígidos en la cabeza, pegados a su superficie: ojos con dos brillos, nariz y boca abierta con lengüita.
  const sdfCabeza = PIEZAS.cabeza.sdf;
  const esfera = new SphereGeometry(1, 24, 14);
  geos.push(esfera);
  const pegar = (padre: Object3D, mat: Material, c: V3, r: V3) => {
    const mesh = new Mesh(esfera, mat);
    mesh.position.set(...c);
    mesh.scale.set(...r);
    padre.add(mesh);
    return mesh;
  };
  const negro = plano(COLORES.ojo), blanco = plano(COLORES.brillo, true), nariz = plano(COLORES.nariz), boca = plano(COLORES.boca), lengua = plano(COLORES.lengua);
  mats.push(negro, blanco, nariz, boca, lengua);
  const ojos: Group[] = [];
  for (const s of [-1, 1]) {
    const x = s * 0.25, y = 1.73;
    const z = alFrente(sdfCabeza, x, y) - 0.04;
    const ojo = new Group();
    ojo.position.set(...sub([x, y, z], pCabeza));
    ojo.rotation.y = s * 0.32; // siguen la curva de la cara
    cabezaB.add(ojo);
    pegar(ojo, negro, [0, 0, 0], [0.1, 0.125, 0.055]);
    pegar(ojo, blanco, [-0.03, 0.045, 0.045], [0.036, 0.036, 0.018]);
    pegar(ojo, blanco, [0.03, -0.045, 0.048], [0.016, 0.016, 0.009]);
    ojos.push(ojo);
  }
  const zNariz = alFrente(sdfCabeza, 0, 1.59);
  pegar(cabezaB, nariz, sub([0, 1.59, zNariz - 0.02], pCabeza), [0.075, 0.052, 0.05]);
  // Boca abierta sonriente: media esfera (borde recto arriba, curva abajo) con la lengüita al fondo.
  const media = new SphereGeometry(1, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  geos.push(media);
  const zBoca = alFrente(sdfCabeza, 0, 1.5);
  const bocaG = new Group();
  bocaG.position.set(...sub([0, 1.5, zBoca - 0.012], pCabeza));
  bocaG.rotation.x = -0.5; // sigue el hocico, que baja hacia atrás
  cabezaB.add(bocaG);
  const labio = new Mesh(media, boca);
  labio.scale.set(0.075, 0.075, 0.03);
  const len = new Mesh(media, lengua);
  len.scale.set(0.05, 0.04, 0.022);
  len.position.set(0, -0.022, 0.012);
  bocaG.add(labio, len);
  // Rayita de la nariz a la boca.
  pegar(cabezaB, nariz, sub([0, 1.545, alFrente(sdfCabeza, 0, 1.545) - 0.004], pCabeza), [0.008, 0.032, 0.008]);

  // Cojinetes de la pata que saluda (en la palma, al frente): uno grande junto a la muñeca y tres deditos hacia la punta
  // de la pata (abajo en reposo, arriba al saludar), rígidos en la muñeca.
  const munecaB = hueso('muneca_d'), pMuneca = HUESOS[INDICE.muneca_d]!.p, sdfBrazo = PIEZAS.brazo_d.sdf;
  const cojin = plano(COLORES.cojin);
  mats.push(cojin);
  const cojines = new Group();
  munecaB.add(cojines);
  for (const [dx, dy, rx, ry] of [[0, 0.035, 0.062, 0.05], [-0.068, -0.04, 0.03, 0.032], [0, -0.07, 0.03, 0.032], [0.068, -0.04, 0.03, 0.032]] as const) {
    const x = ART.pata[0] + dx, y = ART.pata[1] + dy;
    pegar(cojines, cojin, sub([x, y, alFrente(sdfBrazo, x, y) - 0.012], pMuneca), [rx, ry, 0.02]);
  }

  const sombra = sombraContacto(1.9, 1.3, 0.4);
  sombra.position.y = 0.005;
  scene.add(sombra);

  const camera = new PerspectiveCamera(CAMARA.fov, 5 / 6, 0.1, 50);
  camera.position.set(...CAMARA.pos);
  camera.lookAt(...CAMARA.target);

  const aplicar = (p: PoseCompleta, parpadeo: number) => {
    for (const b of huesos) b.rotation.set(0, 0, 0);
    for (const [n, r] of Object.entries(p.huesos) as [Hueso, V3][]) hueso(n).rotation.set(...r);
    const lado = 1 / Math.sqrt(p.estira); // estirar y apretar con volumen constante
    cuerpo.scale.set(lado, p.estira, lado);
    for (const ojo of ojos) ojo.scale.y = Math.max(0.08, parpadeo * p.ojos);
    cojines.visible = p.palma > 0.01;
    for (const c of cojines.children) c.scale.z = 0.02 * p.palma; // se asoman desde la palma
  };
  const render = () => renderer.render(scene, camera);

  // Orejas: siguen a la cabeza con retraso y rebotan (movimiento secundario).
  const r = { x: { x: 0, v: 0 }, z: { x: 0, v: 0 } };
  const cadenaCabeza: Hueso[] = ['raiz', 'columna', 'pecho', 'cuello', 'cabeza'];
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
    const zc = cadenaCabeza.reduce((s, n) => s + (p.huesos[n]?.[2] ?? 0), 0);
    const xc = cadenaCabeza.reduce((s, n) => s + (p.huesos[n]?.[0] ?? 0), 0);
    if (dt === 0) { r.z.x = zc; r.x.x = xc; }
    r.z = resorte(r.z, zc, dt, 130, 8);
    r.x = resorte(r.x, xc, dt, 130, 8);
    const oz = Math.max(-0.35, Math.min(0.35, 1.8 * (r.z.x - zc))), ox = Math.max(-0.3, Math.min(0.3, 1.8 * (r.x.x - xc)));
    p.huesos.oreja_i = [ox, 0, oz];
    p.huesos.oreja_d = [ox, 0, oz];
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
    mats.forEach((m) => m.dispose());
    (sombra.material as MeshBasicMaterial).map?.dispose();
    (sombra.material as Material).dispose();
    sombra.geometry.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return { animar, render, resize, warm, dispose };
}
