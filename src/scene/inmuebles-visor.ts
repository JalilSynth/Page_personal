/**
 * Visor 3D de «Inmuebles dinámicos» (/demos/inmuebles-dinamicos). Port del prototipo
 * (Inmuebles dinamicos/prototipo/visor/index.html) a un módulo empaquetado, sin CDN:
 *   - modelo de Blender (GLB con meshopt y texturas WebP), recorrido.json y lightmaps los carga
 *     src/scripts/inmuebles-demo.ts con barra de avance y se los pasa ya descargados;
 *   - escritorio: caminar con pointer lock + W A S D / flechas, E para accionar, Shift para la velocidad;
 *   - táctil: joystick (abajo a la izquierda) para caminar y arrastre en el resto de la pantalla para mirar,
 *     cada dedo con su pointerId (los dos a la vez), botón de acción, velocidad y Día/Noche;
 *   - maqueta (OrbitControls) en los dos.
 *
 * Importa de 'three/src/Three.js'; los addons importan 'three', que astro.config.mjs (plugin
 * `inmueblesThree`) resuelve a la misma copia para que no entren dos three.js en el chunk.
 * La lógica sin three (joystick, mirar, objetivo, velocidad, textos) vive en src/lib/inmuebles-visor.ts.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  BoxGeometry,
  Color,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Euler,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  PropertyBinding,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three/src/Three.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { InmueblesCopy } from '../i18n/inmuebles';
import { approachStep, fill, isDoubleTap, isTap, knobOffset, look, nextSpeed, pickTapTarget, pickTarget, roomName, stickVector, type Speed, type Tap, type V3 } from '../lib/inmuebles-visor';

type P3 = [number, number, number];
export interface Recorrido {
  altura_ojos?: number;
  limites: [number, number, number, number];
  altura?: number;
  habitaciones: {
    nombre: string;
    posicion: P3;
    mira: P3;
    luces?: { techo: P3; lamparas: P3[]; interruptores: { pos: P3; normal: [number, number] }[]; area?: number };
  }[];
  puertas?: { nodo: string; cierre: number; pos: [number, number] }[];
  pantallas?: { nodo: string; pos: P3 }[];
  lightmaps?: Record<string, string>;
  exterior?: {
    inicio: { posicion: P3; objetivo: P3 };
    terreno: [number, number, number, number];
    centro?: [number, number];
    farolas?: P3[];
    suelo?: number;
    vistas?: { nombre: string; posicion: P3; objetivo: P3 }[];
  };
}

export interface VisorOptions {
  root: HTMLElement;
  recorrido: Recorrido;
  glb: ArrayBuffer;
  /** Lightmaps ya decodificados, por nombre de objeto (claves de recorrido.lightmaps). */
  lightmaps: Record<string, ImageBitmap>;
  /** Cielo equirectangular de día (ya volteado en Y), opcional. */
  cielo?: ImageBitmap | undefined;
  labels: InmueblesCopy['viewer'];
  touch: boolean;
  /** Se llama si el contexto WebGL se pierde. */
  onLost?: () => void;
}

const COLOR_FOCO = 0xffd9a8;
const LUZ_HORNEADA_DIA = 1.2;
const PASO = 1.6; // m/s a x1

/** Blender (X, Y, Z arriba) → three.js (X, Y arriba, −Z). */
const aThree = (p: readonly number[]) => new Vector3(p[0], p[2], -p[1]!);

interface Fuente { nombre: string; luz: PointLight; mallas: Mesh[]; encendida: boolean; chk?: HTMLInputElement }
interface Cuarto { nombre: string; intensidad: number; fuentes: Fuente[]; placas: Group[]; techo: Fuente }
interface Interactivo { pos: Vector3; texto: () => string; accion: () => void; mallas: Object3D[] }
interface Puerta { nodo: Object3D; abierta: number; cierre: number; t: number; meta: number; mallas: Mesh[] }

