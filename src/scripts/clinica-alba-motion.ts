/**
 * Movimiento tranquilo de «Clínica Alba» (sitio de muestra). Se carga en su propio chunk y solo después
 * de `load`. Reglas: solo transform, opacity y stroke-dashoffset (nada de layout); IntersectionObserver,
 * oyentes pasivos y rAF; se pausa con la pestaña oculta y los observadores se desconectan al terminar.
 *
 * El estado por defecto del CSS ya es el final (sin JS, o con movimiento reducido, todo se ve completo).
 * Aquí no se agrega ninguna clase para revelar nada: las animaciones se hacen con la Web Animations API
 * (`fill: none`), así que si algo falla, el elemento queda en su estado final y visible.
 *
 * El recorrido 3D de la maqueta pide además su propio chunk (three.js) al final; mientras tanto, y si no
 * se puede, se ve el póster.
 */
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animaciones en curso: se pausan si la pestaña se oculta y se reanudan al volver. */
const running = new Set<Animation>();
let visibilityBound = false;
function bindVisibility() {
  if (visibilityBound) return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running.forEach((a) => a.pause());
    else running.forEach((a) => a.play());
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

/**
 * Recorrido 3D por la maqueta (#espacios): aquí solo se decide y se crea el contexto; three.js va en otro
 * chunk que se pide al final. Sin WebGL2 (o si algo falla) el escenario queda con su póster: data-modo="fijo".
 * El respaldo por movimiento reducido, poca memoria o Save-Data ya lo marcó clinica-alba.ts sin pedir nada.
 */
async function walk3d(stage: HTMLElement) {
  if (stage.dataset.modo === 'fijo') return;
  const fixed = () => { stage.dataset.modo = 'fijo'; };
  const small = matchMedia('(max-width: 48rem)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'walk__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  let context: WebGL2RenderingContext | null = null;
  try {
    context = canvas.getContext('webgl2', { alpha: true, antialias: !small, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch { /* sin WebGL2 */ }
  if (!context) return fixed();
  try {
    const { mountWalk } = await import('../scene/clinica-alba-maqueta');
    if (reduce()) return;
    stage.append(canvas);
    await mountWalk(stage, { canvas, context, dpr: small ? 1.5 : 2 });
  } catch {
    canvas.remove();
    stage.classList.remove('is-3d');
    fixed();
  }
}

/** Portada: íconos y recorrido 3D. La agenda llama a `bands()` cuando dibuja los días. */
export function initMotion() {
  if (reduce()) return;
  icons();
  bands();
  const stage = document.querySelector<HTMLElement>('[data-walk]');
  if (stage) void walk3d(stage);
}
