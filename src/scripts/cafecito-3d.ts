/**
 * Arranque de la portada 3D de «Un cafecito riquito riquito». Va en el script de la muestra (chico); three.js, los
 * modelos y las texturas son un chunk aparte (src/scene/cafecito-scene.ts) que solo se pide después de `load` y de
 * un momento ocioso.
 *
 * Respaldo fijo (el SVG del póster, con el corazón terminado; nunca se pide el chunk): prefers-reduced-motion, sin
 * WebGL2, navigator.deviceMemory ≤ 2 o Save-Data. No se mira hardwareConcurrency ni la memoria de 4 GB: muchos
 * teléfonos buenos reportan valores redondeados. En celular (≤ 48rem) va sin antialias y con DPR ≤ 1.5.
 *
 * La portada se queda fija (sticky, CSS) dentro de una celda alta mientras se vierte la leche: el avance se mide sobre
 * ese tramo (pinProgress) y se suelta con el corazón terminado. Si no hay 3D (respaldo), la clase `cr-flat` quita el
 * tramo alto; ocurre debajo del pliegue, sin mover lo que se ve. Con reduced-motion o sin JS el CSS ya no lo pone.
 *
 * La escena corre en un worker con OffscreenCanvas (WebGL fuera del hilo principal: con GPU por software, el arranque
 * y el primer cuadro tardan cientos de ms y en la página serían tareas largas); sin OffscreenCanvas, en la página.
 *
 * Scroll pasivo + IntersectionObserver + un rAF por cuadro; solo se dibuja si cambió el avance o hay una animación
 * corta en curso (suavizado, chorro). Pausa fuera de pantalla y con la pestaña oculta. En pagehide,
 * al activar reduced-motion o si se pierde el contexto WebGL se libera todo y queda el póster.
 */
import { pinProgress, scrollProgress } from '../lib/cafecito-riquito-logic';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** ¿Se puede intentar el 3D? (WebGL2 se comprueba aparte, con el canvas real.) */
export const allow3d = () => !reduce.matches && !((nav.deviceMemory ?? 8) <= 2) && nav.connection?.saveData !== true;

/** Cede el hilo hasta el siguiente momento ocioso: la escena se arma por partes y ninguna tarea queda larga. */
const idlePause = () => new Promise<void>((done) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 600 });
  else setTimeout(done, 16);
});

