/**
 * Arranque del hero 3D. Es lo único del hero que va en el JS inicial: decide
 * si vale la pena bajar el chunk de three.js y, si algo falla, deja el póster.
 *
 * Carga la escena solo si hay WebGL2, no hay prefers-reduced-motion y el hero
 * está a la vista; espera a `load` y a un momento ocioso para no competir con
 * el primer render.
 *
 * También lleva el avance del scroll sobre el hero (--hero-p, 0–1) para el
 * alejamiento de la cámara, el desvanecido del texto (--hero-q) y, sin WebGL,
 * el cambio del póster a la vista de los 8 planetas. El espacio de scroll lo
 * reserva el CSS desde el primer render; si no lo hay (reduced-motion), no hace nada.
 */
interface Labels {
  idle: string;
  waiting: string;
  events: Record<string, string>;
  planets: Record<string, string>;
}

/** Avance del scroll: p sobre la pista de la escena pegada; q sobre la salida del texto. */
function trackScroll(host: HTMLElement, onP: (p: number) => void): void {
  const stage = host.querySelector<HTMLElement>('.hero__stage');
  const inner = host.querySelector<HTMLElement>('.hero__inner');
  const header = document.querySelector<HTMLElement>('header.top');
  if (!stage || !inner) return;
  let raf = 0;
  let last = -1;
  const measure = () => {
    raf = 0;
    if (getComputedStyle(host).getPropertyValue('--hero-on').trim() !== '1') return; // sin pista (reduced-motion)
    const top = header ? header.getBoundingClientRect().height : 0;
    host.style.setProperty('--hdr', `${top}px`);
    const r = host.getBoundingClientRect();
    const run = r.height - stage.offsetHeight;
    const y = top - r.top;
    const p = run > 0 ? Math.min(1, Math.max(0, y / run)) : 0;
    const q = Math.min(1, Math.max(0, y / (inner.offsetTop + inner.offsetHeight)));
    host.style.setProperty('--hero-q', q.toFixed(3));
    host.classList.toggle('is-away', q > 0.5);
    if (p === last) return;
    last = p;
    host.style.setProperty('--hero-p', p.toFixed(4));
    onP(p);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(measure); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  measure();
}

const hasWebGL2 = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

export function bootHero(): void {
  const host = document.querySelector<HTMLElement>('[data-hero]');
  const canvas = host?.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  if (!host || !canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let progress = 0;
  let scene: { setProgress(p: number): void } | null = null;
  trackScroll(host, (p) => { progress = p; scene?.setProgress(p); });
  if (!hasWebGL2()) return;

  const labels = JSON.parse(canvas.dataset.labels ?? '{}') as Labels;
  const out = Object.fromEntries([...host.querySelectorAll<HTMLElement>('[data-r]')].map((e) => [e.dataset.r!, e]));
  const lang = document.documentElement.lang || 'en';
  const nf = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const start = new Date(host.dataset.start ?? Date.now());
  const still = new URLSearchParams(location.search).has('still');

  const go = () => {
    import('../scene/hero')
      .then(({ mountHero }) => {
        const hero = mountHero({
          canvas,
          host,
          start,
          still,
          names: labels.planets,
          onReady: () => host.classList.add('is-live'),
          onLost: () => {
            scene = null;
            host.classList.remove('is-live');
            hero.destroy();
          },
          onReadout: (r) => {
            const set = (k: string, v: string) => { const e = out[k]; if (e && e.textContent !== v) e.textContent = v; };
            set('date', r.date.toISOString().slice(0, 10)); // mismo formato que el póster
            set('bodies', String(r.bodies));
            set('nearest', r.nearest == null ? labels.idle : `${nf.format(r.nearest)} u`);
            set('speed', r.speed == null ? '—' : `${nf.format(r.speed)} u/s`);
            set('event', r.lastEvent ? (labels.events[r.lastEvent] ?? r.lastEvent) : labels.waiting);
          },
        });
        scene = hero;
        if (progress > 0) hero.setProgress(progress);
        if (import.meta.env.DEV) (window as unknown as { __hero: typeof hero }).__hero = hero;
      })
      .catch(() => host.classList.remove('is-live')); // el póster se queda
  };

  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 200));
  const whenVisible = () => {
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { io.disconnect(); idle(); }
    });
    io.observe(host);
  };
  if (document.readyState === 'complete') whenVisible();
  else addEventListener('load', whenVisible, { once: true });
}
