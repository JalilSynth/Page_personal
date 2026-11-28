/**
 * Iluminación de botones 3D: el cursor es una lámpara para todos los botones
 * de un contenedor [data-light]. Un solo listener por contenedor y como mucho
 * un cálculo por frame. Sin efecto con prefers-reduced-motion o sin ratón.
 */
let started = false;

export function initLight(): void {
  if (started) return;
  started = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  if (reduce.matches || !fine.matches) return;

  const root = getComputedStyle(document.documentElement);
  const range = parseFloat(root.getPropertyValue('--btn-light-range')) || 240;
  const tiltMax = parseFloat(root.getPropertyValue('--btn-tilt-max')) || 10;

  for (const box of document.querySelectorAll<HTMLElement>('[data-light]')) {
    const buttons = [...box.querySelectorAll<HTMLElement>('.b3d')];
    if (!buttons.length) continue;
    let px = 0, py = 0, queued = false;

    const frame = () => {
      queued = false;
      for (const b of buttons) {
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = px - cx, dy = py - cy;
        const dist = Math.max(0, Math.hypot(dx, dy) - Math.min(r.width, r.height) / 2);
        const near = Math.max(0, 1 - dist / range);
        const len = Math.hypot(dx, dy) || 1;
        const inside = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
        const s = b.style;
        s.setProperty('--near', near.toFixed(3));
        s.setProperty('--lx', `${(((px - r.left) / r.width) * 100).toFixed(1)}%`);
        s.setProperty('--ly', `${(((py - r.top) / r.height) * 100).toFixed(1)}%`);
        s.setProperty('--nx', (dx / len).toFixed(3));
        s.setProperty('--ny', (dy / len).toFixed(3));
        s.setProperty('--edge-a', `${((Math.atan2(dy, dx) * 180) / Math.PI + 90).toFixed(0)}deg`);
        s.setProperty('--rx', inside ? `${((-dy / (r.height / 2)) * tiltMax * 0.5).toFixed(2)}deg` : '0deg');
        s.setProperty('--ry', inside ? `${((dx / (r.width / 2)) * tiltMax).toFixed(2)}deg` : '0deg');
      }
    };

    box.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(frame); }
    }, { passive: true });

    box.addEventListener('pointerleave', () => {
      for (const b of buttons) for (const p of ['--near', '--rx', '--ry', '--nx', '--ny']) b.style.removeProperty(p);
    });
  }
}
