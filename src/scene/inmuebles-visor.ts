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
  Box3,
  BoxGeometry,
  Color,
  DirectionalLight,
  Euler,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  PropertyBinding,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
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
import { fill, knobOffset, look, nextSpeed, pickTarget, roomName, stickVector, type Speed, type V3 } from '../lib/inmuebles-visor';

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
}

export interface VisorOptions {
  root: HTMLElement;
  recorrido: Recorrido;
  glb: ArrayBuffer;
  /** Lightmaps ya decodificados, por nombre de objeto (claves de recorrido.lightmaps). */
  lightmaps: Record<string, ImageBitmap>;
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
interface Interactivo { pos: Vector3; texto: () => string; accion: () => void }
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
  const muros: Object3D[] = [];
  const lamparasMalla: Mesh[] = [];
  gltf.scene.traverse((obj) => {
    const m = obj as Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    if (m.name.startsWith('Techo')) techo = m;
    if (m.name.startsWith('Muros')) muros.push(m);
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
      interactivos.push({ pos, texto: () => fill(f.encendida ? L.act.lampOff : L.act.lampOn, { lamp: f.nombre.toLowerCase(), room: c.nombre }), accion: () => ponerFuente(c, f, !f.encendida) });
    });
    for (const it of datos.interruptores) {
      const g = placaInterruptor(it);
      c.placas.push(g);
      interactivos.push({ pos: g.position, texto: () => fill(techoF.encendida ? L.act.lightOff : L.act.lightOn, { room: c.nombre }), accion: () => ponerFuente(c, techoF, !techoF.encendida) });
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
    interactivos.push({ pos: aThree([p.pos[0], p.pos[1], 1.1]), texto: () => (pz.meta ? L.act.doorClose : L.act.doorOpen), accion: () => { pz.meta = pz.meta ? 0 : 1; } });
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

  // ---------- día / noche, velocidad ----------
  let dia = true;
  function ponerDia(d: boolean) {
    dia = d;
    const horneada = mallasConLuz.length > 0;
    for (const m of mallasConLuz) (m.material as MeshStandardMaterial).lightMapIntensity = d ? LUZ_HORNEADA_DIA : 0.02;
    hemi.intensity = d ? (horneada ? 0.15 : 1.8) : 0.08;
    escena.environmentIntensity = d ? (horneada ? 0.25 : 0.5) : 0.03;
    sol.intensity = d ? 2.2 : 0;
    (escena.background as Color).set(d ? 0xbfd4ea : 0x0d1320);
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
  type Modo = 'caminar' | 'maqueta';
  let modo: Modo = 'caminar';
  const capaTactil = $<HTMLElement>('touch');
  function ponerModo(m: Modo) {
    modo = m;
    if (techo) (techo as Object3D).visible = m === 'caminar';
    orbita.enabled = m === 'maqueta';
    if (capaTactil) capaTactil.hidden = !touch || m !== 'caminar';
    root.dataset.mode = m;
    $('walk')?.setAttribute('aria-pressed', String(m === 'caminar'));
    $('model')?.setAttribute('aria-pressed', String(m === 'maqueta'));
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
  }
  function irA(i: number) {
    const h = recorrido.habitaciones[i];
    if (!h) return;
    ponerModo('caminar');
    camara.position.copy(aThree(h.posicion));
    camara.lookAt(camara.position.clone().add(new Vector3(h.mira[0], 0, -h.mira[1])));
    if (touch) cerrarMenu();
  }

  const bloquear = () => {
    // requestPointerLock devuelve una promesa en Chromium; si el navegador lo niega, no es un error del visor.
    try {
      const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch { /* sin pointer lock: se sigue caminando con el teclado */ }
  };
  onTap($('walk'), () => { ponerModo('caminar'); if (!touch) bloquear(); });
  onTap($('model'), () => ponerModo('maqueta'));
  canvas.addEventListener('click', () => { if (!touch && modo === 'caminar' && !primera.isLocked) bloquear(); });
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
  type Puntero = { tipo: 'stick'; cx: number; cy: number; r: number } | { tipo: 'mirar'; x: number; y: number };
  const punteros = new Map<number, Puntero>();
  let palanca = { x: 0, y: 0, mag: 0 };
  const euler = new Euler(0, 0, 0, 'YXZ');
  function soltarPunteros() {
    punteros.clear();
    palanca = { x: 0, y: 0, mag: 0 };
    if (pomo) pomo.style.transform = '';
    base?.classList.remove('is-active');
  }
  if (capaTactil && base && pomo) {
    capaTactil.addEventListener('pointerdown', (e) => {
      if (modo !== 'caminar') return;
      const enBase = !!(e.target as Element).closest('[data-v="stick"]');
      const hayStick = [...punteros.values()].some((p) => p.tipo === 'stick');
      try { capaTactil.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
      if (enBase && !hayStick) {
        const r = base.getBoundingClientRect();
        punteros.set(e.pointerId, { tipo: 'stick', cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2 });
        base.classList.add('is-active');
        moverStick(e.pointerId, e.clientX, e.clientY);
      } else {
        punteros.set(e.pointerId, { tipo: 'mirar', x: e.clientX, y: e.clientY });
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
        p.x = e.clientX;
        p.y = e.clientY;
      }
      e.preventDefault();
    });
    const fin = (e: PointerEvent) => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      punteros.delete(e.pointerId);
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

  // ---------- movimiento con colisiones ----------
  const rayo = new Raycaster();
  const origen = new Vector3();
  function libre(dir: Vector3) {
    const obst = muros.concat(puertasCerradas());
    // A la altura de rodillas y de pecho, para no atravesar muros.
    for (const alto of [-1.1, -0.4]) {
      origen.copy(camara.position);
      origen.y += alto;
      rayo.set(origen, dir);
      rayo.far = 0.35;
      if (rayo.intersectObjects(obst, true).length) return false;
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
    if (mov.lengthSq() === 0) return;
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
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