function afterLoadIdle(fn: () => void): void {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

export function initCafecito3d(stage: HTMLElement): void {
  const hero = stage.closest<HTMLElement>('.hero') ?? stage;
  // WebGL2 se mira ya, sin crear un contexto (crearlo arranca la GPU y en Lighthouse sale como una tarea larga de
  // ~1.8 s): si el navegador no lo tiene, el tramo alto se quita antes de que la persona baje. El contexto real se
  // crea después, en un momento ocioso; si ahí falla, también se pone cr-flat.
  if (!allow3d() || !('WebGL2RenderingContext' in window)) { hero.classList.add('cr-flat'); return; }
  afterLoadIdle(() => { void mount(stage, hero); });
  // De vuelta desde el bfcache: se había desmontado en pagehide, se monta otra vez.
  addEventListener('pageshow', (e) => { if (e.persisted && allow3d() && !stage.querySelector('canvas')) void mount(stage, hero); });
}

/** Lo que el controlador le pide a la escena, viva en un worker o en la página. */
interface Driver {
  /** Dibuja hacia p; cb(more) cuando terminó (more: hace falta otro cuadro). */
  draw(p: number, now: number, cb: (more: boolean) => void): void;
  resize(w: number, h: number, dpr: number): void;
  studio(cb: () => void): void;
  dispose(): void;
}

/**
 * La GPU (contexto, compilación, primer cuadro) no arranca antes de 1.3 s desde la navegación. Con GPU por software
 * (SwiftShader: Lighthouse, equipos sin aceleración) ese trabajo tarda cientos de ms en una cola que comparte con el
 * compositor de la página, y Chrome cierra el widget de la página anterior ~1 s después de navegar con un glFinish
 * que lo espera desde el hilo principal: una tarea larga de ~400 ms. Antes de eso se ve el póster, que es el mismo
 * estado final; los archivos ya se bajan.
 */
const GPU_AFTER_MS = 1300;
const notBefore = (ms: number) => new Promise<void>((done) => setTimeout(done, Math.max(0, ms - performance.now())));

const ctxAttrs = (small: boolean): WebGLContextAttributes => ({ alpha: true, antialias: !small, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });

/** Escena en un worker con OffscreenCanvas: WebGL (arranque de la GPU, compilación, primer cuadro) fuera del hilo principal. */
function workerDriver(canvas: HTMLCanvasElement, small: boolean, w: number, h: number, onLost: () => void, onShader: (log: string) => void): Promise<Driver | null> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('../scene/cafecito-worker.ts', import.meta.url), { type: 'module' });
      const off = canvas.transferControlToOffscreen();
      void notBefore(GPU_AFTER_MS).then(() => worker.postMessage({ type: 'init', canvas: off, small, w, h, dpr: devicePixelRatio }, [off]));
    } catch { resolve(null); return; }
    let pending: ((more: boolean) => void) | null = null;
    const d: Driver = {
      draw(p, now, cb) { pending = cb; worker.postMessage({ type: 'draw', p, now }); },
      resize(rw, rh, dpr) { worker.postMessage({ type: 'resize', w: rw, h: rh, dpr }); },
      studio(cb) { pending = () => cb(); worker.postMessage({ type: 'studio' }); },
      dispose() { worker.postMessage({ type: 'dispose' }); worker.terminate(); },
    };
    worker.onmessage = (e) => {
      const t = e.data.type;
      if (t === 'ready') resolve(d);
      else if (t === 'fail') { if (e.data.shader) onShader(e.data.shader); worker.terminate(); resolve(null); }
      else if (t === 'lost') onLost();
      else if (t === 'drawn') { const cb = pending; pending = null; cb?.(e.data.more); }
    };
    worker.onerror = () => { worker.terminate(); resolve(null); };
  });
}

/** Respaldo sin OffscreenCanvas: la misma escena en la página, en momentos ociosos. */
async function pageDriver(canvas: HTMLCanvasElement, small: boolean, w: number, h: number, onShader: (log: string) => void): Promise<Driver | null> {
  const { createCafecitoScene } = await import('../scene/cafecito-scene');
  await notBefore(GPU_AFTER_MS);
  await idlePause();
  const context = canvas.getContext('webgl2', ctxAttrs(small));
  if (!context) return null;
  let scene;
  try { scene = await createCafecitoScene({ canvas, context, small, pause: idlePause }); }
  catch (err) { if (err instanceof Error && err.name === 'ShaderError') onShader(err.message); return null; }
  scene.resize(w, h, devicePixelRatio);
  return {
    draw: (p, now, cb) => cb(scene.draw(p, now)),
    resize: (rw, rh, dpr) => scene.resize(rw, rh, dpr),
    studio: (cb) => { void scene.studio().then(cb); },
    dispose: () => scene.dispose(),
  };
}

