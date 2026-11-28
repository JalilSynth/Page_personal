/**
 * Arranque del hero 3D. Es lo único del hero que va en el JS inicial: decide
 * si vale la pena bajar el chunk de three.js y, si algo falla, deja el póster.
 *
 * Carga la escena solo si hay WebGL2, no hay prefers-reduced-motion y el hero
 * está a la vista; espera a `load` y a un momento ocioso para no competir con
 * el primer render.
 */
interface Labels {
  idle: string;
  waiting: string;
  events: Record<string, string>;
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
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL2()) return;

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
          onReady: () => host.classList.add('is-live'),
          onLost: () => {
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
