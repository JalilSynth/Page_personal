/**
 * Escena 3D de Ultraviola (sitio de muestra, marca ficticia). Chunk propio: no toca el del inicio.
 *
 * - Modelo: GLB con meshopt (src/lib/glb.ts); materiales por nombre de malla (shell, cushion, metal, led).
 * - Scroll: el avance entre capítulos (0…4) mueve la cámara entre los puntos de cada uno con suavizado;
 *   solo se dibuja cuando cambia algo. En el capítulo de luces, la tira cicla colores (shader) en bucle.
 * - Puntos anclados: HTML (aria-hidden; el texto completo está en cada capítulo) proyectado desde el modelo.
 * - Look de estudio (studio-look.ts): entorno de softbox prefiltrado, materiales físicos (plástico
 *   soft-touch, cuero sintético con sheen, aluminio cepillado), microrrelieve sin UV, tone mapping AgX y sombra
 *   de contacto horneada. El LED emite poco: es un difusor, no neón.
 * - Rendimiento: DPR ≤ 1.5 en móvil (≤ 2 en escritorio), sin sombras en tiempo real ni postprocesado, pausa
 *   fuera de pantalla y con la pestaña oculta; listeners pasivos.
 */
import {
  AgXToneMapping,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three/src/Three.js'; // copia propia: no parte el chunk 3D del inicio
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { readGlb } from '../lib/glb';
import { studioEnvironment, addMicroRelief, contactShadow } from './studio-look';

type V3 = [number, number, number];
interface SceneData { model: string; chapters: { id: string; cam: { pos: V3; target: V3 }; hotspots: { label: string; at: V3 }[] }[] }

const LED_VERT = /* glsl */ `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const LED_FRAG = /* glsl */ `
  uniform float uTime, uRgb; varying vec3 vP;
  vec3 hue(float h) { return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
  void main() {
    vec3 still = vec3(.83, 1., .23);                              // verde ácido de la marca (#d4ff3a)
    vec3 cycle = hue(fract(vP.x * .22 + vP.y * .18 - uTime * .12)); // arcoíris que recorre la tira
    // difusor lechoso: el color sale suave y con un núcleo más claro, no como un tubo de neón
    vec3 c = mix(vec3(.85), mix(still, cycle, uRgb), .72) * mix(.55, 1.15, uRgb);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;

const smooth = (t: number) => t * t * (3 - 2 * t);

export async function mountUltraviola(story: HTMLElement, stage: HTMLElement) {
  const data = JSON.parse(story.querySelector('[data-uv-scene]')!.textContent!) as SceneData;
  const chapters = [...story.querySelectorAll<HTMLElement>('[data-uv-ch]')];
  const hot = [...stage.querySelectorAll<HTMLElement>('[data-uv-hot] li')];
  const spots = data.chapters.flatMap((c, i) => c.hotspots.map((h) => ({ ch: i, at: new Vector3(...h.at) })));

  const buf = await (await fetch(data.model)).arrayBuffer();
  const model = await readGlb(buf, MeshoptDecoder);

  const small = matchMedia('(max-width: 48rem)').matches;
  const renderer = new WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, stage.querySelector('[data-uv-hot]'));

  renderer.toneMapping = AgXToneMapping; // respuesta de cámara: altas luces suaves, negros con detalle
  renderer.toneMappingExposure = 1.35;
  const scene = new Scene();
  scene.environmentIntensity = 1;
  // luz de relleno mientras llega el entorno: el estudio (PMREM) se genera después, en otro momento ocioso,
  // para partir el trabajo y no bloquear el hilo principal en la carga
  const fill = new HemisphereLight(0xd8d8e0, 0x0a0a0c, 1.2);
  scene.add(fill);
  const key = new DirectionalLight(0xfff6ec, 1.1); // un poco de luz directa para el modelado; el resto es el entorno
  key.position.set(-3, 5, 4);
  scene.add(key);

  const time = { value: 0 };
  const rgb = { value: 0 };
  // plástico soft-touch grafito, cuero sintético con sheen, aluminio cepillado (escala anisótropa)
  const shell = new MeshStandardMaterial({ color: new Color(0x2b2a30), roughness: 0.55, metalness: 0 }); // sin clearcoat: compila mucho más rápido
  addMicroRelief(shell, { scale: [420, 420, 420], strength: 0.00022 });
  const cushion = new MeshPhysicalMaterial({ color: new Color(0x141416), roughness: 0.72, sheen: 0.6, sheenRoughness: 0.55, sheenColor: new Color(0x3a3a40) });
  addMicroRelief(cushion, { scale: [160, 160, 160], strength: 0.0012, octaves: 2 });
  const metal = new MeshStandardMaterial({ color: new Color(0xb4b4b8), roughness: 0.32, metalness: 1 });
  addMicroRelief(metal, { scale: [5, 420, 5], strength: 0.00018 });
  const mats: Record<string, Material> = {
    shell,
    cushion,
    metal,
    led: new ShaderMaterial({ uniforms: { uTime: time, uRgb: rgb }, vertexShader: LED_VERT, fragmentShader: LED_FRAG }),
  };
  const geos: BufferGeometry[] = [];
  for (const m of model.meshes) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal.array, 3, m.normal.normalized));
    g.setIndex(new BufferAttribute(m.index, 1));
    geos.push(g);
    scene.add(new Mesh(g, mats[m.name] ?? mats.shell));
  }
  // sombra de contacto bajo las almohadillas (lo más bajo del modelo)
  const bb = new Box3();
  for (const g of geos) { g.computeBoundingBox(); bb.union(g.boundingBox!); }
  const shadow = contactShadow((bb.max.x - bb.min.x) * 1.15, (bb.max.z - bb.min.z) * 1.6);
  shadow.position.set((bb.min.x + bb.max.x) / 2, bb.min.y - 0.005, (bb.min.z + bb.max.z) / 2);
  scene.add(shadow);

  const cam = new PerspectiveCamera(30, 1, 0.1, 100);
  const keys = data.chapters.map((c) => ({ pos: new Vector3(...c.cam.pos), target: new Vector3(...c.cam.target) }));
  const target = new Vector3();
  const tmp = new Vector3();

  let w = 0, h = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    w = r.width;
    h = r.height;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // en vertical el modelo necesita más campo para caber a lo ancho
    cam.fov = cam.aspect < 0.8 ? 30 / Math.max(cam.aspect, 0.45) * 0.8 : 30;
    // la tarjeta del capítulo ocupa la izquierda (escritorio) o la parte de abajo (móvil): el modelo se
    // corre al espacio libre sin mover la cámara
    if (w > 768) cam.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else cam.setViewOffset(w, h, 0, h * 0.16, w, h);
    cam.updateProjectionMatrix();
    dirty = true;
  };

  /** Avance continuo 0…n−1: el capítulo cuyo centro pasa por el centro de la pantalla. */
  const progress = () => {
    const mid = innerHeight / 2;
    const centers = chapters.map((c) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    if (mid <= centers[0]!) return 0;
    for (let i = 0; i < centers.length - 1; i++) {
      if (mid <= centers[i + 1]!) return i + (mid - centers[i]!) / (centers[i + 1]! - centers[i]!);
    }
    return centers.length - 1;
  };

  let p = -1;
  let dirty = true;
  let visible = true;
  let raf = 0;
  const t0 = performance.now();

  const frame = (now: number) => {
    raf = 0;
    const np = progress();
    if (np !== p) { p = np; dirty = true; }
    const i = Math.min(Math.floor(p), keys.length - 2);
    const f = smooth(Math.min(Math.max(p - i, 0), 1));
    // luces: el ciclo RGB entra a medio camino del capítulo 4 al 5
    const want = Math.min(Math.max((p - (keys.length - 1.5)) * 2, 0), 1);
    const animating = want > 0;
    if (rgb.value !== want) { rgb.value = want; dirty = true; }
    if (animating) { time.value = (now - t0) / 1000; dirty = true; }
    if (dirty) {
      dirty = false;
      cam.position.lerpVectors(keys[i]!.pos, keys[i + 1]!.pos, f);
      target.lerpVectors(keys[i]!.target, keys[i + 1]!.target, f);
      cam.lookAt(target);
      renderer.render(scene, cam);
      // puntos anclados: solo los del capítulo más cercano
      const near = Math.round(p);
      spots.forEach((s, k) => {
        const el = hot[k]!;
        const on = s.ch === near && Math.abs(p - near) < 0.3;
        el.classList.toggle('is-on', on);
        if (!on) return;
        tmp.copy(s.at).project(cam);
        el.style.transform = `translate(${((tmp.x + 1) / 2) * w - 6}px, ${((1 - tmp.y) / 2) * h - 12}px)`;
      });
      if (!stage.classList.contains('is-3d')) stage.classList.add('is-3d');
    }
    if (animating && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; kick(); });
  io.observe(stage);
  const ro = new ResizeObserver(() => { resize(); kick(); });
  ro.observe(stage);
  addEventListener('scroll', kick, { passive: true });
  document.addEventListener('visibilitychange', kick);
  resize();
  // compila los shaders sin bloquear (KHR_parallel_shader_compile) antes del primer cuadro
  await renderer.compileAsync(scene, cam).catch(() => {});
  kick();
  // el estudio entra con la primera interacción (o a los 8 s): la carga queda libre y el cambio de luz pasa
  // mientras la persona ya está bajando hacia el modelo
  const once = (fn: () => void) => {
    let done = false;
    const go = () => { if (done) return; done = true; ['scroll', 'pointerdown', 'keydown'].forEach((e) => removeEventListener(e, go)); clearTimeout(t); fn(); };
    ['scroll', 'pointerdown', 'keydown'].forEach((e) => addEventListener(e, go, { passive: true, once: true }));
    const t = setTimeout(go, 8000);
  };
  once(() => {
    scene.environment = studioEnvironment(renderer);
    scene.remove(fill);
    // los materiales cambian de programa con entorno: compilar sin bloquear y volver a pintar
    renderer.compileAsync(scene, cam).catch(() => {}).then(() => { dirty = true; kick(); });
  });

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener('scroll', kick);
    document.removeEventListener('visibilitychange', kick);
    geos.forEach((g) => g.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    scene.environment?.dispose();
    shadow.geometry.dispose();
    (shadow.material as Material).dispose();
    renderer.dispose();
  };
}
