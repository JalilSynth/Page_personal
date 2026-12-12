/**
 * Movimiento de «Grupo Basalto» (sitio de muestra). Chunk perezoso: el script principal lo importa
 * dinámicamente después de `load` y de un momento ocioso, y solo si no hay prefers-reduced-motion.
 *  1. «El edificio se levanta»: escena 3D (otro chunk, src/scene/grupo-basalto-obra.ts) que arma el edificio
 *     nivel por nivel con el scroll, encima del póster SVG del edificio terminado. Respaldo fijo (el póster)
 *     solo sin WebGL2, con ≤ 2 GB o con Save-Data; con movimiento reducido este chunk ni se pide.
 *  2. Contadores de cifras: cuentan una sola vez al entrar en vista; el valor final ya está en el HTML.
 *  3. FLIP del portafolio: mide, aplica la transformación inversa y anima hasta la identidad.
 * Sin JS, con reduced-motion o con scripting apagado, la página se ve en su estado final.
 */
import { countAt, flipDelta, formatCount, parseCount, scrollProgress, stageName, type Box } from '../lib/grupo-basalto-motion';
import { approach, wants3d } from '../lib/grupo-basalto-obra';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cleanups: Array<() => void> = [];
let ended = false;

/** Contexto WebGL2 del canvas real (three.js r187 ya no usa WebGL1); null si no hay. */
function webgl2(canvas: HTMLCanvasElement, antialias: boolean): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', { alpha: false, antialias, depth: true, stencil: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
}

/**
 * Obra 3D. `data-render` dice qué se ve (3d / static); `data-build-progress` (0..1) y `data-stage`
 * (terreno / estructura / acabados) siguen al scroll mientras la escena está montada. En el respaldo fijo
 * quedan en 1 y sin etapa, igual que el HTML: el póster ya es el edificio terminado.
 */
async function initBuild() {
  const sec = document.querySelector<HTMLElement>('[data-build]');
  const fig = sec?.querySelector<HTMLElement>('.build__fig');
  if (!sec || !fig) return;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const caps = { reduced: reduced.matches, deviceMemory: nav.deviceMemory, saveData: nav.connection?.saveData };
  const small = matchMedia('(max-width: 48rem)').matches;
  const canvas = document.createElement('canvas');
  // Primero lo barato (memoria, Save-Data); el contexto WebGL2 solo se crea si hace falta.
  const context = wants3d({ ...caps, webgl2: true }) ? webgl2(canvas, !small) : null;
  if (!wants3d({ ...caps, webgl2: !!context }) || !context) { sec.dataset.render = 'static'; return; }

  canvas.className = 'build__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  fig.append(canvas);
  let scene: import('../scene/grupo-basalto-obra').ObraScene;
  try {
    const { createObraScene } = await import('../scene/grupo-basalto-obra');
    scene = createObraScene({ canvas, context, small });
    await scene.ready;
  } catch {
    canvas.remove();
    sec.dataset.render = 'static';
    return;
  }
  if (ended) { scene.dispose(); canvas.remove(); return; }
  sec.dataset.render = '3d';

  let visible = false, raf = 0, target = -1, shown = -1, prev = 0, stopped = false;
  const measure = () => { const r = sec.getBoundingClientRect(); return scrollProgress(r.top, r.height, innerHeight); };
  const write = (p: number) => { sec.dataset.buildProgress = p.toFixed(2); sec.dataset.stage = stageName(p); };
  // Dibuja solo si cambió el avance; mientras el valor mostrado alcanza al del scroll (suavizado de ~0.5 s)
  // sigue pidiendo cuadros, y se detiene al llegar. Así la pluma gira y la cámara rodea sin saltos.
  const frame = (now: number) => {
    raf = 0;
    if (stopped || !visible || document.hidden) return;
    const t = measure();
    if (t !== target) { target = t; write(t); }
    const next = shown < 0 ? target : approach(shown, target, now - prev);
    prev = now;
    if (next !== shown) {
      shown = next;
      scene.draw(shown);
      if (!fig.classList.contains('is-3d')) requestAnimationFrame(() => fig.classList.add('is-3d')); // un cuadro después del primer dibujo
    }
    if (shown !== target) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && visible && !document.hidden && !stopped) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
  const redraw = () => { if (shown >= 0 && visible && !document.hidden) scene.draw(shown); };

  const io = new IntersectionObserver((entries) => { visible = entries[entries.length - 1]!.isIntersecting; kick(); }, { rootMargin: '200px 0px' });
  const ro = new ResizeObserver(() => { scene.resize(); redraw(); });
  const onVis = () => kick();
  // El estudio (PMREM) entra con la primera interacción o a los 8 s, para no competir con la carga.
  const firstUse = ['scroll', 'pointerdown', 'keydown'] as const;
  let envTimer = 0;
  const goStudio = () => {
    firstUse.forEach((e) => removeEventListener(e, goStudio));
    clearTimeout(envTimer);
    if (!stopped) void scene.studio().then(() => { if (!stopped) redraw(); });
  };
  const teardown = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener('scroll', kick);
    removeEventListener('resize', kick);
    document.removeEventListener('visibilitychange', onVis);
    firstUse.forEach((e) => removeEventListener(e, goStudio));
    clearTimeout(envTimer);
    scene.dispose();
    canvas.remove();
    fig.classList.remove('is-3d');
    sec.dataset.buildProgress = '1';
    sec.dataset.render = 'static';
    delete sec.dataset.stage;
  };

  scene.resize();
  write((target = measure()));
  io.observe(sec);
  ro.observe(fig);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  firstUse.forEach((e) => addEventListener(e, goStudio, { passive: true }));
  envTimer = window.setTimeout(goStudio, 8000);
  canvas.addEventListener('webglcontextlost', teardown, { once: true });
  cleanups.push(teardown);
}

