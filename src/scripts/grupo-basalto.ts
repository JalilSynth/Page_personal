/**
 * JS de «Grupo Basalto» (sitio de muestra): filtros del portafolio y cotización SIMULADA. No guarda nada
 * (ni localStorage), no hace ninguna petición y no envía datos a ningún lado. Cada parte solo se activa si
 * la página trae su formulario. No toca el chunk del hero. El movimiento (obra 3D que se levanta, contadores,
 * FLIP del portafolio) vive en `grupo-basalto-motion`, un chunk que se pide después de `load` y de un
 * momento ocioso, y solo sin prefers-reduced-motion; ese chunk decide si pide la escena 3D (otro chunk) o
 * deja el póster. Sin él todo funciona igual, sin animación.
 */
import { estimate, matchesProject, money, validM2, type Term, type WorkType } from '../lib/grupo-basalto-logic';
import { orderProjects, type SortKey } from '../lib/grupo-basalto-motion';

type Motion = typeof import('./grupo-basalto-motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let motion: Motion | null = null;

if (reduced.matches) {
  document.body.dataset.motion = 'off';
} else {
  const load = () => import('./grupo-basalto-motion').then((m) => { motion = m; m.start(); document.body.dataset.motion = 'ready'; }).catch(() => { document.body.dataset.motion = 'off'; });
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 2500 }) : setTimeout(load, 300));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}

const live = document.querySelector<HTMLElement>('[data-live]');
const say = (m: string) => { if (live) live.textContent = m; };

const filters = document.querySelector<HTMLFormElement>('form[data-filters]');
if (filters) {
  const list = document.querySelector<HTMLElement>('[data-list]')!;
  const items = [...list.querySelectorAll<HTMLElement>(':scope > [data-project]')];
  const count = document.querySelector<HTMLElement>('[data-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const val = (n: string) => (filters.elements.namedItem(n) as HTMLSelectElement).value;
  const keys = items.map((li, id) => ({ id, year: Number(li.dataset.year), m2: Number(li.dataset.m2) }));
  const apply = () => {
    const f = { type: val('type'), status: val('status'), year: val('year') };
    // FLIP, «First»: posiciones antes de filtrar y ordenar (solo si el chunk de movimiento ya cargó).
    const first = motion && !reduced.matches ? motion.flipMeasure(items.filter((li) => !li.hidden)) : null;
    let n = 0;
    for (const li of items) {
      const ok = matchesProject({ type: li.dataset.type!, status: li.dataset.status!, year: li.dataset.year! }, f);
      li.hidden = !ok;
      if (ok) n++;
    }
    const order = orderProjects(keys, val('sort') as SortKey).map((i) => items[i]!);
    if (order.some((li, i) => li !== list.children[i])) list.append(...order);
    if (first && motion) list.dataset.flip = String(motion.flipPlay(order.filter((li) => !li.hidden), first));
    count.textContent = `Mostrando ${n} de ${items.length} proyectos`;
    empty.hidden = n > 0;
    say(count.textContent);
  };
  filters.addEventListener('change', apply);
  filters.addEventListener('reset', () => setTimeout(apply));
  filters.hidden = false;
}

const quote = document.querySelector<HTMLFormElement>('form[data-quote]');
if (quote) {
  const done = document.querySelector<HTMLElement>('[data-done]')!;
  const m2 = quote.elements.namedItem('m2') as HTMLInputElement;
  const place = quote.elements.namedItem('place') as HTMLInputElement;
  const term = quote.elements.namedItem('term') as HTMLSelectElement;
  const setErr = (input: HTMLInputElement, key: string, msg: string) => {
    const e = quote.querySelector<HTMLElement>(`[data-err="${key}"]`)!;
    e.textContent = msg;
    e.hidden = !msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const typeVal = () => (quote.querySelector<HTMLInputElement>('input[name="type"]:checked')?.value ?? 'residencial') as WorkType;
  const typeLabel = () => quote.querySelector<HTMLInputElement>('input[name="type"]:checked')?.parentElement?.textContent?.trim() ?? '';

  quote.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = validM2(m2.value);
    const p = place.value.trim();
    setErr(m2, 'm2', n === null ? 'Escribe una superficie en m² entre 20 y 100,000, solo con números.' : '');
    setErr(place, 'place', p ? '' : 'Escribe una ubicación (inventada).');
    if (n === null) { m2.focus(); return; }
    if (!p) { place.focus(); return; }
    const r = estimate(typeVal(), n, term.value as Term);
    done.querySelector('[data-result]')!.textContent = `${typeLabel()}, ${n.toLocaleString('es-MX')} m², en ${p}, plazo: ${term.selectedOptions[0]!.text.toLowerCase()}.`;
    done.querySelector('[data-range]')!.textContent = `Entre ${money(r.low)} y ${money(r.high)} + IVA (ejemplo)`;
    quote.hidden = true;
    done.hidden = false;
    const h = done.querySelector<HTMLElement>('h2')!;
    h.tabIndex = -1;
    h.focus();
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    quote.reset();
    setErr(m2, 'm2', '');
    setErr(place, 'place', '');
    done.hidden = true;
    quote.hidden = false;
    m2.focus();
  });
  quote.hidden = false;
}

// Fichas de proyecto: visor 3D del modelo de Blender sobre su captura (chunk aparte, solo si hay visor en la página).
if (document.querySelector('[data-visor3d][data-auto]')) import('./visor3d').then((m) => m.initVisors()).catch(() => {});