export async function startVisor(o: VisorOptions): Promise<{ dispose: () => void }> {
  const { root, recorrido, labels: L, touch } = o;
  const $ = <T extends HTMLElement>(v: string) => root.querySelector<T>(`[data-v="${v}"]`);
  const host = $<HTMLElement>('stage')!;

  // ---------- render ----------
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); o.onLost?.(); });

  const escena = new Scene();
  escena.background = new Color(0xbfd4ea);
  const camara = new PerspectiveCamera(70, host.clientWidth / Math.max(1, host.clientHeight), 0.05, 200);

  // Reflejos suaves para metales y vidrio (sin esto, lo metálico se ve negro).
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = envTex;
  escena.environmentIntensity = 0.5;
  const hemi = new HemisphereLight(0xffffff, 0xd8d0c4, 1.8);
  escena.add(hemi);
  const sol = new DirectionalLight(0xfff2e0, 2.2);
  sol.position.set(12, 20, 8);
  sol.castShadow = true;
  const sombra = touch ? 1024 : 2048;
  sol.shadow.mapSize.set(sombra, sombra);
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
  escena.add(sol);

  const primera = new PointerLockControls(camara, canvas);
  const orbita = new OrbitControls(camara, canvas);
  orbita.enabled = false;

  // ---------- modelo ----------
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(o.glb, '');

  let techo: Object3D | null = null;
  let azotea: Object3D | null = null;
  const muros: Object3D[] = [];
  const obstaculos: Object3D[] = [];
  const lamparasMalla: Mesh[] = [];
  gltf.scene.traverse((obj) => {
    const m = obj as Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    if (m.name.startsWith('Techo')) techo = m;
    if (m.name.startsWith('Azotea')) azotea = m;
    if (m.name.startsWith('Muros')) muros.push(m);
    if (m.name.startsWith('Cerca') || m.name.startsWith('Arboles')) obstaculos.push(m);
    if (m.name.startsWith('Vidrio')) { m.castShadow = false; m.renderOrder = 2; }
    if (m.name.startsWith('Terreno')) m.castShadow = false;
    if (m.name.startsWith('modern_ceiling_lamp') || m.name.startsWith('Lampara_mesa')) {
      m.material = (m.material as MeshStandardMaterial).clone();
      lamparasMalla.push(m);
    }
  });
  escena.add(gltf.scene);
  gltf.scene.updateMatrixWorld(true);

  // ---------- luz horneada (lightmaps) ----------
  const mallasConLuz: Mesh[] = [];
  for (const nombre of Object.keys(recorrido.lightmaps ?? {})) {
    const bmp = o.lightmaps[nombre];
    const nodo = gltf.scene.getObjectByName(PropertyBinding.sanitizeNodeName(nombre));
    if (!bmp || !nodo) continue;
    const base = new Texture(bmp);
    base.flipY = false;
    base.colorSpace = SRGBColorSpace;
    nodo.traverse((obj) => {
      const m = obj as Mesh;
      if (!m.isMesh) return;
      const t = base.clone();
      // La capa «Lightmap» es la última UV: uv1 si el objeto ya tenía UV de textura; si no, uv.
      t.channel = m.geometry.attributes.uv1 ? 1 : 0;
      t.needsUpdate = true;
      const mat = (m.material as MeshStandardMaterial).clone();
      mat.lightMap = t;
      mat.lightMapIntensity = LUZ_HORNEADA_DIA;
      m.material = mat;
      mallasConLuz.push(m);
    });
  }

  // ---------- luces por habitación ----------
  const cuartos: Cuarto[] = [];
  const interactivos: Interactivo[] = [];
  const placasTodas: Object3D[] = [];
  const nombreCuarto = (n: string) => roomName(n, L.rooms_);

  function luzPuntual(p: readonly number[], intensidad: number, alcance: number) {
    const l = new PointLight(COLOR_FOCO, 0, alcance, 2);
    l.position.copy(aThree(p));
    l.userData.base = intensidad;
    escena.add(l);
    return l;
  }
  function placaInterruptor(it: { pos: P3; normal: [number, number] }) {
    const g = new Group();
    const placa = new Mesh(new BoxGeometry(0.08, 0.12, 0.012), new MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.4 }));
    const tecla = new Mesh(new BoxGeometry(0.035, 0.06, 0.012), new MeshStandardMaterial({ color: 0xdedcd8, roughness: 0.5 }));
    tecla.position.z = 0.008;
    g.add(placa, tecla);
    g.position.copy(aThree(it.pos));
    // La placa mira hacia dentro de la habitación.
    g.lookAt(g.position.clone().add(new Vector3(it.normal[0], 0, -it.normal[1])));
    g.userData.tecla = tecla;
    escena.add(g);
    placasTodas.push(g);
    return g;
  }
  function aplicar(c: Cuarto, f: Fuente) {
    f.luz.intensity = f.encendida ? (f.luz.userData.base as number) * c.intensidad : 0;
    for (const m of f.mallas) m.traverse((obj) => {
      const mm = obj as Mesh;
      if (!mm.isMesh) return;
      const mat = mm.material as MeshStandardMaterial;
      mat.emissive = new Color(f.encendida ? COLOR_FOCO : 0x000000);
      mat.emissiveIntensity = f.encendida ? 1.5 * c.intensidad : 0;
    });
    if (f === c.techo) for (const g of c.placas) (g.userData.tecla as Mesh).rotation.x = f.encendida ? -0.25 : 0.25;
    if (f.chk) f.chk.checked = f.encendida;
  }
  const ponerFuente = (c: Cuarto, f: Fuente, on: boolean) => { f.encendida = on; aplicar(c, f); };
  const ponerCuarto = (c: Cuarto, on: boolean) => c.fuentes.forEach((f) => ponerFuente(c, f, on));

  const lista = $<HTMLElement>('rooms')!;
  recorrido.habitaciones.forEach((h, i) => {
    const datos = h.luces ?? { techo: [h.posicion[0], h.posicion[1], (recorrido.altura ?? 2.6) - 0.15] as P3, lamparas: [], interruptores: [] };
    const area = datos.area ?? 12;
    const nombre = nombreCuarto(h.nombre);
    const techoF: Fuente = { nombre: L.ceiling, luz: luzPuntual(datos.techo, 3 + area * 0.25, 6 + Math.sqrt(area) * 1.2), mallas: [], encendida: false };
    const c: Cuarto = { nombre, intensidad: 1, fuentes: [techoF], placas: [], techo: techoF };
    datos.lamparas.forEach((p, k) => {
      const colgante = p[2] > 1.5;
      const f: Fuente = { nombre: colgante ? L.pendant : fill(L.tableLamp, { n: k + 1 }), luz: luzPuntual(p, colgante ? 4 : 1.5, colgante ? 6 : 4), mallas: [], encendida: false };
      let mejor: Mesh | null = null;
      let dmin = 0.8;
      for (const m of lamparasMalla) {
        const w = new Box3().setFromObject(m).getCenter(new Vector3());
        const d = Math.hypot(w.x - f.luz.position.x, w.z - f.luz.position.z);
        if (d < dmin) { dmin = d; mejor = m; }
      }
      if (mejor) f.mallas.push(mejor);
      c.fuentes.push(f);
      const pos = f.luz.position.clone();
      if (colgante) pos.y -= 0.9;
      interactivos.push({ pos, texto: () => fill(f.encendida ? L.act.lampOff : L.act.lampOn, { lamp: f.nombre.toLowerCase(), room: c.nombre }), accion: () => ponerFuente(c, f, !f.encendida), mallas: f.mallas });
    });
    for (const it of datos.interruptores) {
      const g = placaInterruptor(it);
      c.placas.push(g);
      interactivos.push({ pos: g.position, texto: () => fill(techoF.encendida ? L.act.lightOff : L.act.lightOn, { room: c.nombre }), accion: () => ponerFuente(c, techoF, !techoF.encendida), mallas: [g] });
    }
    // Menú lateral: un desplegable por habitación.
    const d = document.createElement('details');
    d.className = 'vz-room';
    const s = document.createElement('summary');
    s.textContent = nombre;
    const ir = document.createElement('button');
    ir.type = 'button';
    ir.className = 'vz-btn';
    ir.textContent = L.goHere;
    ir.addEventListener('click', () => irA(i));
    d.append(s, ir);
    for (const f of c.fuentes) {
      const lbl = document.createElement('label');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.addEventListener('change', () => ponerFuente(c, f, chk.checked));
      f.chk = chk;
      lbl.append(chk, document.createTextNode(f.nombre));
      d.append(lbl);
    }
    const lbl2 = document.createElement('label');
    lbl2.className = 'vz-range';
    const rango = document.createElement('input');
    rango.type = 'range';
    rango.min = '0.2';
    rango.max = '2';
    rango.step = '0.1';
    rango.value = '1';
    rango.addEventListener('input', () => { c.intensidad = +rango.value; c.fuentes.forEach((f) => aplicar(c, f)); });
    lbl2.append(document.createTextNode(L.intensity), rango);
    d.append(lbl2);
    lista.appendChild(d);
    cuartos.push(c);
  });

  // ---------- puertas y pantallas ----------
  const puertas: Puerta[] = [];
  for (const p of recorrido.puertas ?? []) {
    const nodo = gltf.scene.getObjectByName(p.nodo);
    if (!nodo) continue;
    const pz: Puerta = { nodo, abierta: nodo.rotation.y, cierre: p.cierre, t: 1, meta: 1, mallas: [] };
    nodo.traverse((obj) => { if ((obj as Mesh).isMesh) pz.mallas.push(obj as Mesh); });
    puertas.push(pz);
    interactivos.push({ pos: aThree([p.pos[0], p.pos[1], 1.1]), texto: () => (pz.meta ? L.act.doorClose : L.act.doorOpen), accion: () => { pz.meta = pz.meta ? 0 : 1; }, mallas: pz.mallas });
  }
  function moverPuertas(dt: number) {
    for (const p of puertas) {
      if (p.t === p.meta) continue;
      p.t += Math.sign(p.meta - p.t) * dt * 2.2; // ~0.45 s en abrir o cerrar
      p.t = Math.min(1, Math.max(0, p.t));
      if (Math.abs(p.t - p.meta) < 0.01) p.t = p.meta;
      const k = p.t * p.t * (3 - 2 * p.t);
      p.nodo.rotation.y = p.abierta + p.cierre * (1 - k);
    }
  }
  const puertasCerradas = () => puertas.filter((p) => p.t < 0.9).flatMap((p) => p.mallas);

  for (const p of recorrido.pantallas ?? []) {
    const nodo = gltf.scene.getObjectByName(p.nodo);
    if (!nodo) continue;
    const mallas: Mesh[] = [];
    nodo.traverse((obj) => {
      const m = obj as Mesh;
      if (m.isMesh) { m.material = (m.material as MeshStandardMaterial).clone(); mallas.push(m); }
    });
    const tv = { on: false };
    const brillo = new PointLight(0x9cc4ff, 0, 4, 2);
    brillo.position.copy(aThree(p.pos));
    escena.add(brillo);
    interactivos.push({
      pos: aThree(p.pos),
      mallas,
      texto: () => (tv.on ? L.act.tvOff : L.act.tvOn),
      accion: () => {
        tv.on = !tv.on;
        brillo.intensity = tv.on ? 0.8 : 0;
        for (const m of mallas) {
          const mat = m.material as MeshStandardMaterial;
          mat.emissive = new Color(tv.on ? 0x4f86c6 : 0);
          mat.emissiveIntensity = tv.on ? 1.2 : 0;
        }
      },
    });
  }

  // ---------- exterior: cielo, sombras que cubren el terreno, farolas ----------
  const ext = recorrido.exterior;
  const fondo = new Color(0xbfd4ea);
  let cielo: Texture | null = null;
  if (o.cielo) {
    cielo = new Texture(o.cielo);
    cielo.mapping = EquirectangularReflectionMapping;
    cielo.colorSpace = SRGBColorSpace;
    cielo.flipY = false; // el ImageBitmap ya viene volteado
    cielo.needsUpdate = true;
  }
  const lucesExterior: PointLight[] = [];
  if (ext) {
    escena.fog = new Fog(0xc9d8e6, 45, 160);
    const [x0, y0, x1, y1] = ext.terreno;
    const c = aThree([(x0 + x1) / 2, (y0 + y1) / 2, 0]);
    const r = Math.max(x1 - x0, y1 - y0) * 0.75 + 4;
    sol.target.position.copy(c);
    escena.add(sol.target);
    sol.position.copy(c).add(new Vector3(14, 22, 9));
    Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 120 });
    sol.shadow.camera.updateProjectionMatrix();
    const s2 = touch ? 2048 : 4096;
    sol.shadow.mapSize.set(s2, s2);
    for (const p of ext.farolas ?? []) {
      const l = new PointLight(0xffd29a, 0, 14, 2);
      l.position.copy(aThree(p));
      l.userData.base = 6;
      escena.add(l);
      lucesExterior.push(l);
    }
  }

  // ---------- día / noche, velocidad ----------
  let dia = true;
  function ponerDia(d: boolean) {
    dia = d;
    const horneada = mallasConLuz.length > 0;
    for (const m of mallasConLuz) (m.material as MeshStandardMaterial).lightMapIntensity = d ? LUZ_HORNEADA_DIA : 0.02;
    hemi.intensity = d ? (horneada ? 0.15 : 1.8) : 0.08;
    escena.environmentIntensity = d ? (horneada ? 0.25 : 0.5) : 0.03;
    sol.intensity = d ? 2.2 : 0;
    escena.background = d && cielo ? cielo : fondo.set(d ? 0xbfd4ea : 0x0d1320);
    if (escena.fog) (escena.fog as Fog).color.set(d ? 0xc9d8e6 : 0x0d1320);
    for (const l of lucesExterior) l.intensity = d ? 0 : (l.userData.base as number);
    renderer.toneMappingExposure = d ? 1 : 1.15;
    $('day')?.setAttribute('aria-pressed', String(d));
    $('night')?.setAttribute('aria-pressed', String(!d));
    const td = $('tday');
    if (td) {
      td.textContent = d ? L.day : L.night;
      td.setAttribute('aria-label', `${L.lighting}: ${d ? L.day : L.night}`);
    }
    root.dataset.day = d ? '1' : '0';
  }
  let velocidad: Speed = 1;
  function ponerVelocidad(v: Speed) {
    velocidad = v;
    root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.speed! === v)));
    const ts = $('tspeed');
    if (ts) {
      ts.textContent = `x${v}`;
      ts.setAttribute('aria-label', `${L.speed}: x${v}`);
    }
    root.dataset.speed = String(v);
  }

  // Botones: en táctil se accionan al levantar el dedo (pointerup), sin esperar al click, que el
  // navegador puede no emitir mientras otro dedo sigue en el joystick. El click posterior se ignora.
  function onTap(el: HTMLElement | null, fn: () => void) {
    if (!el) return;
    // El dedo actúa al levantarse (no corta otros gestos); el click que el navegador manda después se
    // ignora por bandera, no por tiempo: en un celular lento puede llegar a más de 700 ms y repetiría la acción.
    let tocado = false;
    el.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') return;
      tocado = true;
      fn();
    });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') tocado = false; });
    el.addEventListener('click', (e) => {
      if (tocado || (e as PointerEvent).pointerType === 'touch') { tocado = false; return; }
      fn();
    });
  }
  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((b) => onTap(b, () => ponerVelocidad(+b.dataset.speed! as Speed)));
  onTap($('day'), () => ponerDia(true));
  onTap($('night'), () => ponerDia(false));
  onTap($('allon'), () => cuartos.forEach((c) => ponerCuarto(c, true)));
  onTap($('alloff'), () => cuartos.forEach((c) => ponerCuarto(c, false)));
  onTap($('tspeed'), () => ponerVelocidad(nextSpeed(velocidad)));
  onTap($('tday'), () => ponerDia(!dia));

  // ---------- modos ----------
  type Modo = 'caminar' | 'maqueta' | 'exterior';
  let modo: Modo = 'caminar';
  const capaTactil = $<HTMLElement>('touch');
  function ponerModo(m: Modo) {
    modo = m;
    cancelarDestino();
    if (techo) (techo as Object3D).visible = m !== 'maqueta';
    if (azotea) (azotea as Object3D).visible = m !== 'maqueta';
    orbita.enabled = m !== 'caminar';
    orbita.maxPolarAngle = m === 'exterior' ? Math.PI * 0.48 : Math.PI;
    if (capaTactil) capaTactil.hidden = !touch || m !== 'caminar';
    root.dataset.mode = m;
    $('walk')?.setAttribute('aria-pressed', String(m === 'caminar'));
    $('model')?.setAttribute('aria-pressed', String(m === 'maqueta'));
    $('orbit')?.setAttribute('aria-pressed', String(m === 'exterior'));
    if (m !== 'caminar') resaltar(null);
    if (m === 'maqueta') {
      if (primera.isLocked) primera.unlock();
      soltarPunteros();
      const [x0, y0, x1, y1] = recorrido.limites;
      const centro = new Vector3((x0 + x1) / 2, 0, -(y0 + y1) / 2);
      const tam = Math.max(x1 - x0, y1 - y0);
      camara.position.set(centro.x + tam * 0.35, tam * 0.7, centro.z + tam * 0.55);
      orbita.target.copy(centro);
      orbita.update();
    }
    if (m === 'exterior') {
      if (primera.isLocked) primera.unlock();
      soltarPunteros();
      const v = ext?.vistas?.find((x) => x.posicion[2] > 3);
      if (v) { camara.position.copy(aThree(v.posicion)); orbita.target.copy(aThree(v.objetivo)); }
      orbita.update();
    }
  }
  /** Una vista exterior: a pie si está a la altura de los ojos; si está alta, girando alrededor de la casa. */
  function irVista(v: { posicion: P3; objetivo: P3 }) {
    if (v.posicion[2] > 3) {
      ponerModo('exterior');
      camara.position.copy(aThree(v.posicion));
      orbita.target.copy(aThree(v.objetivo));
      orbita.update();
    } else {
      ponerModo('caminar');
      camara.position.copy(aThree(v.posicion));
      const t = aThree(v.objetivo);
      t.y = camara.position.y;
      camara.lookAt(t);
    }
    if (touch) cerrarMenu();
  }
  function irA(i: number) {
    const h = recorrido.habitaciones[i];
    if (!h) return;
    ponerModo('caminar');
    cancelarDestino();
    camara.position.copy(aThree(h.posicion));
    camara.lookAt(camara.position.clone().add(new Vector3(h.mira[0], 0, -h.mira[1])));
    if (touch) cerrarMenu();
  }

  onTap($('walk'), () => ponerModo('caminar'));
  onTap($('model'), () => ponerModo('maqueta'));
  const bloqueExt = $<HTMLElement>('exterior');
  if (ext && bloqueExt) {
    bloqueExt.hidden = false;
    onTap($('outside'), () => irVista(ext.inicio));
    onTap($('orbit'), () => { ponerModo('exterior'); if (touch) cerrarMenu(); });
    const vistas = $<HTMLElement>('views');
    for (const v of ext.vistas ?? []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vz-btn';
      b.textContent = L.views_[v.nombre] ?? v.nombre;
      onTap(b, () => irVista(v));
      vistas?.appendChild(b);
    }
  }
  const mira = $('reticle');
  primera.addEventListener('lock', () => { if (mira) mira.hidden = false; });
  primera.addEventListener('unlock', () => { if (mira) mira.hidden = true; });

  // ---------- menú lateral (plegable) ----------
  const panel = $<HTMLElement>('panel')!;
  const botonMenu = $<HTMLButtonElement>('menu');
  const abrirMenu = (abierto: boolean) => {
    panel.dataset.open = abierto ? '1' : '0';
    botonMenu?.setAttribute('aria-expanded', String(abierto));
  };
  const cerrarMenu = () => abrirMenu(false);
  abrirMenu(!touch && innerWidth >= 768);
  botonMenu?.addEventListener('click', () => abrirMenu(panel.dataset.open !== '1'));

  // ---------- teclado ----------
  const teclas: Record<string, boolean> = {};
  const escribiendo = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
  const onKeyDown = (e: KeyboardEvent) => {
    if (escribiendo(e.target)) return;
    teclas[e.code] = true;
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) ponerVelocidad(nextSpeed(velocidad));
    if (e.code === 'Digit1') ponerVelocidad(1);
    if (e.code === 'Digit2') ponerVelocidad(2);
    if (e.code === 'Digit3') ponerVelocidad(4);
    if (e.code === 'KeyE' && objetivo) objetivo.accion();
    if (modo === 'caminar' && /^(Arrow|Key[WASD])/.test(e.code) && primera.isLocked) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => { teclas[e.code] = false; };
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });

  // ---------- táctil: joystick + mirar, cada dedo por su pointerId ----------
  const base = $<HTMLElement>('stick');
  const pomo = $<HTMLElement>('knob');
  type Puntero = { tipo: 'stick'; cx: number; cy: number; r: number } | { tipo: 'mirar'; x: number; y: number; x0: number; y0: number; t0: number; mov: number };
  const punteros = new Map<number, Puntero>();
  let palanca = { x: 0, y: 0, mag: 0 };
  const euler = new Euler(0, 0, 0, 'YXZ');
  function soltarPunteros() {
    punteros.clear();
    palanca = { x: 0, y: 0, mag: 0 };
    if (pomo) pomo.style.transform = '';
    base?.classList.remove('is-active');
  }
  let ultimoToque: Tap | null = null;

  // ---------- control táctil: doble toque (por defecto) o joystick ----------
  type Control = 'toque' | 'joystick';
  const CLAVE_CONTROL = 'inmuebles-control';
  const pedido = new URLSearchParams(location.search).get('control');
  let control: Control = 'toque';
  try { if (localStorage.getItem(CLAVE_CONTROL) === 'joystick') control = 'joystick'; } catch { /* sin almacenamiento */ }
  if (pedido === 'joystick' || pedido === 'toque') control = pedido;
  const botonControl = $<HTMLButtonElement>('tcontrol');
  const tip = $<HTMLElement>('tip');
  let tipTimer = 0;
  function mostrarTip(texto: string, ms: number) {
    if (!tip) return;
    tip.textContent = texto;
    tip.hidden = false;
    clearTimeout(tipTimer);
    tipTimer = window.setTimeout(() => { tip.hidden = true; }, ms);
  }
  function ponerControl(c: Control, guardar: boolean) {
    control = c;
    root.dataset.control = c;
    soltarPunteros();
    if (botonControl) {
      botonControl.textContent = c === 'toque' ? L.controlTap : L.controlStick;
      botonControl.setAttribute('aria-label', `${L.control}: ${c === 'toque' ? L.controlTap : L.controlStick}`);
    }
    if (guardar) { try { localStorage.setItem(CLAVE_CONTROL, c); } catch { /* sin almacenamiento */ } }
    if (touch) mostrarTip(c === 'toque' ? L.tapIntro : L.stickIntro, 6000);
  }
  onTap(botonControl, () => ponerControl(control === 'toque' ? 'joystick' : 'toque', true));

  if (capaTactil && base && pomo) {
    capaTactil.addEventListener('pointerdown', (e) => {
      if (modo !== 'caminar') return;
      const enBase = !!(e.target as Element).closest('[data-v="stick"]');
      const hayStick = [...punteros.values()].some((p) => p.tipo === 'stick');
      try { capaTactil.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
      if (enBase && !hayStick && control === 'joystick') {
        const r = base.getBoundingClientRect();
        punteros.set(e.pointerId, { tipo: 'stick', cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2 });
        base.classList.add('is-active');
        moverStick(e.pointerId, e.clientX, e.clientY);
      } else {
        punteros.set(e.pointerId, { tipo: 'mirar', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, mov: 0 });
      }
      e.preventDefault();
    });
    capaTactil.addEventListener('pointermove', (e) => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      if (p.tipo === 'stick') moverStick(e.pointerId, e.clientX, e.clientY);
      else {
        euler.setFromQuaternion(camara.quaternion);
        const n = look(euler.y, euler.x, e.clientX - p.x, e.clientY - p.y, 0.0055);
        euler.y = n.yaw;
        euler.x = n.pitch;
        camara.quaternion.setFromEuler(euler);
        p.mov = Math.max(p.mov, Math.hypot(e.clientX - p.x0, e.clientY - p.y0));
        p.x = e.clientX;
        p.y = e.clientY;
      }
      e.preventDefault();
    });
    const fin = (e: PointerEvent) => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      punteros.delete(e.pointerId);
      // Tiempos de la entrada misma (timeStamp), no de cuando el hilo la atiende: en un teléfono lento o con un
      // cuadro pesado el evento puede llegar tarde y el doble toque se perdería.
      if (p.tipo === 'mirar' && e.type === 'pointerup' && isTap(p.mov, e.timeStamp - p.t0)) {
        const t: Tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        if (isDoubleTap(ultimoToque, t)) { ultimoToque = null; dobleToque(t.x, t.y); }
        else {
          ultimoToque = t;
          // Un toque: resalta lo que se puede accionar ahí (el doble toque lo acciona).
          const { i } = elegir(t.x, t.y);
          if (i >= 0) resaltar(interactivos[i]!, 1800);
        }
      }
      if (p.tipo === 'stick') {
        palanca = { x: 0, y: 0, mag: 0 };
        pomo.style.transform = '';
        base.classList.remove('is-active');
      }
    };
    capaTactil.addEventListener('pointerup', fin);
    capaTactil.addEventListener('pointercancel', fin);
    capaTactil.addEventListener('lostpointercapture', fin);
  }
  function moverStick(id: number, x: number, y: number) {
    const p = punteros.get(id);
    if (!p || p.tipo !== 'stick' || !pomo) return;
    const dx = x - p.cx;
    const dy = y - p.cy;
    palanca = stickVector(dx, dy, p.r);
    const [kx, ky] = knobOffset(dx, dy, p.r);
    pomo.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
  }

  // ---------- objetivo (E / botón de acción) ----------
  let objetivo: Interactivo | null = null;
  const aviso = $<HTMLElement>('hint');
  const accion = $<HTMLButtonElement>('act');
  const accionTxt = $<HTMLElement>('acttext');
  onTap(accion, () => objetivo?.accion());
  const vista = new Vector3();
  let ultimoTexto = '';
  function buscarObjetivo() {
    objetivo = null;
    if (modo === 'caminar') {
      camara.getWorldDirection(vista);
      const i = pickTarget(camara.position.toArray() as V3, vista.toArray() as V3, interactivos.map((it) => it.pos.toArray() as V3));
      objetivo = i >= 0 ? interactivos[i]! : null;
    }
    const texto = objetivo ? objetivo.texto() : '';
    if (texto === ultimoTexto) return;
    ultimoTexto = texto;
    root.dataset.target = texto ? '1' : '0';
    if (aviso) {
      aviso.hidden = !texto || touch;
      const t = aviso.querySelector('[data-v="hinttext"]');
      if (t) t.textContent = texto;
    }
    if (accion) {
      accion.hidden = !texto || !touch;
      if (accionTxt) accionTxt.textContent = texto;
      accion.setAttribute('aria-label', texto ? `${L.action}: ${texto}` : L.action);
    }
  }

  // ---------- brillo sobre lo accionable (cursor encima en PC, un toque en celular) ----------
  // Una copia de cada malla con material aditivo azul claro, colgada de la malla misma: no toca los materiales
  // originales (compartidos entre objetos) ni necesita posprocesado.
  const matBrillo = new MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const capasBrillo = new Map<Interactivo, Mesh[]>();
  let resaltado: Interactivo | null = null;
  let resaltadoHasta = 0;
  function capas(it: Interactivo) {
    let c = capasBrillo.get(it);
    if (c) return c;
    const nuevas: Mesh[] = [];
    for (const raiz of it.mallas) raiz.traverse((obj) => {
      const m = obj as Mesh;
      if (!m.isMesh || m.userData.brillo) return;
      const b = new Mesh(m.geometry, matBrillo);
      b.userData.brillo = true;
      b.visible = false;
      b.renderOrder = 5;
      b.raycast = () => {};
      nuevas.push(b);
    });
    // Se cuelgan después de recorrer, para no visitar las copias recién agregadas.
    let k = 0;
    for (const raiz of it.mallas) raiz.traverse((obj) => { const m = obj as Mesh; if (m.isMesh && !m.userData.brillo && k < nuevas.length) m.add(nuevas[k++]!); });
    c = nuevas;
    capasBrillo.set(it, c);
    return c;
  }
  function resaltar(it: Interactivo | null, ms = 0) {
    resaltadoHasta = ms ? performance.now() + ms : 0;
    if (it === resaltado) return;
    if (resaltado) for (const b of capas(resaltado)) b.visible = false;
    resaltado = it;
    if (it) for (const b of capas(it)) b.visible = true;
    root.dataset.highlight = it ? it.texto() : '';
  }
  function animarBrillo() {
    if (!resaltado) return;
    if (resaltadoHasta && performance.now() > resaltadoHasta) { resaltar(null); return; }
    matBrillo.opacity = 0.26 + 0.14 * Math.sin(performance.now() / 180);
  }

  // ---------- doble toque / doble clic: caminar a ese punto o accionar lo tocado ----------
  const rayoToque = new Raycaster();
  const ndc = new Vector2();
  const tmp = new Vector3();
  let destino: Vector3 | null = null;
  const marca = new Mesh(new RingGeometry(0.16, 0.24, 40), new MeshBasicMaterial({ color: 0x5fc8ff, transparent: true, opacity: 0.9, depthTest: false }));
  marca.rotation.x = -Math.PI / 2;
  marca.renderOrder = 10;
  marca.visible = false;
  escena.add(marca);
  function cancelarDestino() {
    destino = null;
    marca.visible = false;
    root.dataset.walking = '0';
  }
  /** Qué hay bajo el punto de pantalla (x, y): el objeto accionable (índice o -1), el golpe del rayo y si es piso. */
  function elegir(x: number, y: number) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    rayoToque.setFromCamera(ndc, camara);
    rayoToque.far = 40;
    const golpe = rayoToque.intersectObjects([gltf.scene, ...placasTodas], true).find((h) => (h.object as Mesh).isMesh && h.object.visible && h.object !== marca);
    // Si el dedo cayó en el piso, se quiere caminar: solo se acciona algo si el toque cae casi encima de él.
    const piso = !!golpe?.face && tmp.copy(golpe.face.normal).transformDirection(golpe.object.matrixWorld).y > 0.6;
    // ¿Algo que accionar? (luz, lámpara, interruptor, pantalla o puerta)
    const datos = interactivos.map((it) => {
      const dist = camara.position.distanceTo(it.pos);
      tmp.copy(it.pos).project(camara);
      const enPantalla = tmp.z < 1 && Math.abs(tmp.x) <= 1.2 && Math.abs(tmp.y) <= 1.2;
      const screen: [number, number] | null = enPantalla ? [r.left + ((tmp.x + 1) / 2) * r.width, r.top + ((1 - tmp.y) / 2) * r.height] : null;
      const hitDist = golpe && !piso ? golpe.point.distanceTo(it.pos) : Infinity;
      const occluded = !!golpe && golpe.distance < dist - 0.7 && hitDist > 1;
      return { screen, dist, hitDist, occluded };
    });
    const i = pickTapTarget(datos, [x, y], piso ? 28 : 64, 0.75);
    return { i, golpe, piso };
  }
  function dobleToque(x: number, y: number) {
    if (modo !== 'caminar') return;
    const { i, golpe, piso } = elegir(x, y);
    if (i >= 0) {
      resaltar(interactivos[i]!, 1400);
      const it = interactivos[i]!;
      const texto = it.texto();
      it.accion();
      root.dataset.lastAction = texto;
      mostrarTip(texto, 1600);
      return;
    }
    if (!golpe) return;
    // Caminar: al punto del piso tocado, o hasta medio metro antes de un muro o mueble.
    const meta = golpe.point.clone();
    if (!piso) meta.addScaledVector(new Vector3(rayoToque.ray.direction.x, 0, rayoToque.ray.direction.z).normalize(), -0.5);
    marca.position.set(meta.x, (piso ? golpe.point.y : 0) + 0.02, meta.z);
    marca.visible = true;
    (marca.material as MeshBasicMaterial).opacity = 0.9;
    meta.y = camara.position.y;
    destino = meta;
    root.dataset.walking = '1';
  }
  canvas.addEventListener('dblclick', (e) => {
    if (touch) return;
    dobleToque(e.clientX, e.clientY);
  });
  // PC: arrastrar con el ratón para mirar; el cursor encima de algo accionable lo resalta (y cambia a mano).
  let arrastre: { x: number; y: number } | null = null;
  let hover: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (touch || e.pointerType === 'touch' || modo !== 'caminar' || e.button !== 0) return;
    arrastre = { x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (touch || e.pointerType === 'touch' || modo !== 'caminar') return;
    if (arrastre) {
      euler.setFromQuaternion(camara.quaternion);
      const n = look(euler.y, euler.x, e.clientX - arrastre.x, e.clientY - arrastre.y, 0.0042);
      euler.y = n.yaw;
      euler.x = n.pitch;
      camara.quaternion.setFromEuler(euler);
      arrastre = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
    } else hover = { x: e.clientX, y: e.clientY };
  });
  const finArrastre = () => { arrastre = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', finArrastre);
  canvas.addEventListener('pointercancel', finArrastre);
  canvas.addEventListener('pointerleave', () => { hover = null; if (!resaltadoHasta) resaltar(null); });
  function revisarHover() {
    if (!hover || arrastre) return;
    const { i } = elegir(hover.x, hover.y);
    hover = null;
    resaltar(i >= 0 ? interactivos[i]! : null);
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
  }
  function irADestino(dt: number) {
    if (!destino) return;
    mov.set(destino.x - camara.position.x, 0, destino.z - camara.position.z);
    const d = mov.length();
    if (d < 0.06) { cancelarDestino(); return; }
    mov.normalize();
    if (!libre(mov)) { cancelarDestino(); return; }
    camara.position.addScaledVector(mov, approachStep(d, dt, Math.sqrt(velocidad)));
    (marca.material as MeshBasicMaterial).opacity = Math.min(0.9, 0.3 + d * 0.4);
  }

  // ---------- movimiento con colisiones ----------
  const rayo = new Raycaster();
  const origen = new Vector3();
  function libre(dir: Vector3) {
    const obst = muros.concat(obstaculos, puertasCerradas());
    // A la altura de rodillas y de pecho, para no atravesar muros.
    for (const alto of [-1.1, -0.4]) {
      origen.copy(camara.position);
      origen.y += alto;
      rayo.set(origen, dir);
      rayo.far = 0.35;
      if (rayo.intersectObjects(obst, true).length) return false;
    }
    // No salir del terreno.
    if (ext) {
      const [x0, y0, x1, y1] = ext.terreno;
      const px = camara.position.x + dir.x * 0.4;
      const py = -(camara.position.z + dir.z * 0.4);
      if (px < x0 + 0.3 || px > x1 - 0.3 || py < y0 + 0.3 || py > y1 - 0.3) return false;
    }
    return true;
  }
  const adelante = new Vector3();
  const derecha = new Vector3();
  const mov = new Vector3();
  const eje = new Vector3();
  function caminar(dt: number) {
    camara.getWorldDirection(adelante);
    adelante.y = 0;
    adelante.normalize();
    derecha.crossVectors(adelante, camara.up).normalize();
    mov.set(0, 0, 0);
    let fuerza = 1;
    const libreTeclado = primera.isLocked || !touch;
    if (libreTeclado) {
      if (teclas.KeyW || teclas.ArrowUp) mov.add(adelante);
      if (teclas.KeyS || teclas.ArrowDown) mov.sub(adelante);
      if (teclas.KeyD || teclas.ArrowRight) mov.add(derecha);
      if (teclas.KeyA || teclas.ArrowLeft) mov.sub(derecha);
    }
    if (mov.lengthSq() === 0 && palanca.mag > 0) {
      mov.addScaledVector(adelante, palanca.y).addScaledVector(derecha, palanca.x);
      fuerza = palanca.mag;
    }
    if (mov.lengthSq() === 0) { irADestino(dt); return; }
    cancelarDestino();
    mov.normalize();
    const paso = PASO * velocidad * dt * fuerza;
    if (libre(mov)) { camara.position.addScaledVector(mov, paso); return; }
    // Contra un muro: se desliza por el eje que sí está libre.
    for (const comp of [new Vector3(mov.x, 0, 0), new Vector3(0, 0, mov.z)]) {
      if (comp.lengthSq() < 0.04) continue;
      eje.copy(comp).normalize();
      if (libre(eje)) { camara.position.addScaledVector(eje, paso * comp.length()); return; }
    }
  }

  // ---------- estado para pruebas (data-*) ----------
  let cuadro = 0;
  function publicarEstado() {
    euler.setFromQuaternion(camara.quaternion);
    root.dataset.camX = camara.position.x.toFixed(3);
    root.dataset.camZ = camara.position.z.toFixed(3);
    root.dataset.yaw = euler.y.toFixed(4);
  }

  // ---------- bucle ----------
  let antes = performance.now();
  let vivo = true;
  function animar() {
    if (!vivo) return;
    const ahora = performance.now();
    const dt = Math.min((ahora - antes) / 1000, 0.05);
    antes = ahora;
    if (modo === 'caminar') caminar(dt);
    moverPuertas(dt);
    buscarObjetivo();
    if (!touch) revisarHover();
    animarBrillo();
    if (orbita.enabled) orbita.update();
    renderer.render(escena, camara);
    if (++cuadro % 6 === 0) publicarEstado();
    requestAnimationFrame(animar);
  }

  const redimensionar = () => {
    const w = host.clientWidth;
    const h = Math.max(1, host.clientHeight);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(redimensionar);
  ro.observe(host);

  // Arranque: día, x1, primera habitación caminando (en táctil también: el joystick ya está a mano).
  ponerDia(true);
  ponerVelocidad(1);
  irA(0);
  ponerControl(control, false);
  if (!touch) mostrarTip(L.clickIntro, 7000);
  // ?vista=x,y,giro: arranca en ese punto del plano (metros de Blender) mirando con ese giro (radianes).
  // Sirve para enlazar a un cuarto concreto y para las pruebas e2e.
  const vista0 = new URLSearchParams(location.search).get('vista')?.split(',').map(Number);
  if (vista0?.length === 3 && vista0.every(Number.isFinite)) {
    camara.position.copy(aThree([vista0[0]!, vista0[1]!, recorrido.habitaciones[0]?.posicion[2] ?? 1.5]));
    camara.quaternion.setFromEuler(new Euler(0, vista0[2]!, 0, 'YXZ'));
  }
  publicarEstado();
  animar();

  return {
    dispose() {
      vivo = false;
      ro.disconnect();
      removeEventListener('keydown', onKeyDown);
      removeEventListener('keyup', onKeyUp);
      primera.dispose();
      orbita.dispose();
      envTex.dispose();
      cielo?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
