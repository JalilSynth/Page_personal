/**
 * Movimiento tranquilo de «Clínica Alba» (sitio de muestra). Se carga en su propio chunk y solo después
 * de `load`. Reglas: solo transform, opacity y stroke-dashoffset (nada de layout); IntersectionObserver,
 * oyentes pasivos y rAF; se pausa con la pestaña oculta y los observadores se desconectan al terminar.
 *
 * El estado por defecto del CSS ya es el final (sin JS, o con movimiento reducido, todo se ve completo).
 * Aquí no se agrega ninguna clase para revelar nada: las animaciones se hacen con la Web Animations API
 * (`fill: none`), así que si algo falla, el elemento queda en su estado final y visible.
 */
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animaciones en curso: se pausan si la pestaña se oculta y se reanudan al volver. */
const running = new Set<Animation>();
const onHide: Array<() => void> = [];
const onShow: Array<() => void> = [];
let visibilityBound = false;
function bindVisibility(hide?: () => void, show?: () => void) {
  if (hide) onHide.push(hide);
  if (show) onShow.push(show);
  if (visibilityBound) return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running.forEach((a) => a.pause()); onHide.forEach((f) => f()); }
    else { running.forEach((a) => a.play()); onShow.forEach((f) => f()); }
  });
}
function play(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions, done: () => void) {
  bindVisibility();
  const a = el.animate(keyframes, { fill: 'none', ...options });
  running.add(a);
  if (document.hidden) a.pause();
  const end = () => { running.delete(a); done(); };
  a.addEventListener('finish', end, { once: true });
  a.addEventListener('cancel', end, { once: true });
}

/** Observa los elementos y corre `run` una sola vez por elemento; al terminar todos, desconecta. */
function once(els: Element[], run: (el: Element, i: number) => void) {
  if (!els.length) return;
  let pending = els.length;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      run(e.target, els.indexOf(e.target));
      if (--pending === 0) io.disconnect();
    }
  }, { threshold: 0.35 });
  els.forEach((el) => io.observe(el));
}

/** Bandas de disponibilidad: `.band > i` crece de 0 a su razón (--r) con scaleX, una vez al entrar en vista. */
export function bands(root: ParentNode = document) {
  if (reduce()) return;
  const els = [...root.querySelectorAll<HTMLElement>('.band:not([data-lista])')];
  els.forEach((b) => { b.dataset.lista = '1'; });
  once(els, (b, i) => {
    const fill = b.firstElementChild as HTMLElement | null;
    if (!fill) return;
    const r = Number(getComputedStyle(fill).getPropertyValue('--r')) || 1;
    play(fill, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${r})` }], { duration: 900, delay: Math.min(i, 6) * 60, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'backwards' }, () => { (b as HTMLElement).dataset.llena = '1'; });
  });
}

/** Íconos: los trazos [data-draw] se dibujan con stroke-dashoffset (pathLength=1) al entrar en vista, una vez. */
function icons() {
  const els = [...document.querySelectorAll<SVGElement>('.spec__ic svg')].filter((s) => s.querySelector('[data-draw]'));
  once(els, (svg, i) => {
    const paths = [...svg.querySelectorAll<SVGElement>('[data-draw]')];
    let left = paths.length;
    for (const p of paths) {
      play(p, [{ strokeDasharray: '1', strokeDashoffset: 1 }, { strokeDasharray: '1', strokeDashoffset: 0 }], { duration: 1100, delay: Math.min(i, 5) * 80, easing: 'ease-in-out', fill: 'backwards' }, () => {
        if (--left === 0) (svg as SVGElement).dataset.dibujado = '1';
      });
    }
  });
}

/** Recorrido por los espacios: acercamiento muy lento (1.00 → 1.06) ligado al scroll, solo mientras la imagen cruza la pantalla. */
function walk() {
  const media = [...document.querySelectorAll<HTMLElement>('[data-ken]')];
  const target = (m: HTMLElement) => m.firstElementChild as HTMLElement | null;
  if (!media.length) return;
  const visible = new Set<HTMLElement>();
  let raf = 0;
  const frame = () => {
    raf = 0;
    const vh = innerHeight;
    for (const m of visible) {
      const r = m.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const t = target(m);
      if (t) t.style.transform = `translate3d(0, ${((0.5 - p) * 2).toFixed(2)}%, 0) scale(${(1 + 0.06 * p).toFixed(4)})`;
    }
  };
  const ask = () => { if (!raf && !document.hidden && visible.size) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target as HTMLElement) : visible.delete(e.target as HTMLElement);
    ask();
  }, { rootMargin: '10% 0px' });
  media.forEach((m) => io.observe(m));
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  bindVisibility(() => { if (raf) { cancelAnimationFrame(raf); raf = 0; } }, ask);
  addEventListener('pagehide', () => { io.disconnect(); removeEventListener('scroll', ask); removeEventListener('resize', ask); }, { once: true });
}

/** Portada: íconos y recorrido. La agenda llama a `bands()` cuando dibuja los días. */
export function initMotion() {
  if (reduce()) return;
  icons();
  walk();
  bands();
}
