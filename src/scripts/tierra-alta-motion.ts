/**
 * Movimiento de «Tierra Alta» (sitio de muestra). Va en el chunk de tierra-alta.ts, que es chico;
 * lo pesado (three.js) es un chunk aparte que solo se pide después de `load` y de un momento ocioso.
 *
 * - Hero: jarrón que sube y gira en el torno con el scroll (canvas encima de la ilustración SVG).
 * - Ficha del jarrón: visor 360° que se gira arrastrando o con las flechas.
 * - «Agregar al carrito»: la miniatura vuela al carrito (FLIP con un clon; transform y opacity).
 * - Textiles: el patrón de telar se dibuja con stroke-dashoffset al entrar en pantalla, una vez.
 *
 * Con prefers-reduced-motion o sin WebGL2 no se pide el chunk 3D y queda la ilustración estática.
 * Sin JS todo se ve en su estado final: nada espera a este archivo para mostrarse.
 */
import { dragToAngle, heroProgress, keyStep, riseAt, spinAt, toDegrees } from '../lib/tierra-alta-pot';
import type { PotScene } from '../scene/tierra-alta-pot';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = () => matchMedia('(pointer: coarse)').matches || innerWidth < 768;
const dprCap = () => (mobile() ? 1.5 : 2);

/** Después de `load` y de un momento ocioso, para no competir con el primer render. */
function afterLoadIdle(fn: () => void): void {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 250));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

/** Contexto WebGL2 del canvas real (three.js r187 ya no usa WebGL1); null si no hay. */
function webgl2(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
}

interface Mount { canvas: HTMLCanvasElement; scene: PotScene; teardown: () => void }

/**
 * Crea el canvas, comprueba WebGL2 y baja el chunk de la escena. `onStop` se llama una sola vez
 * al desmontar (pagehide, cambio a reduced-motion o contexto perdido).
 */
async function mount(host: HTMLElement, opts: { mode: 'hero' | 'visor'; background?: string | undefined }, onStop: () => void): Promise<Mount | null> {
  if (reduce.matches) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'ta-canvas';
  const context = webgl2(canvas);
  if (!context) return null;
  host.append(canvas);
  let scene: PotScene;
  try {
    const { createPotScene } = await import('../scene/tierra-alta-pot');
    scene = createPotScene({ canvas, context, dpr: dprCap(), mode: opts.mode, background: opts.background, low: mobile() });
  } catch {
    canvas.remove();
    return null;
  }
  let stopped = false;
  const teardown = () => {
    if (stopped) return;
    stopped = true;
    removeEventListener('pagehide', onHide);
    reduce.removeEventListener('change', onReduce);
    onStop();
    scene.dispose();
    canvas.remove();
  };
  const onHide = (e: PageTransitionEvent) => { if (!e.persisted) teardown(); };
  const onReduce = () => { if (reduce.matches) teardown(); };
  addEventListener('pagehide', onHide);
  reduce.addEventListener('change', onReduce);
  canvas.addEventListener('webglcontextlost', teardown);
  return { canvas, scene, teardown };
}

/** Hero: el scroll sobre el hero levanta el barro y gira el torno. Dibuja solo si cambia el avance. */
function initHero(art: HTMLElement): void {
  const hero = art.closest<HTMLElement>('.hero') ?? art;
  afterLoadIdle(async () => {
    let visible = true, raf = 0, last = -1, bottom = 0;
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) queue(); });
    const ro = new ResizeObserver(() => onResize());
    const stop = () => {
      removeEventListener('scroll', queue);
      document.removeEventListener('visibilitychange', queue);
      io.disconnect();
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      art.classList.remove('is-3d');
      delete art.dataset.p;
    };
    const m = await mount(art, { mode: 'hero' }, stop);
    if (!m) return;
    const measure = () => { bottom = hero.getBoundingClientRect().bottom + scrollY; };
    const frame = () => {
      raf = 0;
      if (!visible || document.hidden) return; // fuera de pantalla o pestaña oculta: en pausa
      const p = heroProgress(scrollY, bottom);
      if (p === last) return;
      last = p;
      m.scene.draw(riseAt(p), spinAt(p));
      art.dataset.p = p.toFixed(3);
    };
    function queue() { if (!raf) raf = requestAnimationFrame(frame); }
    function onResize() { measure(); m!.scene.resize(); last = -1; queue(); }
    measure();
    m.scene.resize();
    frame();
    addEventListener('scroll', queue, { passive: true });
    document.addEventListener('visibilitychange', queue);
    io.observe(art);
    ro.observe(hero);
    // Un cuadro después del primer dibujo: el canvas se funde sobre la ilustración.
    requestAnimationFrame(() => art.classList.add('is-3d'));
  });
}

