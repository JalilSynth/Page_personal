/**
 * Obra 3D de «Grupo Basalto» (sitio de muestra): un edificio de seis niveles que se arma con el scroll.
 * Losa de cimentación, columnas y losas de concreto nivel por nivel (entran desde abajo con ease-out),
 * luego paneles de piedra y vidrio oscuro con detalles en amarillo seguridad, y una grúa torre de celosía
 * (cajas delgadas) cuya pluma gira y cuyo gancho baja al nivel en obra. La cámara rodea el predio despacio.
 *
 * Todo por código (calendario, retícula y celosías en src/lib/grupo-basalto-obra.ts), sin modelos externos.
 * Chunk perezoso: solo lo importa src/scripts/grupo-basalto-motion.ts. Importa de 'three/src/Three.js'
 * (no de 'three') para que Vite haga tree-shaking de su propia copia y no toque el chunk 3D del inicio.
 *
 * Sin bucle propio: dibuja cuando se llama a draw(). Look de estudio: AgX, hemisferio + luz clave, sombra
 * de contacto horneada; el entorno PMREM entra después (studio()). dispose() libera todo y el contexto.
 */
import {
  AgXToneMapping,
  BoxGeometry,
  DirectionalLight,
  Fog,
  GridHelper,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three/src/Three.js';
import { OBRA, cameraAt, columnGrid, facadeBays, halfX, halfZ, hookTarget, jibAim, latticeMembers, levelBase, obraAt, riseIn, type V3 } from '../lib/grupo-basalto-obra';
import { contactShadow, studioEnvironment } from './studio-look';

export interface ObraSceneOptions {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado sobre `canvas` (el arranque lo usa para saber si hay WebGL2). */
  context?: WebGL2RenderingContext;
  /** Pantalla chica (max-width: 48rem): DPR ≤ 1.5 y celosías más sencillas. */
  small: boolean;
}

export interface ObraScene {
  /** Dibuja el estado de la obra para el avance p (0..1). */
  draw(p: number): void;
  /** Ajusta el tamaño al del canvas en pantalla y vuelve a dibujar. */
  resize(): void;
  /** Compila los shaders sin bloquear (KHR_parallel_shader_compile) antes del primer cuadro. */
  ready: Promise<void>;
  /** Entorno de estudio prefiltrado (reflejos del vidrio); se llama tarde, en la primera interacción. Luego hay que redibujar. */
  studio(): Promise<void>;
  dispose(): void;
}

/** Paleta de la muestra (src/styles/grupo-basalto.css). */
const C = { ink: '#161615', dark: '#1b1b1a', stone: '#e4e2dd', conc: '#b9b7b1', conc2: '#8e8c86', line: '#55534f', yel: '#ffc800', red: '#9c1c10' };

type Bar = [V3, V3, number];
interface Block { p: V3; s: V3; ry?: number }

export function createObraScene(o: ObraSceneOptions): ObraScene {
  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, antialias: !o.small, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(C.ink, 1);

  const scene = new Scene();
  scene.fog = new Fog(C.ink, 70, 165); // el piso se pierde en el fondo carbón, sin horizonte duro
  const hemi = new HemisphereLight(C.stone, '#3a3936', 1.5);
  scene.add(hemi);
  const key = new DirectionalLight('#fff4e2', 2.4);
  key.position.set(-22, 38, 28);
  scene.add(key);
  const camera = new PerspectiveCamera(34, 2, 1, 400);

  const mat = {
    conc: new MeshStandardMaterial({ color: C.conc, roughness: 0.9 }),
    found: new MeshStandardMaterial({ color: C.conc2, roughness: 0.95 }),
    stone: new MeshStandardMaterial({ color: C.stone, roughness: 0.78 }),
    glass: new MeshStandardMaterial({ color: '#1f2224', roughness: 0.14, metalness: 0.55 }),
    yel: new MeshStandardMaterial({ color: C.yel, roughness: 0.5, metalness: 0.05 }),
    ink: new MeshStandardMaterial({ color: C.dark, roughness: 0.6 }),
    red: new MeshStandardMaterial({ color: C.red, roughness: 0.6 }),
    cable: new MeshStandardMaterial({ color: C.line, roughness: 0.5, metalness: 0.6 }),
    ground: new MeshStandardMaterial({ color: '#262624', roughness: 1 }),
  };

  // Una sola caja unitaria para todo: cada pieza es una instancia escalada.
  const unit = new BoxGeometry(1, 1, 1);
  const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scl = new Vector3(), dir = new Vector3();
  const UP = new Vector3(0, 1, 0);
  const instanced = (n: number, m: Material, set: (i: number) => void) => {
    const im = new InstancedMesh(unit, m, n);
    for (let i = 0; i < n; i++) { set(i); im.setMatrixAt(i, m4); }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    return im;
  };
  /** Barras de celosía: caja delgada de `a` a `b`, de grosor t. */
  const bars = (list: Bar[], m: Material) => instanced(list.length, m, (i) => {
    const [a, b, t] = list[i]!;
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    q.setFromUnitVectors(UP, dir.normalize());
    m4.compose(pos.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, scl.set(t, len, t));
  });
  const blocks = (list: Block[], m: Material) => instanced(list.length, m, (i) => {
    const b = list[i]!;
    q.setFromAxisAngle(UP, b.ry ?? 0);
    m4.compose(pos.set(...b.p), q, scl.set(...b.s));
  });
  const box = (m: Material, p: V3, s: V3) => { const me = new Mesh(unit, m); me.position.set(...p); me.scale.set(...s); return me; };

  // Piso, retícula de plano (como el fondo del alzado) y sombras de contacto.
  const ground = new Mesh(new PlaneGeometry(400, 400), mat.ground);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const grid = new GridHelper(160, 40, C.line, '#33322f');
  grid.position.y = 0.01;
  scene.add(grid);
  const shadow = contactShadow(2 * halfX + 14, 2 * halfZ + 12, 0.7);
  shadow.position.y = 0.02;
  scene.add(shadow);
  const craneShadow = contactShadow(9, 9, 0.55);
  craneShadow.position.set(OBRA.crane.x, 0.02, OBRA.crane.z);
  scene.add(craneShadow);

  // Terreno: estacas de trazo con banderas rojas y losa de cimentación.
  const corners: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [sx! * (halfX + 2.5), sz! * (halfZ + 2.5)]);
  const stakes = new Group();
  stakes.add(blocks(corners.map(([x, z]) => ({ p: [x, 0.7, z], s: [0.12, 1.4, 0.12] })), mat.stone));
  stakes.add(blocks(corners.map(([x, z]) => ({ p: [x + 0.25, 1.25, z], s: [0.5, 0.3, 0.04] })), mat.red));
  scene.add(stakes);
  const found = new Group();
  found.add(box(mat.found, [0, OBRA.found / 2, 0], [2 * halfX + 3, OBRA.found, 2 * halfZ + 3]));
  // Bordes amarillos de la losa (líneas de seguridad en el perímetro).
  found.add(blocks([
    { p: [0, OBRA.found + 0.01, halfZ + 1.4], s: [2 * halfX + 2.8, 0.03, 0.12] },
    { p: [0, OBRA.found + 0.01, -halfZ - 1.4], s: [2 * halfX + 2.8, 0.03, 0.12] },
    { p: [halfX + 1.4, OBRA.found + 0.01, 0], s: [0.12, 0.03, 2 * halfZ + 2.8] },
    { p: [-halfX - 1.4, OBRA.found + 0.01, 0], s: [0.12, 0.03, 2 * halfZ + 2.8] },
  ], mat.yel));
  scene.add(found);

  // Niveles: estructura (columnas + losa) y piel (piedra, vidrio, detalles amarillos). Origen = cota del nivel.
  const H = OBRA.levelH, T = OBRA.slabT;
  const cols = columnGrid();
  const structs: Group[] = [], skins: Group[] = [];
  for (let k = 0; k < OBRA.levels; k++) {
    const st = new Group();
    st.add(blocks(cols.map(([x, z]) => ({ p: [x, (H - T) / 2, z], s: [OBRA.col, H - T, OBRA.col] })), mat.conc));
    st.add(box(mat.conc, [0, H - T / 2, 0], [2 * halfX + 0.8, T, 2 * halfZ + 0.8]));
    structs.push(st);

    const sk = new Group();
    const hp = H - T - 0.06, yc = 0.03 + hp / 2;
    const bays = facadeBays(k);
    const out = (b: (typeof bays)[number], d: number): [number, number] => [b.x + Math.sin(b.rotY) * d, b.z + Math.cos(b.rotY) * d];
    const stone: Block[] = [], glass: Block[] = [], trim: Block[] = [];
    for (const b of bays) {
      if (b.stone) { stone.push({ p: [b.x, yc, b.z], s: [b.w - 0.08, hp, 0.24], ry: b.rotY }); continue; }
      const [gx, gz] = out(b, -0.08);
      glass.push({ p: [gx, yc, gz], s: [b.w - 0.08, hp, 0.06], ry: b.rotY });
      stone.push({ p: [b.x, yc, b.z], s: [0.12, hp, 0.2], ry: b.rotY }); // parteluz al centro del paño
      const [tx, tz] = out(b, 0.06);
      trim.push({ p: [tx, 0.1, tz], s: [b.w - 0.08, 0.1, 0.12], ry: b.rotY }); // repisón amarillo
    }
    if (k === OBRA.levels - 1) {
      // Pretil de azotea en piedra con remate amarillo.
      const y = H + 0.5, w = 2 * halfX + 1.2, d = 2 * halfZ + 1.2;
      stone.push({ p: [0, y, halfZ + 0.5], s: [w, 1, 0.24] }, { p: [0, y, -halfZ - 0.5], s: [w, 1, 0.24] }, { p: [halfX + 0.5, y, 0], s: [0.24, 1, d] }, { p: [-halfX - 0.5, y, 0], s: [0.24, 1, d] });
      trim.push({ p: [0, H + 1.03, halfZ + 0.5], s: [w, 0.07, 0.28] }, { p: [0, H + 1.03, -halfZ - 0.5], s: [w, 0.07, 0.28] }, { p: [halfX + 0.5, H + 1.03, 0], s: [0.28, 0.07, d] }, { p: [-halfX - 0.5, H + 1.03, 0], s: [0.28, 0.07, d] });
    }
    sk.add(blocks(stone, mat.stone), blocks(glass, mat.glass), blocks(trim, mat.yel));
    skins.push(sk);
    scene.add(st, sk);
  }

  // Grúa torre: mástil de celosía; arriba, la parte que gira (pluma, contrapluma, cabeza, cabina, carro y gancho).
  const CR = OBRA.crane;
  const step = o.small ? 3 : 2;
  const crane = new Group();
  crane.position.set(CR.x, 0, CR.z);
  crane.add(box(mat.found, [0, 0.4, 0], [4, 0.8, 4]));
  crane.add(bars(latticeMembers(CR.height, CR.mast, step).map(([a, b]) => [a, b, a[1] === b[1] || a[0] === b[0] && a[2] === b[2] ? 0.14 : 0.08] as Bar), mat.yel));
  const top = new Group();
  top.position.y = CR.height;
  const jibW = 1, apex = 5;
  // La celosía sale a lo largo de +y; se recuesta: pluma hacia +x, contrapluma hacia −x.
  const lay = (len: number, sign: 1 | -1): Bar[] => latticeMembers(len, jibW, step).map(([a, b]) => [[sign * a[1], a[0] + jibW / 2, a[2]], [sign * b[1], b[0] + jibW / 2, b[2]], a[1] === b[1] ? 0.06 : 0.1] as Bar);
  const tieY = jibW;
  top.add(bars([
    ...lay(CR.jib, 1),
    ...lay(CR.counter, -1),
    [[-0.6, 0, -0.6], [0, apex, 0], 0.16], [[0.6, 0, 0.6], [0, apex, 0], 0.16], [[0.6, 0, -0.6], [0, apex, 0], 0.16], [[-0.6, 0, 0.6], [0, apex, 0], 0.16],
    [[0, apex, 0], [CR.jib * 0.62, tieY, 0], 0.05], [[0, apex, 0], [CR.jib, tieY, 0], 0.05], [[0, apex, 0], [-CR.counter, tieY, 0], 0.05],
  ], mat.yel));
  top.add(box(mat.conc, [-CR.counter + 1.2, -0.4, 0], [2.2, 2.4, 1.8])); // contrapeso
  top.add(box(mat.ink, [1.4, -0.9, 1.1], [1.6, 1.5, 1.4])); // cabina
  top.add(box(mat.red, [0, apex + 0.2, 0], [0.3, 0.3, 0.3])); // baliza
  const trolley = box(mat.ink, [8, -0.2, 0], [1.1, 0.45, 1.3]);
  const cable = box(mat.cable, [8, -4, 0], [0.05, 1, 0.05]);
  const hook = new Group();
  hook.add(box(mat.yel, [0, 0, 0], [0.7, 0.9, 0.45]), box(mat.ink, [0, -0.65, 0], [0.18, 0.5, 0.18]));
  top.add(trolley, cable, hook);
  crane.add(top);
  scene.add(crane);

  let lastP = 1, drawn = false;
  const draw = (p: number) => {
    lastP = p;
    drawn = true;
    const s = obraAt(p);
    stakes.visible = s.stakes > 0;
    stakes.scale.y = Math.max(s.stakes, 0.001);
    const f = riseIn(s.found, OBRA.found);
    found.visible = s.found > 0;
    found.position.y = f.dy;
    found.scale.y = f.scale;
    for (let k = 0; k < OBRA.levels; k++) {
      const a = riseIn(s.struct[k]!, 1.6);
      structs[k]!.visible = s.struct[k]! > 0;
      structs[k]!.position.y = levelBase(k) + a.dy;
      structs[k]!.scale.y = a.scale;
      const b = riseIn(s.skin[k]!, 1.2);
      skins[k]!.visible = s.skin[k]! > 0;
      skins[k]!.position.y = levelBase(k) + b.dy;
      skins[k]!.scale.set(1, b.scale, 1);
    }
    // La grúa sale del piso (el piso opaco la tapa mientras sube), luego gira hacia el punto de trabajo.
    crane.position.y = -(1 - riseIn(s.crane, 0).scale) * (CR.height + apex + 1);
    const h = hookTarget(p);
    const aim = jibAim(h[0], h[2]);
    top.rotation.y = aim.angle;
    const hy = h[1] - CR.height; // cota del gancho en coordenadas de la cabeza
    trolley.position.x = aim.radius;
    const cTop = -0.45, cBot = hy + 0.45; // del carro a la parte de arriba del gancho
    cable.position.set(aim.radius, (cTop + cBot) / 2, 0);
    cable.scale.y = Math.max(cTop - cBot, 0.01);
    hook.position.set(aim.radius, hy, 0);
    const c = cameraAt(p);
    camera.position.set(...c.pos);
    camera.lookAt(...c.target);
    renderer.render(scene, camera);
  };

  const resize = () => {
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.small ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En proporción más alta que 2:1 se abre el campo para que la grúa siga cabiendo a lo ancho.
    camera.fov = camera.aspect < 1.6 ? 34 * Math.min(1.6 / camera.aspect, 1.6) : 34;
    camera.updateProjectionMatrix();
    if (drawn) draw(lastP); // el primer cuadro espera a `ready` (shaders compilados sin bloquear)
  };

  resize();
  const c0 = cameraAt(1);
  camera.position.set(...c0.pos);
  camera.lookAt(...c0.target);
  const ready = renderer.compileAsync(scene, camera).then(() => undefined, () => undefined);

  let env: Texture | null = null;
  const studio = async () => {
    if (env) return;
    env = studioEnvironment(renderer);
    scene.environment = env;
    scene.environmentIntensity = 0.7;
    hemi.intensity = 1.1;
    // Con entorno cambian los programas: se compilan sin bloquear con todo visible y luego se redibuja.
    scene.traverse((obj) => { obj.visible = true; });
    await renderer.compileAsync(scene, camera).catch(() => {});
  };

  const dispose = () => {
    const geos = new Set<BufferGeometry>();
    const mats = new Set<Material>();
    scene.traverse((obj: Object3D) => {
      if (obj instanceof Mesh || obj instanceof GridHelper) {
        geos.add(obj.geometry);
        for (const m of [obj.material].flat() as Material[]) mats.add(m);
      }
      if (obj instanceof InstancedMesh) obj.dispose();
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => { (m as MeshStandardMaterial).map?.dispose(); m.dispose(); });
    env?.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { draw, resize, ready, studio, dispose };
}
