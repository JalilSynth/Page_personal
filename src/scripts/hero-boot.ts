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
 * Póster (2026-12-15): una foto fija de la escena actual (HeroPoster.astro, scripts/hero-still.mjs);
 * si no carga, vuelve el SVG del <noscript>. Por eso en móvil (pointer: coarse o < 768 px) la
 * escena puede esperar al primer gesto o a un momento ocioso tras ~4 s.
 * En escritorio arranca igual que antes (load + visible + ocioso).
 */
import { BASE_STEP, DAY_STEPS, clampStep, isMax, isMin, speedFactor } from '../lib/time-scale';
import type { FocusId } from '../scene/hero';

/**
 * La foto del póster no cargó: se oculta y entra el SVG de siempre, que vive en el
 * <noscript data-poster-fallback> de al lado (con JS el navegador lo deja como texto sin parsear;
 * su imagen se baja solo en este caso).
 */
export function posterFailed(root: HTMLElement) {
  root.classList.add('is-failed');
  const ns = root.parentElement?.querySelector<HTMLElement>('noscript[data-poster-fallback]');
  if (!ns || ns.nextElementSibling?.matches('[data-poster-svg]')) return;
  ns.insertAdjacentHTML('afterend', ns.textContent ?? '');
}

/** Móvil: la escena 3D espera al primer gesto o a esto (ms) más un momento ocioso. */
export const DEFER_MS = 4000;
export const DEFER_QUERY = '(pointer: coarse), (max-width: 767px)';
/** Preferencia de pausa del visitante (botón del HUD, WCAG 2.2.2). */
export const PAUSE_KEY = 'mrjalil:hero-paused';

