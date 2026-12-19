/**
 * Movimiento de «Tierra Alta» (sitio de muestra). Va en el chunk de tierra-alta.ts, que es chico;
 * lo pesado (three.js) es un chunk aparte que solo se pide después de `load` y de un momento ocioso.
 *
 * - Hero: jarrón que sube y gira en el torno con el scroll (canvas encima de la ilustración SVG).
 * - Fichas de cerámica: visor 3D del modelo de Blender (girar, inclinar, acercar y alejar).
 * - «Agregar al carrito»: la miniatura vuela al carrito (FLIP con un clon; transform y opacity).
 * - Textiles: el patrón de telar se dibuja con stroke-dashoffset al entrar en pantalla, una vez.
 *
 * Con prefers-reduced-motion o sin WebGL2 no se pide el chunk 3D y queda la ilustración estática.
 * Sin JS todo se ve en su estado final: nada espera a este archivo para mostrarse.
 */
import { heroProgress, riseAt, spinAt } from '../lib/tierra-alta-pot';
import { ORBIT, atZoomLimit, clampOrbit, describe, keyOrbit, pinchFactor, rotateBy, wheelFactor, zoomBy, type Orbit } from '../lib/tierra-alta-orbit';
import type { Visor } from '../scene/tierra-alta-visor';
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
    // Que aparezca ya con la textura del barro (si tarda más de 2.5 s, entra liso y la textura llega después).
    await Promise.race([m.scene.ready, new Promise((r) => setTimeout(r, 2500))]);
    if (!m.canvas.isConnected) return; // se desmontó mientras tanto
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

/** Antes de esto no se arranca la GPU (con GPU por software compite con el primer render; ver cafecito). */
const GPU_AFTER_MS = 1300;
/** Equipos con poca memoria o con ahorro de datos: se quedan con la ilustración. */
const lite = () => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || !!n.connection?.saveData;
};

/**
 * Ficha de cerámica: visor 3D del modelo de Blender. Arrastrar gira e inclina (en táctil, el arrastre vertical
 * sigue desplazando la página), rueda o pellizco acercan y alejan, y hay botones y teclado (flechas, + −, Inicio).
 * No hay movimiento que no pida el usuario, así que también corre con reduced-motion (sin fundidos).
 */
function initViewer(art: HTMLElement): void {
  if (lite()) return;
  const name = art.dataset.name || 'la pieza';
  const slug = art.dataset.model!;
  afterLoadIdle(async () => {
    const wait = GPU_AFTER_MS - performance.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const canvas = document.createElement('canvas');
    canvas.className = 'visor3d__canvas';
    const context = webgl2(canvas);
    if (!context) return;
    const wrap = document.createElement('div');
    wrap.className = 'visor3d';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'application');
    wrap.setAttribute('aria-roledescription', 'visor 3D');
    wrap.setAttribute('aria-label', `Modelo 3D de ${name}`);
    const help = document.createElement('p');
    help.className = 'visor3d__hint';
    help.id = `visor-${slug}-ayuda`;
    help.textContent = 'Arrastra para girar la pieza; usa la rueda, el pellizco o los botones para acercar y alejar. Con teclado: flechas para girar, + y − para el zoom, Inicio para volver.';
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
      const { createVisor } = await import('../scene/tierra-alta-visor');
      visor = await createVisor({ canvas, context, slug, dpr: dprCap(), background: art.dataset.bg || '#efe0cb' });
    } catch {
      wrap.remove();
      bar.remove();
      return;
    }
    let orbit: Orbit = { ...ORBIT.home }, raf = 0, said = 0;
    const draw = () => { raf = 0; if (!document.hidden) visor.draw(orbit); };
    const set = (o: Orbit, announce = false) => {
      orbit = clampOrbit(o);
      if (!raf) raf = requestAnimationFrame(draw);
      art.dataset.orbit = `${orbit.theta.toFixed(3)},${orbit.phi.toFixed(3)},${orbit.zoom.toFixed(3)}`;
      if (announce) { clearTimeout(said); said = window.setTimeout(() => { status.textContent = describe(orbit); }, 250); }
    };

    // arrastre (1 dedo o mouse) y pellizco (2 dedos)
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const gap = () => { const [a, b] = [...pts.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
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
        // en táctil el arrastre vertical es de la página (touch-action: pan-y): solo se gira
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
      if (atZoomLimit(orbit, f)) return; // en el tope, la rueda vuelve a desplazar la página
      e.preventDefault();
      set(zoomBy(orbit, f), true);
    }, { passive: false });
    wrap.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const next = keyOrbit(orbit, e.key, e.shiftKey);
      if (!next) return;
      e.preventDefault();
      set(next, true);
    });
    bIn.addEventListener('click', () => set(zoomBy(orbit, 1 / ORBIT.keyZoom), true));
    bOut.addEventListener('click', () => set(zoomBy(orbit, ORBIT.keyZoom), true));
    bHome.addEventListener('click', () => set({ ...ORBIT.home }, true));

    const ro = new ResizeObserver(() => { visor.resize(); set(orbit); });
    ro.observe(wrap);
    const teardown = () => {
      ro.disconnect();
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
    document.addEventListener('visibilitychange', () => { if (!document.hidden) set(orbit); });
    visor.resize();
    set(orbit);
    art.after(help, status);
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
  const src = btn.closest('article')?.querySelector<HTMLElement>('.art img, .art svg');
  const badge = document.querySelector<HTMLElement>('.ta-cartlink [data-cart-count]');
  if (!src || !badge) return;
  const a = src.getBoundingClientRect(), b = badge.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const el = document.createElement('div');
  el.className = 'ta-fly';
  el.setAttribute('aria-hidden', 'true');
  const clone = src.cloneNode(true) as HTMLElement;
  clone.removeAttribute('loading');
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
  // Red de seguridad: si el hilo principal va cargado (visor 3D, CI) y `finish` no llega a tiempo,
  // el clon no se queda flotando sobre la página.
  setTimeout(() => el.remove(), 1_200);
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
  const viewer = document.querySelector<HTMLElement>('[data-model]');
  if (viewer) initViewer(viewer);
  document.querySelectorAll<SVGSVGElement>('svg.weave').forEach(initWeave);
}
