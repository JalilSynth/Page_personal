/**
 * Recorrido 3D por la maqueta de «Clínica Alba» (sitio de muestra). Chunk perezoso: solo lo pide
 * src/scripts/clinica-alba-motion.ts después de `load`, de un momento ocioso y de comprobar WebGL2.
 *
 * - Geometría por código: las caras de src/lib/clinica-alba-maqueta.ts, juntas en una malla por material
 *   (pocas llamadas de dibujo) con normales planas: el look facetado de una maqueta.
 * - Scroll: el avance del escenario en la pantalla mueve la cámara recepción → sala de espera → consultorio
 *   con pausas en cada punto; la cámara alcanza el avance con un amortiguado corto (sin brincos con la rueda).
 *   Solo se dibuja cuando cambia el avance o mientras dura ese amortiguado.
 * - Look de estudio sobrio: AgX, hemisferio suave + luz principal cálida, sombra de contacto horneada.
 * - Pausa fuera de pantalla y con la pestaña oculta; libera todo en pagehide, al pasar a movimiento reducido
 *   o si se pierde el contexto.
 *
 * Importa de 'three/src/Three.js' (no de 'three') para que el chunk tenga su propio tree-shaking.
 */
import {
  AgXToneMapping,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type Material,
} from 'three/src/Three.js';
import { KEY_DIR, PALETTE, cameraAt, fovFor, meshData, walkProgress, type Mat } from '../lib/clinica-alba-maqueta';
import { contactShadow } from './studio-look';

export interface WalkOptions {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado sobre `canvas` (con antialias según el tamaño de pantalla). */
  context: WebGL2RenderingContext;
  /** Tope de pixel ratio (1.5 en celular). */
  dpr: number;
}

/** Tiempo de amortiguado de la cámara (s): calmado, sin sentirse pegajoso. */
const TAU = 0.22;

/** Monta el recorrido sobre `stage` (que ya contiene el canvas). Devuelve la función que lo desmonta. */
export async function mountWalk(stage: HTMLElement, o: WalkOptions): Promise<() => void> {
  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.5; // blanco papel tibio sin quemar las altas luces

  const scene = new Scene();
  scene.add(new HemisphereLight('#f6fbfa', '#c9c2b6', 1.9));
  const key = new DirectionalLight('#fff1e0', 1.7); // luz cálida, la misma dirección que el sombreado del póster
  key.position.set(KEY_DIR[0] * 10, KEY_DIR[1] * 10, KEY_DIR[2] * 10);
  scene.add(key);

  const geos: BufferGeometry[] = [];
  const mats: Material[] = [];
  const data = meshData();
  for (const k of Object.keys(data) as Mat[]) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(data[k].position, 3));
    g.setAttribute('normal', new BufferAttribute(data[k].normal, 3));
    const m = new MeshStandardMaterial({ color: new Color(PALETTE[k]), roughness: 0.92, metalness: 0, flatShading: true });
    geos.push(g);
    mats.push(m);
    scene.add(new Mesh(g, m));
  }
  // sombra de contacto bajo la tabla de la maqueta: su borde se desvanece en el fondo de la página
  const shadow = contactShadow(15, 10.5, 0.22);
  shadow.position.y = -0.09;
  scene.add(shadow);

  const cam = new PerspectiveCamera(fovFor(16 / 10), 16 / 10, 0.1, 60);

  let target = 0; // avance según el scroll
  let shown = -1; // avance que muestra la cámara
  let room = -1;
  let visible = true;
  let raf = 0;
  let last = 0;
  let stopped = false;

  const measure = () => {
    const r = stage.getBoundingClientRect();
    target = walkProgress(r.top + r.height / 2, innerHeight);
    const s = target.toFixed(3);
    if (stage.dataset.progress !== s) stage.dataset.progress = s;
  };
  const draw = () => {
    const c = cameraAt(shown);
    cam.position.set(...c.pos);
    cam.lookAt(...c.target);
    renderer.render(scene, cam);
    if (c.room !== room) { room = c.room; stage.dataset.room = String(room); }
  };
  const resize = () => {
    const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, o.dpr));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = fovFor(cam.aspect);
    cam.updateProjectionMatrix();
  };

  const frame = (now: number) => {
    raf = 0;
    if (stopped || !visible || document.hidden) return; // fuera de pantalla o pestaña oculta: en pausa
    measure();
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    if (shown < 0) shown = target;
    const before = shown;
    shown += (target - shown) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(target - shown) < 0.0005) shown = target;
    if (shown !== before) draw();
    if (shown !== target) raf = requestAnimationFrame(frame); // animación corta: hasta alcanzar el scroll
    else last = 0;
  };
  const kick = () => { if (!raf && !stopped && visible && !document.hidden) raf = requestAnimationFrame(frame); };

  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; kick(); }, { rootMargin: '10% 0px' });
  const ro = new ResizeObserver(() => { resize(); if (shown >= 0) draw(); kick(); });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const teardown = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener('scroll', kick);
    removeEventListener('pagehide', teardown);
    document.removeEventListener('visibilitychange', kick);
    reduce.removeEventListener('change', onReduce);
    o.canvas.removeEventListener('webglcontextlost', teardown);
    stage.classList.remove('is-3d');
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    shadow.geometry.dispose();
    const sm = shadow.material as Material & { map?: { dispose(): void } | null };
    sm.map?.dispose();
    sm.dispose();
    renderer.dispose();
    o.canvas.remove();
  };
  function onReduce() { if (reduce.matches) teardown(); }

  resize();
  measure();
  shown = target;
  // compila los shaders sin bloquear (KHR_parallel_shader_compile) antes del primer cuadro
  await renderer.compileAsync(scene, cam).catch(() => {});
  if (reduce.matches) { teardown(); return teardown; }
  draw();
  // un cuadro después del primer dibujo, el canvas se funde sobre el póster
  requestAnimationFrame(() => { if (!stopped) stage.classList.add('is-3d'); });

  io.observe(stage);
  ro.observe(stage);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('pagehide', teardown);
  document.addEventListener('visibilitychange', kick);
  reduce.addEventListener('change', onReduce);
  o.canvas.addEventListener('webglcontextlost', teardown);
  return teardown;
}
