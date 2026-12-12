/**
 * Arranque del hero 3D. Es lo único del hero que va en el JS inicial: decide
 * si vale la pena bajar el chunk de three.js y, si algo falla, deja el póster.
 *
 * Carga la escena solo si hay WebGL2 y el hero está a la vista. Con
 * prefers-reduced-motion la escena se monta congelada (un cuadro, sin animación
 * ni alejamiento), para que se vea con el estilo actual y no el póster; espera a `load` y a un momento ocioso para no competir con
 * el primer render.
 *
 * También lleva el avance del scroll sobre el hero (p, 0–1) para el
 * alejamiento de la cámara, el desvanecido del texto y, sin WebGL,
 * el cambio del póster a la vista de los 8 planetas. El espacio de scroll lo
 * reserva el CSS desde el primer render; si no lo hay (reduced-motion), no hace nada.
 *
 * Póster calculado (2026-12-12): antes que nada dibuja en 2D el primer cuadro de la escena
 * (src/scripts/hero-poster.ts, sin three.js). Por eso en móvil (pointer: coarse o < 768 px) la
 * escena puede esperar al primer gesto o a un momento ocioso tras ~4 s sin que se note el cambio.
 * En escritorio arranca igual que antes (load + visible + ocioso).
 */
import { drawPoster, posterFailed } from './hero-poster';

/** Móvil: la escena 3D espera al primer gesto o a esto (ms) más un momento ocioso. */
export const DEFER_MS = 4000;
export const DEFER_QUERY = '(pointer: coarse), (max-width: 767px)';
interface Labels {
  idle: string;
  waiting: string;
  events: Record<string, string>;
  planets: Record<string, string>;
}

/**
 * Avance del scroll: p sobre la pista de la escena pegada; q sobre la salida del texto.
 * Escribe `opacity` directo en los pocos elementos que la usan (no variables CSS en
 * el hero: invalidarían el estilo de todo el póster SVG en cada frame). El valor de p
 * queda en data-p para las pruebas. Lo medido del layout se cachea hasta un resize.
 */
function trackScroll(host: HTMLElement, onP: (p: number) => void): void {
  const stage = host.querySelector<HTMLElement>('.hero__stage');
  const inner = host.querySelector<HTMLElement>('.hero__inner');
  const header = document.querySelector<HTMLElement>('header.top');
  const poster = host.querySelector<SVGElement>('[data-poster]');
  const all = [...host.querySelectorAll<SVGElement>('.poster--all')];
  if (!stage || !inner) return;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  let raf = 0;
  let last = -1;
  let box: { on: boolean; top: number; run: number; out: number; y0: number } | null = null;
  const layout = () => {
    const on = getComputedStyle(host).getPropertyValue('--hero-on').trim() === '1'; // sin pista con reduced-motion
    const top = header ? header.getBoundingClientRect().height : 0;
    host.style.setProperty('--hdr', `${top}px`);
    return { on, top, run: host.offsetHeight - stage.offsetHeight, out: inner.offsetTop + inner.offsetHeight, y0: host.getBoundingClientRect().top + scrollY };
  };
  const measure = () => {
    raf = 0;
    box ??= layout();
    if (!box.on) return;
    const y = scrollY + box.top - box.y0;
    const p = box.run > 0 ? clamp(y / box.run) : 0;
    const q = clamp(y / box.out);
    inner.style.opacity = q > 0.15 ? String(1 - clamp((q - 0.15) / 0.35)) : '';
    host.classList.toggle('is-away', q > 0.5);
    // En reposo el canvas mide solo su marco inicial; al alejarse crece a toda la escena.
    host.classList.toggle('is-far', y > 0);
    // Sin WebGL: el póster pasa a la vista de los 8 planetas con el mismo scroll.
    const live = host.classList.contains('is-live');
    const k = live ? 0 : clamp((p - 0.3) * 4);
    if (poster) poster.style.opacity = live || !k ? '' : String(1 - k);
    for (const a of all) a.style.opacity = live || !k ? '' : String(k);
    if (p === last) return;
    last = p;
    host.dataset.p = p.toFixed(4);
    onP(p);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(measure); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { box = null; queue(); }, { passive: true });
  new ResizeObserver(() => { box = null; queue(); }).observe(host);
  measure();
}

/**
 * Contexto WebGL2 del canvas real, con los mismos atributos que usa three.js:
 * se crea una sola vez (sin canvas de prueba) y se le pasa a la escena.
 */
const webgl2 = (canvas: HTMLCanvasElement) => {
  try {
    return canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  } catch {
    return null;
  }
};

export function bootHero(): void {
  const host = document.querySelector<HTMLElement>('[data-hero]');
  const canvas = host?.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  if (!host || !canvas) return;
  const frozen = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (frozen) host.classList.add('is-frozen');
  const start = new Date(host.dataset.start ?? Date.now());

  // Póster calculado: primero, para que salga en el primer render o justo después.
  const posterRoot = host.querySelector<HTMLElement>('[data-poster]');
  if (posterRoot) {
    try {
      if (!drawPoster({ host, sceneCanvas: canvas, root: posterRoot, start })) posterFailed(posterRoot);
    } catch {
      posterFailed(posterRoot); // vuelve el SVG
    }
  }
  // El cielo del póster se queda bajo el canvas hasta que la escena tiene el suyo (también en la
  // vista fija: sin él, entre el primer cuadro y el cielo quedaría el fondo liso).
  new MutationObserver((_, mo) => {
    if (canvas.dataset.sky !== 'ready') return;
    host.classList.add('is-sky');
    mo.disconnect();
  }).observe(canvas, { attributes: true, attributeFilter: ['data-sky'] });

  // Móvil: primer gesto o ~4 s + ocioso, lo que pase antes.
  const deferred = !frozen && matchMedia(DEFER_QUERY).matches;
  const wake = deferred
    ? new Promise<void>((done) => {
        const evs = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const;
        let timer = 0;
        const fire = () => {
          for (const e of evs) removeEventListener(e, fire, { capture: true });
          clearTimeout(timer);
          done();
        };
        for (const e of evs) addEventListener(e, fire, { capture: true, passive: true });
        timer = window.setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(fire, { timeout: 2000 }) : fire()), DEFER_MS);
      })
    : null;
  if (deferred) host.dataset.deferred = '1'; // para las pruebas
  let progress = 0;
  let scene: { setProgress(p: number): void } | null = null;
  if (!frozen) trackScroll(host, (p) => { progress = p; scene?.setProgress(p); });

  const labels = JSON.parse(canvas.dataset.labels ?? '{}') as Labels;
  const out = Object.fromEntries([...host.querySelectorAll<HTMLElement>('[data-r]')].map((e) => [e.dataset.r!, e]));
  const lang = document.documentElement.lang || 'en';
  const nf = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const still = new URLSearchParams(location.search).has('still');

  const go = () => {
    const context = webgl2(canvas);
    if (!context) return; // sin WebGL2: se queda el póster (y su vista de los 8 planetas)
    import('../scene/hero')
      .then(({ mountHero }) => {
        const hero = mountHero({
          canvas,
          context,
          host,
          start,
          still: still || frozen,
          frozen,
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

  const idle = () => {
    if (wake) wake.then(go);
    else if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 });
    else setTimeout(go, 200);
  };
  const whenVisible = () => {
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { io.disconnect(); idle(); }
    });
    io.observe(host);
  };
  if (document.readyState === 'complete') whenVisible();
  else addEventListener('load', whenVisible, { once: true });
}