async function mount(stage: HTMLElement, hero: HTMLElement): Promise<void> {
  const small = matchMedia('(max-width: 48rem)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'cr-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas); // invisible (opacity 0) hasta el primer cuadro; ya en el DOM para medirlo
  let stopped = false;
  const lost = () => stop();
  let scene: Driver | null = null;
  // Un shader que no compila en esta GPU: se dice en la consola (con «Shader Error», lo vigila el e2e) y se queda el póster.
  const onShader = (log: string) => { stage.dataset.fail = 'shader'; console.error(`cafecito 3D: Shader Error; se queda el póster\n${log}`); };
  try {
    scene = typeof canvas.transferControlToOffscreen === 'function'
      ? await workerDriver(canvas, small, canvas.clientWidth, canvas.clientHeight, lost, onShader)
      : await pageDriver(canvas, small, canvas.clientWidth, canvas.clientHeight, onShader);
  } catch { scene = null; }
  if (!scene) { canvas.remove(); hero.classList.add('cr-flat'); return; }
  if (reduce.matches) { scene.dispose(); canvas.remove(); return; }
  const sc = scene;

  let visible = true, raf = 0, busy = false, again = false, envDone = false;
  // Medidas del tramo fijo (se recalculan al cambiar de tamaño); por cuadro solo se lee la posición de la celda.
  const cell = stage.parentElement!;
  let sticky = false, stickyTop = 0, travel = 0;
  const measure = () => {
    const cs = getComputedStyle(stage);
    sticky = cs.position === 'sticky';
    stickyTop = parseFloat(cs.top) || 0;
    travel = cell.offsetHeight - stage.offsetHeight;
  };
  const progress = () => {
    if (sticky && travel > 0) return pinProgress(cell.getBoundingClientRect().top, scrollY, travel, stickyTop);
    const r = hero.getBoundingClientRect();
    return scrollProgress(r.top, r.height);
  };

  // Un cuadro a la vez: si llega scroll mientras el worker dibuja, se pide otro al terminar.
  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden || stopped) return;
    if (busy) { again = true; return; }
    const p = progress();
    stage.dataset.pour = p.toFixed(2);
    busy = true;
    sc.draw(p, now, (more) => { busy = false; if (more || again) { again = false; kick(); } });
  };
  function kick() { if (!raf && visible && !document.hidden && !stopped) raf = requestAnimationFrame(frame); }
  const onVis = () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else kick(); };
  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) kick();
  });
  const ro = new ResizeObserver(() => { measure(); sc.resize(canvas.clientWidth, canvas.clientHeight, devicePixelRatio); kick(); });

  // Entorno de estudio con la primera interacción (o a los 8 s): la carga queda libre.
  const envEvents = ['scroll', 'pointerdown', 'keydown'] as const;
  const env = () => {
    if (envDone || stopped) return;
    envDone = true;
    envEvents.forEach((n) => removeEventListener(n, env));
    clearTimeout(envTimer);
    sc.studio(() => { if (!stopped) kick(); });
  };
  const envTimer = window.setTimeout(env, 8000);

  function stop() {
    if (stopped) return;
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(envTimer);
    io.disconnect();
    ro.disconnect();
    removeEventListener('scroll', kick);
    removeEventListener('resize', kick);
    envEvents.forEach((n) => removeEventListener(n, env));
    document.removeEventListener('visibilitychange', onVis);
    reduce.removeEventListener('change', onReduce);
    removeEventListener('pagehide', stop);
    stage.classList.remove('is-3d');
    delete stage.dataset.pour;
    sc.dispose();
    canvas.remove();
  }
  function onReduce() { if (reduce.matches) stop(); }

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick, { passive: true });
  envEvents.forEach((n) => addEventListener(n, env, { passive: true }));
  document.addEventListener('visibilitychange', onVis);
  reduce.addEventListener('change', onReduce);
  addEventListener('pagehide', stop);
  canvas.addEventListener('webglcontextlost', stop); // en la página (respaldo); en el worker avisa con 'lost'
  io.observe(hero);
  ro.observe(canvas);
  ro.observe(cell);

  measure();
  await idlePause(); // el primer cuadro en su propio momento ocioso
  if (stopped) return;
  const p0 = progress();
  stage.dataset.pour = p0.toFixed(2);
  busy = true;
  sc.draw(p0, performance.now(), () => {
    busy = false;
    // Un cuadro después del primer dibujo, el canvas se funde sobre el póster.
    requestAnimationFrame(() => { if (!stopped) stage.classList.add('is-3d'); });
    kick();
  });
}
