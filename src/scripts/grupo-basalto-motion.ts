/**
 * Movimiento de «Grupo Basalto» (sitio de muestra). Chunk perezoso: el script principal lo importa
 * dinámicamente después de `load` y de un momento ocioso, y solo si no hay prefers-reduced-motion.
 * Tres piezas, todas con transform / opacity / stroke-dashoffset (las variables --b-* las lee el CSS):
 *  1. «El edificio se levanta»: el avance del scroll sobre la sección dibuja terreno, estructura y fachada.
 *  2. Contadores de cifras: cuentan una sola vez al entrar en vista; el valor final ya está en el HTML.
 *  3. FLIP del portafolio: mide, aplica la transformación inversa y anima hasta la identidad.
 * Sin JS, con reduced-motion o con scripting apagado, la página se ve en su estado final.
 */
import { countAt, flipDelta, formatCount, parseCount, scrollProgress, stageName, stagesAt, type Box } from '../lib/grupo-basalto-motion';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cleanups: Array<() => void> = [];

function initBuild() {
  const sec = document.querySelector<HTMLElement>('[data-build]');
  const fig = sec?.querySelector<HTMLElement>('.build__fig');
  if (!sec || !fig) return;
  let visible = false;
  let queued = false;
  let last = -1;
  const vars = { terrain: '--b-ter', cols: '--b-col', slabs: '--b-slabs', skin: '--b-skin', glass: '--b-glass', crane: '--b-crane', swing: '--b-swing' } as const;

  const write = (p: number) => {
    const s = stagesAt(p);
    for (const k of Object.keys(vars) as Array<keyof typeof vars>) fig.style.setProperty(vars[k], k === 'swing' ? `${s[k]}deg` : String(Math.round(s[k] * 1000) / 1000));
    sec.dataset.buildProgress = p.toFixed(2);
    sec.dataset.stage = stageName(p);
  };
  const reset = () => {
    for (const v of Object.values(vars)) fig.style.removeProperty(v);
    sec.dataset.buildProgress = '1';
    delete sec.dataset.stage;
  };
  const frame = () => {
    queued = false;
    if (document.hidden) return;
    if (reduced.matches) { reset(); return; }
    const r = sec.getBoundingClientRect();
    const p = scrollProgress(r.top, r.height, innerHeight);
    if (Math.abs(p - last) < 0.002) return;
    last = p;
    write(p);
  };
  const schedule = () => {
    if (queued || !visible || document.hidden) return;
    queued = true;
    requestAnimationFrame(frame);
  };
  const on = () => { addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule, { passive: true }); };
  const off = () => { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); };
  const onVis = () => { if (!document.hidden) schedule(); };

  const io = new IntersectionObserver((entries) => {
    const was = visible;
    visible = entries[entries.length - 1]!.isIntersecting;
    if (visible && !was) { on(); schedule(); }
    if (!visible && was) { off(); frame(); } // deja el estado coherente al salir
  }, { rootMargin: '200px 0px' });
  io.observe(sec);
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => { io.disconnect(); off(); document.removeEventListener('visibilitychange', onVis); reset(); });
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

export function start() {
  initBuild();
  initCounters();
  reduced.addEventListener('change', () => { if (reduced.matches) { cleanups.splice(0).forEach((c) => c()); document.body.dataset.motion = 'off'; } });
  addEventListener('pagehide', () => cleanups.splice(0).forEach((c) => c()), { once: true });
}
