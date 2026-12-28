/**
 * Carrusel de lo más reciente (src/components/RecentCarousel.astro): flechas, puntos, teclado, arrastre con ratón y avance.
 * El tiempo lo lleva la animación CSS de la barra activa: se detiene al pasar el cursor, al enfocar una lámina, fuera de
 * pantalla, en pausa y con movimiento reducido. Moverlo a mano lo deja en pausa.
 */
const KEY = 'mrjalil:recent-paused';
const saved = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const save = (on: boolean) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } };

export function initRecent(root: HTMLElement): void {
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const slides = [...track.children] as HTMLElement[];
  const dots = [...root.querySelectorAll<HTMLElement>('[data-dot]')];
  const count = root.querySelector<HTMLElement>('[data-count]');
  if (slides.length < 2 || !count) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rtl = getComputedStyle(track).direction === 'rtl';
  let index = 0;
  let aim = -1; // lámina hacia la que se va; mientras, el scroll no cambia la activa
  let timer = 0;

  /** Lo que falta por desplazar para que la lámina quede en el borde de inicio (izquierdo, o derecho en árabe). */
  const offset = (el: HTMLElement) => {
    const a = el.getBoundingClientRect(), b = track.getBoundingClientRect();
    return rtl ? a.right - b.right : a.left - b.left;
  };
  const atEnd = () => Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 2;
  const nearest = () => (atEnd() ? slides.length - 1 : slides.reduce((best, s, i) => (Math.abs(offset(s)) < Math.abs(offset(slides[best]!)) ? i : best), 0));

  const mark = (i: number) => {
    index = i;
    dots.forEach((d, n) => { if (n === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    count.firstElementChild!.textContent = String(i + 1);
  };
  const pause = (on: boolean) => {
    root.toggleAttribute('data-paused', on);
    count.setAttribute('aria-live', on || calm.matches ? 'polite' : 'off'); // en marcha no interrumpe al lector de pantalla
  };
  const settle = () => { clearTimeout(timer); aim = -1; delete track.dataset.drag; };
  const go = (to: number) => {
    aim = (to + slides.length) % slides.length;
    mark(aim);
    clearTimeout(timer);
    timer = window.setTimeout(() => { settle(); mark(nearest()); }, 1200);
    // scrollTo y no scrollBy: con scroll-snap-stop, scrollBy se detiene en la primera lámina que cruza
    track.scrollTo({ left: track.scrollLeft + offset(slides[aim]!), behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const byHand = (to: number) => { pause(true); go(to); };

  let queued = false;
  track.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (track.dataset.drag !== undefined && aim < 0) return;
      if (aim >= 0) {
        if (Math.abs(offset(slides[aim]!)) < 2 || (aim === slides.length - 1 && atEnd())) settle();
        return;
      }
      const n = nearest();
      if (n !== index) { mark(n); pause(true); } // la movió la persona (dedo, trackpad o Tab)
    });
  }, { passive: true });

  root.querySelector('[data-prev]')!.addEventListener('click', () => byHand(index - 1));
  root.querySelector('[data-next]')!.addEventListener('click', () => byHand(index + 1));
  root.querySelector('[data-toggle]')!.addEventListener('click', () => {
    const on = !root.hasAttribute('data-paused');
    pause(on);
    save(on);
  });
  dots.forEach((d, i) => d.addEventListener('click', () => byHand(i)));
  root.addEventListener('animationend', (e) => { if ((e.target as Element).matches('[data-fill]')) go(index + 1); });

  root.addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    byHand(index + ((e.key === 'ArrowRight') === rtl ? -1 : 1));
    const on = document.activeElement;
    if (track.contains(on)) slides[index]!.querySelector('a')!.focus({ preventScroll: true });
    else if (on?.matches('[data-dot]')) dots[index]!.focus({ preventScroll: true });
  });

  // Arrastre con ratón (el dedo usa el scroll nativo). Tras arrastrar, el clic no abre la lámina.
  let down = false, moved = false, x0 = 0, left0 = 0, i0 = 0;
  track.addEventListener('dragstart', (e) => e.preventDefault());
  track.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button) return;
    down = true; x0 = e.clientX; left0 = track.scrollLeft; i0 = index;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) < 6) return;
    if (!moved) { settle(); pause(true); }
    moved = true;
    track.dataset.drag = '';
    track.scrollLeft = left0 - dx;
  });
  const release = (e: PointerEvent) => {
    if (!down) return;
    down = false;
    if (!moved) return;
    const dx = (e.clientX - x0) * (rtl ? -1 : 1);
    go(Math.min(slides.length - 1, Math.max(0, i0 + (Math.abs(dx) < 60 ? 0 : dx < 0 ? 1 : -1))));
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

  new IntersectionObserver(([e]) => root.toggleAttribute('data-live', e!.isIntersecting), { threshold: 0.4 }).observe(track);
  pause(saved());
  mark(nearest());
  root.dataset.ready = '';
}
