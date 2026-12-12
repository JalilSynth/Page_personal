/**
 * Gráfica 3D de «Rivera & Ochoa» (sitio de muestra): decide entre la maqueta 3D y el respaldo fijo y carga la
 * escena (three.js) en un chunk aparte, después de `load` y de un momento ocioso.
 *
 * - Hero: el póster SVG del estado final es lo primero que se pinta (LCP ligero). El canvas se crea con el primer
 *   gesto o a los 4 s de la carga (alPrimerGesto) y se funde encima cuando ya dibujó su primer cuadro (`is-3d`);
 *   las barras suben con el scroll y la cámara gira despacio. El avance queda en `data-progress` del contenedor.
 * - Calculadora: la gráfica 2D de cada resultado sigue funcionando (y es el respaldo); si hay 3D, la escena se
 *   monta sobre la pista al primer cálculo y cambia de altura con una transición corta en cada recálculo.
 *
 * Respaldo fijo (no se pide el chunk): prefers-reduced-motion, sin WebGL2, Save-Data o deviceMemory ≤ 2. No se
 * mira hardwareConcurrency ni deviceMemory 4: muchos teléfonos buenos reportan valores redondeados. En pantallas
 * chicas la escena baja de calidad (DPR ≤ 1.5, sin antialias) en vez de quitarse.
 * Pausa fuera de pantalla y con la pestaña oculta; libera todo en pagehide, al cambiar a movimiento reducido o si
 * se pierde el contexto WebGL.
 */
import { avanceHero } from '../lib/rivera-ochoa-chart';
import type { CalcChart, HeroChart } from '../scene/rivera-ochoa-chart';

type Escena = typeof import('../scene/rivera-ochoa-chart');

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const small = () => matchMedia('(max-width: 48rem)').matches;

/** ¿Se puede pedir el chunk 3D? */
export function puede3d(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (reduce.matches) return false;
  if ((nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true) return false;
  return 'WebGL2RenderingContext' in window;
}

function afterLoadIdle(fn: () => void): void {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 250));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

/** Canvas con contexto WebGL2 (three.js r187 ya no usa WebGL1); null si no hay. */
function lienzo(className: string): { canvas: HTMLCanvasElement; context: WebGL2RenderingContext } | null {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  try {
    const context = canvas.getContext('webgl2', { alpha: true, antialias: !small(), depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    return context ? { canvas, context } : null;
  } catch {
    return null;
  }
}

/** Desmontaje común: una sola vez, en pagehide (sin bfcache), al pasar a movimiento reducido o al perder el contexto. */
function alDesmontar(canvas: HTMLCanvasElement, fn: () => void): () => void {
  let done = false;
  const stop = () => {
    if (done) return;
    done = true;
    removeEventListener('pagehide', onHide);
    reduce.removeEventListener('change', onReduce);
    fn();
  };
  const onHide = (e: PageTransitionEvent) => { if (!e.persisted) stop(); };
  const onReduce = () => { if (reduce.matches) stop(); };
  addEventListener('pagehide', onHide);
  reduce.addEventListener('change', onReduce);
  canvas.addEventListener('webglcontextlost', stop);
  return stop;
}

/* ---- Hero: maqueta que sube con el scroll ---- */
async function hero(art: HTMLElement, mod: Escena): Promise<void> {
  const host = art.closest<HTMLElement>('.hero') ?? art;
  const c = lienzo('ro-canvas');
  if (!c) return;
  art.append(c.canvas);
  let chart: HeroChart;
  try {
    chart = mod.createHeroChart({ canvas: c.canvas, context: c.context, small: small() });
  } catch {
    c.canvas.remove();
    return;
  }
  let visible = true, raf = 0, last = -1, bottom = 0;
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) queue(); });
  const ro = new ResizeObserver(() => { measure(); chart.resize(); last = -1; queue(); });
  alDesmontar(c.canvas, () => {
    removeEventListener('scroll', queue);
    document.removeEventListener('visibilitychange', queue);
    io.disconnect();
    ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    art.classList.remove('is-3d');
    delete art.dataset.progress;
    chart.dispose();
    c.canvas.remove();
  });
  const measure = () => { bottom = host.getBoundingClientRect().bottom + scrollY; };
  const frame = (force = false) => {
    raf = 0;
    if (!force && (!visible || document.hidden)) return; // fuera de pantalla o pestaña oculta: en pausa
    const p = avanceHero(scrollY, bottom);
    if (p === last) return;
    if (!chart.draw(p)) return;
    last = p;
    art.dataset.progress = p.toFixed(3);
  };
  function queue() { if (!raf) raf = requestAnimationFrame(() => frame()); }
  measure();
  await chart.ready();
  if (!c.canvas.isConnected) return; // se desmontó mientras compilaba
  chart.resize();
  frame(true); // el primer cuadro siempre (en móvil la maqueta puede quedar justo bajo el pliegue)
  addEventListener('scroll', queue, { passive: true });
  document.addEventListener('visibilitychange', queue);
  io.observe(art);
  ro.observe(host);
  // Un cuadro después del primer dibujo: el canvas se funde sobre el póster.
  requestAnimationFrame(() => { if (c.canvas.isConnected) art.classList.add('is-3d'); });
}

