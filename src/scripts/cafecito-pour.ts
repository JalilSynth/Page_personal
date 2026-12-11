/**
 * Portada animada de «Un cafecito riquito riquito»: al bajar por la portada, la jarra vierte leche en el espresso y termina
 * en un corazón de latte art. Chunk aparte: lo carga src/scripts/cafecito-riquito.ts con import() cuando ya pasó `load` y
 * el navegador está ocioso. Solo mueve transform, opacity y stroke-dashoffset (por CSSOM, sin atributo style por la CSP).
 * El estado final (corazón terminado) es el que trae el HTML: aquí solo se parte de ahí si hay JS y se permite el movimiento.
 * Escucha el scroll (pasivo) solo mientras la portada está a la vista, con un rAF por frame; en pestaña oculta no hace nada.
 */
import { pourStage, scrollProgress, type PourStage } from '../lib/cafecito-riquito-logic';

/** Monta la animación sobre la portada `.hero`; devuelve una función que la desmonta y deja el estado final. */
export function mountPour(hero: HTMLElement): () => void {
  const art = hero.querySelector<HTMLElement>('[data-pour-scene]');
  const part = (k: string) => hero.querySelector<SVGElement>(`[data-pr="${k}"]`);
  const jug = part('jug'), stream = part('stream'), pool = part('pool'), heartFill = part('heart-fill'), heartLine = part('heart-line');
  if (!art || !jug || !stream || !pool || !heartFill || !heartLine) return () => {};

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, visible = false, last = -1, on = false;

  const apply = (s: PourStage) => {
    jug.style.opacity = String(s.jug);
    stream.style.strokeDashoffset = String(s.stream);
    pool.style.transform = `scale(${s.pool})`;
    pool.style.opacity = String(s.poolOpacity);
    heartLine.style.strokeDashoffset = String(s.heartLine);
    heartFill.style.opacity = String(s.heartFill);
  };
  const tick = () => {
    raf = 0;
    const r = hero.getBoundingClientRect();
    const p = scrollProgress(r.top, r.height);
    if (p === last) return;
    last = p;
    apply(pourStage(p));
    art.dataset.pour = p.toFixed(2);
  };
  const schedule = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  const cancel = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const onVis = () => (document.hidden ? cancel() : schedule());

  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) { addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule, { passive: true }); schedule(); }
    else { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); cancel(); }
  });

  const reset = () => {
    for (const el of [jug, stream, pool, heartFill, heartLine]) { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); el.style.removeProperty('stroke-dashoffset'); }
    delete art.dataset.pour;
  };
  const stop = () => {
    if (!on) return;
    on = false;
    io.disconnect();
    removeEventListener('scroll', schedule); removeEventListener('resize', schedule);
    document.removeEventListener('visibilitychange', onVis);
    reduce.removeEventListener('change', onMotion);
    removeEventListener('pagehide', stop);
    cancel();
    reset();
  };
  function onMotion() { if (reduce.matches) stop(); }

  on = true;
  io.observe(hero);
  document.addEventListener('visibilitychange', onVis);
  reduce.addEventListener('change', onMotion);
  addEventListener('pagehide', stop);
  tick(); // estado inicial según dónde esté la página
  return stop;
}