function initCounters() {
  const nums = [...document.querySelectorAll<HTMLElement>('.stats [data-count]')]; // solo los contadores: el portafolio usa [data-count] para «Mostrando n de m»
  if (!nums.length) return;
  const items = nums.map((el) => ({ el, text: el.textContent ?? '', final: parseCount(el.textContent ?? '') })).filter((i) => Number.isFinite(i.final));
  const DUR = 1400;
  let raf = 0;
  const finish = () => { for (const i of items) i.el.textContent = i.text; };
  const run = () => {
    let elapsed = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      // Si la pestaña estuvo oculta el tiempo no corre: se acota cada paso y la cuenta se «pausa».
      elapsed += Math.min(now - prev, 50);
      prev = now;
      if (reduced.matches || elapsed >= DUR) { finish(); return; }
      for (const i of items) i.el.textContent = formatCount(countAt(i.final, elapsed / DUR));
      raf = requestAnimationFrame(tick);
    };
    for (const i of items) i.el.textContent = '0';
    raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect(); // una sola vez
    run();
  }, { threshold: 0.4 });
  io.observe(nums[0]!.closest('.stats') ?? nums[0]!);
  cleanups.push(() => { io.disconnect(); cancelAnimationFrame(raf); finish(); });
}

/** FLIP, paso 1 (First): posiciones actuales de las tarjetas visibles. Cancela animaciones en curso para medir limpio. */
export function flipMeasure(items: HTMLElement[]): Map<HTMLElement, Box> {
  const m = new Map<HTMLElement, Box>();
  for (const el of items) {
    el.getAnimations().forEach((a) => a.cancel());
    const r = el.getBoundingClientRect();
    m.set(el, { left: r.left, top: r.top, width: r.width, height: r.height });
  }
  return m;
}

/** FLIP, pasos 2-4 (Last, Invert, Play): devuelve cuántas tarjetas se desplazaron. Las nuevas solo aparecen con opacity. */
export function flipPlay(items: HTMLElement[], first: Map<HTMLElement, Box>): number {
  if (reduced.matches || typeof Element.prototype.animate !== 'function') return 0;
  let moved = 0;
  const opts = { duration: 380, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };
  for (const el of items) {
    const was = first.get(el);
    if (!was) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); continue; }
    const r = el.getBoundingClientRect();
    const d = flipDelta(was, { left: r.left, top: r.top, width: r.width, height: r.height });
    if (!d) continue;
    el.animate([{ transform: `translate(${d.dx}px, ${d.dy}px)` }, { transform: 'translate(0, 0)' }], opts);
    moved++;
  }
  return moved;
}

const end = () => { ended = true; cleanups.splice(0).forEach((c) => c()); };

export function start() {
  void initBuild();
  initCounters();
  reduced.addEventListener('change', () => { if (reduced.matches) { end(); document.body.dataset.motion = 'off'; } });
  addEventListener('pagehide', end, { once: true });
}
