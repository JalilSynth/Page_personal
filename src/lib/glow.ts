/**
 * Luz de cursor en tarjetas [data-glow]: escribe --gx/--gy (posición del cursor en la tarjeta)
 * y --g (0–1) para que el CSS dibuje un brillo y realce el borde. Un listener por documento y
 * como mucho un cálculo por frame. Sin efecto con prefers-reduced-motion o sin ratón.
 */
let started = false;

export function initGlow(): void {
  if (started) return;
  started = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let target: HTMLElement | null = null;
  let px = 0, py = 0, queued = false;

  const frame = () => {
    queued = false;
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.setProperty('--gx', `${(px - r.left).toFixed(0)}px`);
    target.style.setProperty('--gy', `${(py - r.top).toFixed(0)}px`);
    target.style.setProperty('--g', '1');
  };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-glow]') ?? null;
    if (el !== target) {
      target?.style.setProperty('--g', '0');
      target = el;
    }
    if (!target) return;
    px = e.clientX; py = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }, { passive: true });
}
