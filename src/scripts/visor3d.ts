/**
 * Visor 3D común de los sitios de muestra: monta el modelo de Blender encima de su captura renderizada.
 * La captura (<img>) se ve siempre primero y se queda si no hay WebGL2, con poca memoria o con ahorro de datos.
 *
 * Marcado: un contenedor con
 *   data-visor3d="/models/<muestra>/v1/<slug>"  ruta del modelo sin extensión
 *   data-name="Torre Sauce"                     para el nombre accesible
 *   data-bg="#e4e2dc"                           color de fondo del lienzo (el de la tarjeta)
 *   data-look="arch|product"                    iluminación
 *   data-home="theta,phi,zoom"                  vista inicial (opcional)
 *
 * Arrastrar gira e inclina (en táctil el arrastre vertical sigue desplazando la página), rueda o pellizco acercan y
 * alejan, y hay botones y teclado (flechas, + −, Inicio). No hay movimiento que el usuario no pida, así que también
 * corre con reduced-motion (sin fundidos, por CSS).
 */
import { ORBIT, atZoomLimit, clampOrbit, describe, keyOrbit, pinchFactor, rotateBy, wheelFactor, zoomBy, type Orbit } from '../lib/tierra-alta-orbit';
import type { Visor } from '../scene/visor3d';

const mobile = () => matchMedia('(pointer: coarse)').matches || innerWidth < 768;
const dprCap = () => (mobile() ? 1.5 : 2);

function afterLoadIdle(fn: () => void): void {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 250));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

function webgl2(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
}

/** Antes de esto no se arranca la GPU (con GPU por software compite con el primer render). */
const GPU_AFTER_MS = 1300;
const lite = () => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || !!n.connection?.saveData;
};

export function parseHome(s: string | undefined): Orbit {
  const [t, p, z] = (s ?? '').split(',').map(Number);
  return Number.isFinite(t) && Number.isFinite(p) && Number.isFinite(z) ? clampOrbit({ theta: t!, phi: p!, zoom: z! }) : { ...ORBIT.home };
}

let uid = 0;

/** Monta el visor en `art`. Devuelve la función que lo desmonta, o null si no se pudo (queda la captura). */
export async function mountVisor(art: HTMLElement): Promise<(() => void) | null> {
  if (lite()) return null;
  const src = art.dataset.visor3d;
  if (!src) return null;
  const name = art.dataset.name || 'la pieza';
  const home = parseHome(art.dataset.home);
  const canvas = document.createElement('canvas');
  canvas.className = 'visor3d__canvas';
  const context = webgl2(canvas);
  if (!context) return null;
  const id = `visor3d-${++uid}`;
  const wrap = document.createElement('div');
  wrap.className = 'visor3d';
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'application');
  wrap.setAttribute('aria-roledescription', 'visor 3D');
  wrap.setAttribute('aria-label', `Modelo 3D de ${name}`);
  const help = document.createElement('p');
  help.className = 'visor3d__hint';
  help.id = `${id}-ayuda`;
  help.textContent = 'Arrastra para girar el modelo; usa la rueda, el pellizco o los botones para acercar y alejar. Con teclado: flechas para girar, + y − para el zoom, Inicio para volver.';
  wrap.setAttribute('aria-describedby', help.id);
  const status = document.createElement('p');
  status.className = 'sr-only';
  status.setAttribute('aria-live', 'polite');
  const bar = document.createElement('div');
  bar.className = 'visor3d__bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Controles del modelo 3D');
  const button = (label: string, text: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'visor3d__btn';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    bar.append(b);
    return b;
  };
  const bIn = button('Acercar', '+'), bOut = button('Alejar', '−'), bHome = button('Restablecer vista', '⟲');
  wrap.append(canvas);
  art.append(wrap, bar);

  let visor: Visor;
  try {
    const { createVisor } = await import('../scene/visor3d');
    visor = await createVisor({ canvas, context, src, dpr: dprCap(), background: art.dataset.bg || '#eeeae3', look: art.dataset.look === 'arch' ? 'arch' : 'product' });
  } catch {
    wrap.remove();
    bar.remove();
    return null;
  }
  let orbit: Orbit = { ...home }, raf = 0, said = 0;
  const draw = () => { raf = 0; if (!document.hidden) visor.draw(orbit); };
  const set = (o: Orbit, announce = false) => {
    orbit = clampOrbit(o);
    if (!raf) raf = requestAnimationFrame(draw);
    art.dataset.orbit = `${orbit.theta.toFixed(3)},${orbit.phi.toFixed(3)},${orbit.zoom.toFixed(3)}`;
    if (announce) { clearTimeout(said); said = window.setTimeout(() => { status.textContent = describe(orbit); }, 250); }
  };

  const pts = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const gap = () => { const [p, q] = [...pts.values()]; return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0; };
  wrap.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    wrap.setPointerCapture(e.pointerId);
    wrap.classList.add('is-drag');
    if (pts.size === 2) pinch = gap();
  });
  wrap.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pts.size >= 2) {
      const g = gap();
      if (pinch && g) set(zoomBy(orbit, pinchFactor(pinch, g)), true);
      pinch = g;
    } else {
      set(rotateBy(orbit, dx, e.pointerType === 'touch' ? 0 : dy, wrap.clientWidth, wrap.clientHeight));
    }
  });
  const end = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) pinch = 0;
    if (!pts.size) { wrap.classList.remove('is-drag'); status.textContent = describe(orbit); }
    if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
  };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);
  wrap.addEventListener('wheel', (e) => {
    const f = wheelFactor(e.deltaY, e.deltaMode);
    if (atZoomLimit(orbit, f)) return;
    e.preventDefault();
    set(zoomBy(orbit, f), true);
  }, { passive: false });
  wrap.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = e.key === 'Home' || e.key === '0' ? { ...home } : keyOrbit(orbit, e.key, e.shiftKey);
    if (!next) return;
    e.preventDefault();
    set(next, true);
  });
  bIn.addEventListener('click', () => set(zoomBy(orbit, 1 / ORBIT.keyZoom), true));
  bOut.addEventListener('click', () => set(zoomBy(orbit, ORBIT.keyZoom), true));
  bHome.addEventListener('click', () => set({ ...home }, true));

  const ro = new ResizeObserver(() => { visor.resize(); set(orbit); });
  ro.observe(wrap);
  const onVis = () => { if (!document.hidden) set(orbit); };
  document.addEventListener('visibilitychange', onVis);
  let gone = false;
  const teardown = () => {
    if (gone) return;
    gone = true;
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    if (raf) cancelAnimationFrame(raf);
    visor.dispose();
    wrap.remove();
    bar.remove();
    help.remove();
    status.remove();
    art.classList.remove('is-3d');
    delete art.dataset.orbit;
  };
  addEventListener('pagehide', (e) => { if (!e.persisted) teardown(); }, { once: true });
  canvas.addEventListener('webglcontextlost', teardown, { once: true });
  visor.resize();
  set(orbit);
  art.after(help, status);
  requestAnimationFrame(() => art.classList.add('is-3d'));
  return teardown;
}

/** Monta, después de `load` y de un momento ocioso, cada `[data-visor3d][data-auto]` de la página. */
export function initVisors(): void {
  const arts = [...document.querySelectorAll<HTMLElement>('[data-visor3d][data-auto]')];
  if (!arts.length) return;
  afterLoadIdle(async () => {
    const wait = GPU_AFTER_MS - performance.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    for (const art of arts) await mountVisor(art);
  });
}
