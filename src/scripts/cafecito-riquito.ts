/**
 * JS de «Un cafecito riquito riquito» (sitio de muestra): filtro del menú y pedido para recoger SIMULADO. No guarda nada
 * (ni localStorage) y no envía datos a ningún lado (la portada 3D solo baja sus modelos, del mismo sitio). Cada parte solo se activa si la página trae
 * su formulario o su portada 3D (three.js va en un chunk aparte, tras load y con el navegador ocioso; ver cafecito-3d.ts).
 */
import { clampQty, countText, fillLevel, matches, mxn, orderCount, orderTotal, type Cart } from '../lib/cafecito-riquito-logic';
import { initCafecito3d } from './cafecito-3d';
import { initVisorDialog } from './visor3d-dialog';

const live = document.querySelector<HTMLElement>('[data-live]');
const say = (m: string) => { if (live) live.textContent = m; };
const params = new URLSearchParams(location.search);

/* ---- Filtro del menú ---- */
const filters = document.querySelector<HTMLFormElement>('form[data-filters]');
if (filters) {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-items] > .item')];
  const count = document.querySelector<HTMLElement>('[data-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const apply = (announce: boolean) => {
    const v = (filters.elements.namedItem('cat') as RadioNodeList).value;
    let n = 0;
    for (const c of cards) {
      const ok = matches(v, c.dataset.cat!);
      c.hidden = !ok;
      if (ok) n++;
    }
    count.textContent = countText(n);
    empty.hidden = n > 0;
    if (announce) say(countText(n));
  };
  filters.addEventListener('change', () => apply(true));
  filters.addEventListener('submit', (e) => e.preventDefault());
  const want = params.get('cat');
  const r = want ? filters.querySelector<HTMLInputElement>(`input[name="cat"][value="${CSS.escape(want)}"]`) : null;
  if (r) r.checked = true;
  count.removeAttribute('aria-hidden');
  filters.hidden = false;
  apply(false);
}

/* ---- Pedido simulado ---- */
const form = document.querySelector<HTMLFormElement>('form[data-order]');
if (form) {
  const f = form;
  const rows = [...f.querySelectorAll<HTMLElement>('.qty')];
  const prices: Record<string, number> = Object.fromEntries(rows.map((r) => [r.dataset.id!, Number(r.dataset.price)]));
  const names: Record<string, string> = Object.fromEntries(rows.map((r) => [r.dataset.id!, r.querySelector('label')!.firstChild!.textContent!.trim()]));
  const input = (r: HTMLElement) => r.querySelector<HTMLInputElement>('input')!;
  const nombre = f.querySelector<HTMLInputElement>('#od-name')!;
  const hora = f.querySelector<HTMLSelectElement>('#od-time')!;
  const summaryText = f.querySelector<HTMLElement>('[data-summary-text]')!;
  const total = f.querySelector<HTMLElement>('[data-total]')!;
  const done = document.querySelector<HTMLElement>('[data-done]')!;
  const liquid = f.querySelector<SVGElement>('.cr-liquid');

  const cart = (): Cart => Object.fromEntries(rows.map((r) => [r.dataset.id!, clampQty(Number(input(r).value))]));
  const lines = () => Object.entries(cart()).filter(([, q]) => q > 0).map(([id, q]) => `${q} × ${names[id]}`);
  const setErr = (key: string, el: HTMLElement | null, msg: string) => {
    const e = f.querySelector<HTMLElement>(`[data-err="${key}"]`)!;
    e.textContent = msg; e.hidden = !msg;
    el?.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const refresh = () => {
    const c = cart(), n = orderCount(c, prices), l = lines();
    summaryText.textContent = n ? `${l.join(', ')}.` : 'Todavía no has elegido nada.';
    total.textContent = mxn(orderTotal(c, prices));
    const level = fillLevel(n);
    if (liquid) { liquid.style.transform = `scaleY(${level})`; liquid.closest('svg')!.dataset.fill = String(level); } // la taza del resumen se llena
    if (n) setErr('items', null, '');
  };
  for (const r of rows) {
    const i = input(r);
    r.querySelector('[data-inc]')!.addEventListener('click', () => { i.value = String(clampQty(Number(i.value) + 1)); refresh(); say(`${names[r.dataset.id!]}: ${i.value}.`); });
    r.querySelector('[data-dec]')!.addEventListener('click', () => { i.value = String(clampQty(Number(i.value) - 1)); refresh(); say(`${names[r.dataset.id!]}: ${i.value}.`); });
    i.addEventListener('input', refresh);
    i.addEventListener('change', () => { i.value = String(clampQty(Number(i.value))); refresh(); });
  }
  nombre.addEventListener('input', () => { if (nombre.value.trim()) setErr('nombre', nombre, ''); });
  hora.addEventListener('change', () => { if (hora.value) setErr('hora', hora, ''); });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = orderCount(cart(), prices);
    const checks: [string, HTMLElement, string][] = [
      ['items', input(rows[0]!), n ? '' : 'Agrega al menos un producto.'],
      ['nombre', nombre, nombre.value.trim() ? '' : 'Escribe un nombre (puede ser inventado).'],
      ['hora', hora, hora.value ? '' : 'Elige una hora de recogida.'],
    ];
    let first: HTMLElement | null = null;
    for (const [k, el, m] of checks) { setErr(k, k === 'items' ? null : el, m); if (m && !first) first = el; }
    if (first) { first.focus(); return; }
    done.querySelector('[data-result]')!.textContent = `${nombre.value.trim()}: ${lines().join(', ')}. Recoger hoy a las ${hora.value} h.`;
    done.querySelector('[data-result-total]')!.textContent = mxn(orderTotal(cart(), prices));
    f.hidden = true;
    done.hidden = false;
    const h = done.querySelector<HTMLElement>('h2')!;
    h.tabIndex = -1;
    h.focus();
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    f.reset();
    setErr('items', null, ''); setErr('nombre', nombre, ''); setErr('hora', hora, '');
    refresh();
    done.hidden = true;
    f.hidden = false;
    input(rows[0]!).focus();
  });

  const add = params.get('add');
  const target = add ? rows.find((r) => r.dataset.id === add) : undefined;
  if (target) input(target).value = '1';
  f.hidden = false;
  refresh();
}

/* ---- Portada 3D: la leche se vierte al bajar (chunk aparte, solo con movimiento permitido y WebGL2) ---- */
const stage = document.querySelector<HTMLElement>('[data-pour-scene]');
if (stage) initCafecito3d(stage);

/* ---- Vapor del menú: solo se anima a la vista. Fuera de pantalla el navegador lo seguiría ticando en el hilo
   principal (un cuadro tras otro, aunque no se vea); con 'paused' conserva su animación y su lugar. ---- */
const wisps = document.querySelectorAll<HTMLElement>('.steam');
if (wisps.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('is-on', e.isIntersecting); });
  wisps.forEach((w) => { w.classList.add('is-io'); io.observe(w); });
}

/* ---- «Ver en 3D»: visor del modelo de Blender de cada producto ---- */
initVisorDialog();