interface NavHints { deviceMemory?: number; hardwareConcurrency?: number }
/** Equipo modesto: poca memoria o pocos núcleos (la escena corre con DPR 1). */
export const lowTier = (n: NavHints = navigator as NavHints) => (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4;

const readPaused = () => { try { return localStorage.getItem(PAUSE_KEY) === '1'; } catch { return false; } };
const writePaused = (v: boolean) => { try { if (v) localStorage.setItem(PAUSE_KEY, '1'); else localStorage.removeItem(PAUSE_KEY); } catch { /* sin almacenamiento */ } };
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
  let box: { on: boolean; top: number; fade: [number, number]; run: number; out: number; y0: number } | null = null;
  const layout = () => {
    const on = getComputedStyle(host).getPropertyValue('--hero-on').trim() === '1'; // sin pista con reduced-motion
    const top = header ? header.getBoundingClientRect().height : 0;
    host.style.setProperty('--hdr', `${top}px`);
    // Móvil: el texto (con la franja de evidencia) es más alto que la pantalla; se desvanece solo cuando ya pasó.
    const fade: [number, number] = matchMedia('(max-width: 767px)').matches ? [0.55, 0.95] : [0.15, 0.5];
    return { on, top, fade, run: host.offsetHeight - stage.offsetHeight, out: inner.offsetTop + inner.offsetHeight, y0: host.getBoundingClientRect().top + scrollY };
  };
  const measure = () => {
    raf = 0;
    box ??= layout();
    if (!box.on) return;
    const y = scrollY + box.top - box.y0;
    const p = box.run > 0 ? clamp(y / box.run) : 0;
    const q = clamp(y / box.out);
    const [f0, f1] = box.fade;
    inner.style.opacity = q > f0 ? String(1 - clamp((q - f0) / (f1 - f0))) : '';
    host.classList.toggle('is-away', q > f1);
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

  // Foto de la escena: si no carga (o ya falló antes de este script), vuelve el SVG.
  const posterRoot = host.querySelector<HTMLElement>('[data-poster]');
  const posterImg = posterRoot?.querySelector<HTMLImageElement>('[data-poster-img]');
  if (posterRoot && posterImg) {
    const fail = () => posterFailed(posterRoot);
    if (posterImg.complete && !posterImg.naturalWidth) fail();
    else posterImg.addEventListener('error', fail, { once: true });
  }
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
  let viewOnScroll: ((p: number) => void) | null = null;
  if (!frozen) trackScroll(host, (p) => { progress = p; scene?.setProgress(p); viewOnScroll?.(p); });

  const labels = JSON.parse(canvas.dataset.labels ?? '{}') as Labels;
  // Las lecturas en vivo viven en un <template>: sin escena no hay campos «—» en la página.
  let out: Record<string, HTMLElement> = {};
  const addLive = () => {
    const tpl = host.querySelector<HTMLTemplateElement>('template[data-live-hud]');
    if (tpl) { tpl.replaceWith(tpl.content.cloneNode(true)); }
    out = Object.fromEntries([...host.querySelectorAll<HTMLElement>('[data-r]')].map((e) => [e.dataset.r!, e]));
  };
  const pauseBtn = host.querySelector<HTMLButtonElement>('[data-hero-pause]');
  // Controles de la escena (2026-12-13): velocidad del reloj por pasos y enfoque de cada planeta.
  const ctl = host.querySelector<HTMLDetailsElement>('[data-hero-ctl]');
  const speedOut = host.querySelector<HTMLOutputElement>('[data-speed-out]');
  const speedBtns = [...host.querySelectorAll<HTMLButtonElement>('[data-speed]')];
  const focusSel = host.querySelector<HTMLSelectElement>('[data-focus]');
  const orbitCtl = host.querySelector<HTMLElement>('[data-orbit-ctl]');
  const showOrbit = () => { if (orbitCtl) orbitCtl.hidden = !focusSel?.value; };
  // Mismo criterio que el resto del sitio: punto decimal en inglés y español (México), coma en pt/fr/de/id/ru.
  const comma = ['pt', 'fr', 'de', 'id', 'ru'].includes((document.documentElement.lang || 'en').slice(0, 2));
  const numFmt = { format: (v: number) => { const t = String(Math.round(v * 10) / 10); return comma ? t.replace('.', ',') : t; } };
  let step = BASE_STEP;
  const showSpeed = () => {
    if (speedOut) speedOut.textContent = (speedOut.dataset.fmt ?? '{n}').replace('{n}', numFmt.format(DAY_STEPS[step]!)).replace('{x}', numFmt.format(speedFactor(step)));
    for (const b of speedBtns) b.disabled = Number(b.dataset.speed) < 0 ? isMin(step) : isMax(step);
    host.dataset.step = String(step);
  };
  // Un solo panel abierto a la vez (los dos se abren hacia arriba en el mismo lugar).
  const pops = [...host.querySelectorAll<HTMLDetailsElement>('details.real')];
  for (const d of pops) d.addEventListener('toggle', () => { if (d.open) for (const o of pops) if (o !== d) o.open = false; });
  // «Ver escena» (2026-12-15): esconde todos los cuadros del hero; quedan solo «Mostrar todo» y el menú de la escena.
  const viewBtn = host.querySelector<HTMLButtonElement>('[data-scene-view]');
  const backBtn = host.querySelector<HTMLButtonElement>('[data-scene-back]');
  const setView = (on: boolean, focus = true) => {
    if (host.classList.contains('is-scene') === on) return;
    host.classList.toggle('is-scene', on);
    if (viewBtn) viewBtn.hidden = on;
    if (backBtn) backBtn.hidden = !on;
    for (const d of pops) if (d !== ctl) d.open = false;
    if (focus) (on ? backBtn : viewBtn)?.focus();
  };
  viewBtn?.addEventListener('click', () => setView(true));
  backBtn?.addEventListener('click', () => setView(false));
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !host.classList.contains('is-scene')) return;
    if (ctl?.open) { ctl.open = false; ctl.querySelector('summary')?.focus(); } else setView(false);
  });
  // Al bajar por la página los cuadros vuelven: el resto del sitio no se queda sin su texto.
  viewOnScroll = (p) => { if (p > 0.1) setView(false, false); };
  // Botón de cerrar dentro de cada panel (2026-12-15): «Ocultar controles» y «Cerrar» de «¿Qué es real aquí?».
  // Cierra el panel sin buscar el botón que lo abrió; el foco vuelve a él.
  for (const b of host.querySelectorAll<HTMLButtonElement>('[data-pop-close]')) b.addEventListener('click', () => {
    const d = b.closest('details');
    if (!d) return;
    d.open = false;
    d.querySelector('summary')?.focus();
  });
  let paused = readPaused();
  const showPause = () => {
    if (!pauseBtn) return;
    pauseBtn.textContent = paused ? pauseBtn.dataset.play! : pauseBtn.dataset.pause!;
    pauseBtn.dataset.state = paused ? 'paused' : 'running';
    host.classList.toggle('is-paused', paused);
  };
  const lang = document.documentElement.lang || 'en';
  const nf = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const still = new URLSearchParams(location.search).has('still');

  const go = () => {
    const context = webgl2(canvas);
    if (!context) return; // sin WebGL2: se queda el póster (y su vista de los 8 planetas)
    addLive();
    import('../scene/hero')
      .then(({ mountHero }) => {
        const hero = mountHero({
          canvas,
          context,
          host,
          start,
          still: still || frozen,
          frozen,
          low: lowTier(),
          paused: paused && !frozen,
          names: labels.planets,
          onReady: () => {
            host.classList.add('is-live');
            if (pauseBtn && !frozen) { showPause(); pauseBtn.hidden = false; }
            if (ctl && !frozen) { showSpeed(); ctl.hidden = false; }
            if (viewBtn && !frozen) viewBtn.hidden = false;
          },
          onFocusReset: () => { if (focusSel) focusSel.value = ''; showOrbit(); },
          onLost: () => {
            scene = null;
            if (pauseBtn) pauseBtn.hidden = true;
            if (ctl) ctl.hidden = true;
            setView(false, false);
            if (viewBtn) viewBtn.hidden = true;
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
        for (const b of speedBtns) b.addEventListener('click', () => {
          step = clampStep(step + Number(b.dataset.speed));
          hero.setSpeed(speedFactor(step));
          showSpeed();
        });
        host.querySelector('[data-speed-reset]')?.addEventListener('click', () => {
          step = BASE_STEP;
          hero.setSpeed(1);
          showSpeed();
        });
        focusSel?.addEventListener('change', () => { hero.setFocus((focusSel.value || null) as FocusId | null); showOrbit(); });
        // Botones de órbita: un paso de ~20° en azimut o ~14° en elevación.
        for (const b of host.querySelectorAll<HTMLButtonElement>('[data-orbit]')) b.addEventListener('click', () => {
          const [y, p] = b.dataset.orbit!.split(',').map(Number) as [number, number];
          hero.orbitBy(y * 0.35, p * 0.25);
        });
        pauseBtn?.addEventListener('click', () => {
          paused = !paused;
          writePaused(paused);
          hero.setPaused(paused);
          showPause();
        });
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