/* ---- Calculadora: barras 3D sobre la pista de cada gráfica ---- */
interface BarsDetail { ratios: number[]; first: boolean }

function calc(fig: HTMLElement, mod: Escena): void {
  const plot = fig.querySelector<HTMLElement>('.bars__plot');
  const tracks = plot ? [...plot.querySelectorAll<HTMLElement>('.bars__track')] : [];
  if (!plot || tracks.length !== 3) return;
  // Barra(s) en el acento: las que ya van en bronce en la gráfica 2D.
  const acento = tracks.flatMap((t, i) => (t.querySelector('.bars__fill--b') ? [i] : []));
  let chart: CalcChart | null = null;
  let c: ReturnType<typeof lienzo> = null;
  let ro: ResizeObserver | null = null;
  let failed = false;

  /** Pone el lienzo justo sobre las pistas (entre los valores y las etiquetas) y mide las columnas. */
  const place = () => {
    if (!c) return null;
    const pr = plot.getBoundingClientRect();
    const t0 = tracks[0]!.getBoundingClientRect();
    if (!pr.width || !t0.height) return null;
    c.canvas.style.top = `${t0.top - pr.top}px`;
    c.canvas.style.height = `${t0.height}px`;
    return { centers: tracks.map((t) => { const r = t.getBoundingClientRect(); return r.left + r.width / 2 - pr.left; }), width: t0.width, height: t0.height };
  };

  const mount = async (d: BarsDetail) => {
    c = lienzo('bars__canvas');
    if (!c) { failed = true; return; }
    plot.append(c.canvas);
    try {
      chart = mod.createCalcChart({ canvas: c.canvas, context: c.context, small: small(), acento, cols: place });
    } catch {
      c.canvas.remove();
      failed = true;
      return;
    }
    const cv = c.canvas;
    ro = new ResizeObserver(() => chart?.resize());
    ro.observe(plot);
    alDesmontar(cv, () => {
      ro?.disconnect();
      fig.removeEventListener('ro:bars', onBars);
      fig.classList.remove('is-3d');
      chart?.dispose();
      chart = null;
      failed = true;
      cv.remove();
    });
    place();
    await chart.ready();
    chart?.set(d.ratios, true);
    requestAnimationFrame(() => { if (cv.isConnected) fig.classList.add('is-3d'); });
  };

  let pending: Promise<void> | null = null;
  function onBars(e: Event) {
    const d = (e as CustomEvent<BarsDetail>).detail;
    if (failed) return;
    if (chart) { place(); chart.set(d.ratios, d.first); return; }
    if (!pending) pending = mount(d);
    else void pending.then(() => chart?.set(d.ratios, false));
  }
  fig.addEventListener('ro:bars', onBars);
  // Si ya se calculó antes de que llegara el chunk, se monta con los valores que hay.
  const ya = fig.dataset.ratios;
  if (ya && !fig.closest('[hidden]')) onBars(new CustomEvent('ro:bars', { detail: { ratios: ya.split(',').map(Number), first: true } }));
}

export function init3d(): void {
  const art = document.querySelector<HTMLElement>('[data-ro-chart]');
  const figs = [...document.querySelectorAll<HTMLElement>('[data-bars]')];
  if ((!art && !figs.length) || !puede3d()) return;
  afterLoadIdle(async () => {
    if (!puede3d()) return;
    let mod: Escena;
    try {
      mod = await import('../scene/rivera-ochoa-chart');
    } catch {
      return; // sin chunk: queda el póster y la gráfica 2D
    }
    if (art) alPrimerGesto(() => { if (puede3d()) void hero(art, mod); });
    figs.forEach((f) => calc(f, mod));
  });
}

/**
 * El contexto WebGL del hero se crea con el primer gesto (scroll, rueda, toque o tecla) o, si no llega, a los 4 s de
 * la carga. Crear el contexto, subir el póster y dibujar los primeros cuadros es trabajo de GPU que en equipos sin
 * GPU real (o muy modestos) puede congelar la página cientos de milisegundos; así no cae durante la carga. El
 * póster ya muestra la maqueta terminada y las barras solo se mueven con el scroll.
 */
const GESTOS = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'] as const;
const ESPERA_HERO_MS = 4000;
function alPrimerGesto(fn: () => void): void {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    clearTimeout(t);
    GESTOS.forEach((e) => removeEventListener(e, go));
    fn();
  };
  GESTOS.forEach((e) => addEventListener(e, go, { passive: true }));
  const t = setTimeout(go, ESPERA_HERO_MS);
}