/** Ficha: visor 360° (role=slider). Arrastre con pointer events y flechas del teclado. */
function initViewer(art: HTMLElement): void {
  const name = art.dataset.name || 'la pieza';
  afterLoadIdle(async () => {
    const wrap = document.createElement('div');
    wrap.className = 'spin360';
    let angle = 0, raf = 0, drag: { id: number; x: number } | null = null;
    const hint = document.createElement('p');
    hint.className = 'spin360__hint';
    hint.textContent = 'Arrastra la pieza o usa las flechas ← → para girarla.';
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      wrap.remove();
      hint.remove();
      art.classList.remove('is-3d');
    };
    art.append(wrap);
    const m = await mount(wrap, { mode: 'visor', background: art.dataset.bg }, stop);
    if (!m) { wrap.remove(); return; }
    const sync = () => {
      const d = toDegrees(angle);
      wrap.setAttribute('aria-valuenow', String(d));
      wrap.setAttribute('aria-valuetext', `Girado ${d} grados`);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!document.hidden) m.scene.draw(1, angle); }); };
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'slider');
    wrap.setAttribute('aria-label', `Vista 360° de ${name}: arrastra o usa las flechas izquierda y derecha para girarla`);
    wrap.setAttribute('aria-valuemin', '0');
    wrap.setAttribute('aria-valuemax', '359');
    sync();
    wrap.addEventListener('pointerdown', (e) => {
      drag = { id: e.pointerId, x: e.clientX };
      wrap.setPointerCapture(e.pointerId);
      wrap.classList.add('is-drag');
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      angle += dragToAngle(e.clientX - drag.x, wrap.clientWidth);
      drag.x = e.clientX;
      sync();
      queue();
    });
    const end = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      wrap.classList.remove('is-drag');
      if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
    };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('keydown', (e) => {
      const step = e.key === 'Home' ? -angle : keyStep(e.key, e.shiftKey);
      if (!step) return;
      e.preventDefault();
      angle += step;
      sync();
      queue();
    });
    new ResizeObserver(() => m.scene.resize()).observe(wrap);
    m.scene.resize();
    art.after(hint);
    requestAnimationFrame(() => art.classList.add('is-3d'));
  });
}

/**
 * «Agregar al carrito»: un clon de la miniatura vuela hasta el contador del carrito (FLIP:
 * posición inicial fija, transform hasta el destino; ~500 ms). El contador se actualiza aparte,
 * con la lógica de siempre; al aterrizar solo da un pulso. Con reduced-motion no hay vuelo.
 */
export function fly(btn: HTMLElement): void {
  if (reduce.matches || !('animate' in Element.prototype)) return;
  const src = btn.closest('article')?.querySelector<SVGElement>('.art svg');
  const badge = document.querySelector<HTMLElement>('.ta-cartlink [data-cart-count]');
  if (!src || !badge) return;
  const a = src.getBoundingClientRect(), b = badge.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const el = document.createElement('div');
  el.className = 'ta-fly';
  el.setAttribute('aria-hidden', 'true');
  const clone = src.cloneNode(true) as SVGElement;
  clone.removeAttribute('role');
  clone.removeAttribute('aria-label');
  el.append(clone);
  Object.assign(el.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(el);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const s = Math.max(0.04, 28 / a.width);
  const anim = el.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.55 - 40}px) scale(${(1 + s) / 2.4})`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.25 },
    ],
    { duration: 500, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
  );
  const done = () => {
    el.remove();
    badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  };
  anim.addEventListener('finish', done, { once: true });
  anim.addEventListener('cancel', () => el.remove(), { once: true });
}

/** Patrón de telar: se dibuja una vez al entrar en pantalla. Sin JS o con reduced-motion ya está completo. */
function initWeave(svg: SVGSVGElement): void {
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  svg.dataset.draw = 'ready';
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    requestAnimationFrame(() => requestAnimationFrame(() => { svg.dataset.draw = 'go'; }));
  }, { threshold: 0.35 });
  io.observe(svg);
  // Si el usuario activa reduced-motion a medio camino, queda el estado final.
  reduce.addEventListener('change', () => { if (reduce.matches) { io.disconnect(); svg.dataset.draw = 'go'; } }, { once: true });
}

export function initMotion(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero-pot]');
  if (hero) initHero(hero);
  const viewer = document.querySelector<HTMLElement>('[data-spin360]');
  if (viewer) initViewer(viewer);
  document.querySelectorAll<SVGSVGElement>('svg.weave').forEach(initWeave);
}
