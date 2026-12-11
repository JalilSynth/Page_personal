/**
 * Umbral Nori: carta giratoria (CSS transform, sin WebGL), pestañas y filtro, y vista explosionada del
 * platillo elegido. Teclado completo: pestañas con flechas (patrón ARIA tabs), carrusel con flechas y
 * botones, «Pedir» anuncia en una región viva. Con reduced-motion no hay giro ni explosión (el CSS lo
 * vuelve una lista y el script no mueve nada).
 */
const menu = document.querySelector<HTMLElement>('[data-un-menu]');
const live = document.querySelector<HTMLElement>('[data-un-live]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (menu) {
  menu.classList.add('is-js'); // sin esta clase el CSS muestra la carta completa como lista
  const tabs = [...menu.querySelectorAll<HTMLButtonElement>('[data-un-tab]')];
  const panels = [...menu.querySelectorAll<HTMLElement>('[data-un-panel]')];
  const dishes = [...menu.querySelectorAll<HTMLElement>('[data-un-dish]')];
  const state = new Map<HTMLElement, number>(); // panel → índice elegido entre los visibles

  const items = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLLIElement>('[data-un-item]')].filter((li) => !li.hidden);

  /** Carrusel en abanico (coverflow): el elegido al frente; los demás a los lados, girados y atrás. */
  const layout = (panel: HTMLElement) => {
    const list = items(panel);
    const sel = state.get(panel) ?? 0;
    const n = list.length;
    const w = list[0]?.offsetWidth ?? 200;
    list.forEach((li, i) => {
      // distancia con signo más corta (el carrusel da la vuelta)
      let d = i - sel;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      const a = Math.abs(d);
      li.style.transform = reduced.matches ? '' : `translateX(${d * w * 0.96}px) translateZ(${-a * 140}px) rotateY(${-Math.sign(d) * Math.min(a, 1) * 32}deg)`;
      // se atenúa solo la ilustración: el texto conserva su contraste (AA)
      li.querySelector<HTMLElement>('.un-thumb')!.style.opacity = reduced.matches ? '' : String(1 - Math.min(a, 2) * 0.3);
      li.style.zIndex = String(10 - a);
      li.style.visibility = !reduced.matches && a > 2 ? 'hidden' : '';
      li.querySelector('button')!.setAttribute('aria-pressed', i === sel ? 'true' : 'false');
    });
  };

  const explode = (art: HTMLElement) => {
    const fig = art.querySelector<HTMLElement>('[data-un-explode]')!;
    const groups = [...fig.querySelectorAll<SVGGElement>('.un-ly')];
    for (const li of fig.querySelectorAll<HTMLLIElement>('.un-layers li')) li.style.top = `${(Number(li.dataset.y) / 400) * 100}%`;
    groups.forEach((g) => (g.style.transform = ''));
    fig.classList.remove('is-open');
    if (reduced.matches) return;
    // dos cuadros: primero armado, luego se separan las capas
    requestAnimationFrame(() => requestAnimationFrame(() => {
      groups.forEach((g) => (g.style.transform = `translateY(${g.dataset.dy}px)`));
      fig.classList.add('is-open');
    }));
  };

  const show = (id: string) => {
    for (const d of dishes) d.hidden = d.dataset.unDish !== id;
    const d = dishes.find((x) => x.dataset.unDish === id);
    if (d) explode(d);
  };

  const pick = (panel: HTMLElement, i: number, focus = false) => {
    const list = items(panel);
    if (!list.length) return;
    const k = ((i % list.length) + list.length) % list.length;
    state.set(panel, k);
    layout(panel);
    const b = list[k]!.querySelector<HTMLButtonElement>('button')!;
    show(b.dataset.unPick!);
    if (focus) b.focus({ preventScroll: true });
  };

  const selectTab = (t: HTMLButtonElement, focus = false) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
    }
    for (const p of panels) p.hidden = p.dataset.unPanel !== t.dataset.unTab;
    const panel = panels.find((p) => !p.hidden)!;
    if (focus) t.focus();
    pick(panel, state.get(panel) ?? 0);
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: tabs.length - 1 - i }[e.key];
      if (k === undefined) return;
      e.preventDefault();
      selectTab(tabs[(i + k + tabs.length) % tabs.length]!, true);
    });
  });

  for (const panel of panels) {
    panel.querySelector('[data-un-prev]')?.addEventListener('click', () => pick(panel, (state.get(panel) ?? 0) - 1));
    panel.querySelector('[data-un-next]')?.addEventListener('click', () => pick(panel, (state.get(panel) ?? 0) + 1));
    panel.querySelectorAll<HTMLButtonElement>('[data-un-pick]').forEach((b) => {
      b.addEventListener('click', () => pick(panel, items(panel).indexOf(b.closest('li')!)));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        pick(panel, (state.get(panel) ?? 0) + (e.key === 'ArrowRight' ? 1 : -1), true);
      });
    });
    panel.querySelectorAll<HTMLInputElement>('[data-un-filter]').forEach((r) =>
      r.addEventListener('change', () => {
        for (const li of panel.querySelectorAll<HTMLLIElement>('[data-un-item]')) li.hidden = r.value !== 'todos' && li.dataset.style !== r.value;
        state.set(panel, 0);
        pick(panel, 0);
        if (live) live.textContent = `Mostrando ${items(panel).length} rollos.`;
      }),
    );
  }

  menu.querySelectorAll<HTMLButtonElement>('[data-un-order]').forEach((b) =>
    b.addEventListener('click', () => {
      if (live) live.textContent = `Agregaste ${b.dataset.unOrder} a tu pedido (simulación: no se envía nada).`;
    }),
  );

  addEventListener('resize', () => panels.filter((p) => !p.hidden).forEach(layout), { passive: true });
  reduced.addEventListener('change', () => selectTab(tabs.find((t) => t.getAttribute('aria-selected') === 'true')!));
  selectTab(tabs[0]!);
}

export {}; // módulo propio: sus nombres no chocan con los de otras muestras
