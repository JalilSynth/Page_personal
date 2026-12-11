/**
 * Movimiento sobrio de «Rivera & Ochoa» (sitio de muestra): línea de tiempo del proceso que avanza con el scroll y
 * tarjetas del blog que entran una sola vez. Solo anima transform y opacity.
 *
 * Reglas:
 * - El estado por omisión del CSS ya es el final (todo visible, línea completa, pasos marcados). Este script solo
 *   pone el estado previo (atributos data-*) justo antes de animar elementos que están DEBAJO del pliegue, así que
 *   sin JS, con prefers-reduced-motion o con la pestaña oculta no hay nada escondido ni salto de diseño.
 * - Arranca después de `load` (nada pesado antes) y con prefers-reduced-motion no hace nada.
 * - Scroll pasivo + rAF, y solo mientras la línea de tiempo está en la ventana (IntersectionObserver).
 * - Al terminar, desconecta observadores y quita los listeners.
 */
import { avanceLinea, pasoAlcanzado } from '../lib/rivera-ochoa-logic';

function timeline() {
  const root = document.querySelector<HTMLElement>('[data-timeline]');
  const fill = root?.querySelector<HTMLElement>('[data-timeline-fill]');
  const items = root ? [...root.querySelectorAll<HTMLElement>('.steps > li')] : [];
  if (!root || !fill || !items.length) return;
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const rect = root.getBoundingClientRect();
  // Ya quedó arriba del pliegue (se llegó por un ancla más abajo): el estado final es el correcto.
  if (rect.bottom <= 0) return;

  let raf = 0;
  let io: IntersectionObserver | null = null;
  let last = -1;

  const paint = () => {
    raf = 0;
    if (document.hidden) return; // pestaña oculta: no se pinta; al volver, visibilitychange recalcula
    const r = root.getBoundingClientRect();
    const p = avanceLinea(r.top, r.height, vh());
    if (p === last) return;
    last = p;
    fill.style.setProperty('--p', p.toFixed(4));
    items.forEach((li, i) => { li.dataset.reached = String(pasoAlcanzado(i, items.length, p)); });
    if (p >= 1) stop();
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const listen = () => {
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    document.addEventListener('visibilitychange', queue);
  };
  function stop() {
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
    document.removeEventListener('visibilitychange', queue);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
  }

  // Estado previo justo antes de animar: línea en 0 y pasos sin marcar (solo si el bloque está bajo el pliegue).
  if (rect.top >= vh()) {
    fill.style.setProperty('--p', '0');
    items.forEach((li) => { li.dataset.reached = 'false'; });
  }
  // Solo escucha el scroll mientras la línea de tiempo está (casi) en la ventana.
  let on = false;
  io = new IntersectionObserver((entries) => {
    const now = entries.some((e) => e.isIntersecting);
    if (now && !on) { on = true; listen(); queue(); }
    else if (!now && on) { on = false; window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); document.removeEventListener('visibilitychange', queue); }
  }, { rootMargin: '0px 0px 10% 0px' });
  io.observe(root);
}

function posts() {
  const cards = [...document.querySelectorAll<HTMLElement>('.post')];
  const vh = window.innerHeight || document.documentElement.clientHeight;
  // Solo las que están bajo el pliegue entran con fade; las visibles al cargar se quedan como están.
  const below = cards.filter((c) => c.getBoundingClientRect().top >= vh);
  if (!below.length) return;
  let left = below.length;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      (e.target as HTMLElement).dataset.enter = 'in';
      io.unobserve(e.target);
      if (--left === 0) io.disconnect();
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const c of below) { c.dataset.enter = 'pre'; io.observe(c); }
}

function init() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  timeline();
  posts();
}

if (document.readyState === 'complete') requestAnimationFrame(init);
else window.addEventListener('load', () => requestAnimationFrame(init), { once: true });
