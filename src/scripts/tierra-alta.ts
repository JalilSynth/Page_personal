/**
 * JS de «Tierra Alta» (sitio de muestra): contador del carrito, botón «Agregar», filtros del
 * catálogo y carrito simulado con localStorage. Sin cobro, sin servidor, sin datos personales
 * guardados. Todo se activa solo si la página trae los atributos data-* correspondientes.
 * El movimiento (jarrón 3D, visor 360°, vuelo al carrito y telar) vive en tierra-alta-motion.ts.
 */
import { fly, initMotion } from './tierra-alta-motion';

const KEY = 'ta-cart-v1';
const FREE_SHIPPING = 1500;
const SHIPPING_FEE = 150;

interface Line { slug: string; qty: number }
interface Info { n: string; p: number; u: string; i: string }

let mem: Line[] | null = null;
const read = (): Line[] => {
  if (mem) return mem;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((l) => l && typeof l.slug === 'string' && Number.isInteger(l.qty) && l.qty > 0).slice(0, 50) : [];
  } catch { return []; }
};
const write = (lines: Line[]) => {
  mem = lines;
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* modo privado: queda en memoria */ }
};
const mxn = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;
const live = (msg: string) => { const el = document.querySelector('[data-live]'); if (el) el.textContent = msg; };

function badge() {
  const total = read().reduce((s, l) => s + l.qty, 0);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((b) => {
    const sr = b.querySelector('.sr-only');
    b.textContent = String(total);
    if (sr) { sr.textContent = total === 1 ? ' producto' : ' productos'; b.append(sr); }
    b.toggleAttribute('data-zero', total === 0);
  });
}

function add(slug: string, name: string) {
  const lines = read().map((l) => ({ ...l }));
  const f = lines.find((l) => l.slug === slug);
  if (f) f.qty = Math.min(f.qty + 1, 20); else lines.push({ slug, qty: 1 });
  write(lines);
  badge();
  const msg = `${name} se agregó al carrito.`;
  live(msg);
  document.querySelectorAll('[data-added]').forEach((e) => { e.textContent = msg; });
}

function initFilters(form: HTMLFormElement) {
  const items = [...document.querySelectorAll<HTMLElement>('[data-product]')];
  const count = document.querySelector('[data-count]');
  const empty = document.querySelector<HTMLElement>('[data-empty]');
  const band = (p: number, b: string) => (b === 'lt500' ? p <= 500 : b === '500-1000' ? p > 500 && p <= 1000 : b === 'gt1000' ? p > 1000 : true);
  const run = () => {
    const d = new FormData(form);
    const cat = String(d.get('cat') || ''), tech = String(d.get('tech') || ''), price = String(d.get('price') || 'all');
    let shown = 0;
    for (const el of items) {
      const ok = (!cat || el.dataset.cat === cat) && (!tech || el.dataset.tech === tech) && band(Number(el.dataset.price), price);
      el.hidden = !ok;
      if (ok) shown++;
    }
    if (count) count.textContent = `Mostrando ${shown} de ${items.length} piezas (precios de ejemplo).`;
    if (empty) empty.hidden = shown > 0;
  };
  form.addEventListener('change', run);
  form.addEventListener('reset', () => setTimeout(run));
  run();
}

function initCart(root: HTMLElement) {
  const info: Record<string, Info> = JSON.parse(root.dataset.products || '{}');
  const empty = root.querySelector<HTMLElement>('[data-cart-empty]')!;
  const full = root.querySelector<HTMLElement>('[data-cart-full]')!;
  const list = root.querySelector<HTMLElement>('[data-lines]')!;
  const out = (k: string) => root.querySelector<HTMLElement>(`[data-${k}]`)!;
  const checkout = root.querySelector<HTMLFormElement>('[data-checkout]')!;
  const done = root.querySelector<HTMLElement>('[data-done]')!;

  const mk = (tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
    const e = document.createElement(tag);
    Object.assign(e, props);
    e.append(...kids);
    return e;
  };

  const render = () => {
    const lines = read().filter((l) => info[l.slug]);
    empty.hidden = lines.length > 0;
    full.hidden = lines.length === 0;
    list.replaceChildren();
    let sub = 0;
    for (const l of lines) {
      const p = info[l.slug]!;
      sub += p.p * l.qty;
      const btn = (label: string, text: string, act: string) => {
        const b = mk('button', { type: 'button', textContent: text });
        b.setAttribute('aria-label', label);
        b.dataset.act = act;
        b.dataset.slug = l.slug;
        return b;
      };
      const del = mk('button', { type: 'button', className: 'linkbtn', textContent: 'Quitar' });
      del.setAttribute('aria-label', `Quitar ${p.n}`);
      del.dataset.act = 'del';
      del.dataset.slug = l.slug;
      const qty = mk('span', { className: 'qty' }, btn(`Quitar una unidad de ${p.n}`, '−', 'dec'), mk('output', { textContent: String(l.qty) }), btn(`Agregar una unidad de ${p.n}`, '+', 'inc'));
      qty.setAttribute('role', 'group');
      qty.setAttribute('aria-label', `Cantidad de ${p.n}`);
      const img = mk('img', { src: p.i, alt: '', width: 80, height: 80, loading: 'lazy' });
      const h = mk('h3', {}, mk('a', { href: p.u, textContent: p.n }));
      list.append(mk('li', { className: 'line' }, img, mk('div', {}, h, mk('p', { textContent: mxn(p.p * l.qty) })), mk('div', { className: 'line__ctl' }, qty, del)));
    }
    const ship = sub === 0 || sub >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
    out('sub').textContent = mxn(sub);
    out('ship').textContent = sub === 0 ? '—' : ship === 0 ? 'Gratis' : mxn(ship);
    out('total').textContent = mxn(sub + ship);
    out('hint').textContent = sub > 0 && sub < FREE_SHIPPING ? `Te faltan ${mxn(FREE_SHIPPING - sub)} para envío gratis (ejemplo).` : '';
    badge();
  };

  root.addEventListener('click', (ev) => {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!t) return;
    const slug = t.dataset.slug!;
    const act = t.dataset.act;
    const lines = read().map((l) => ({ ...l }));
    const f = lines.find((l) => l.slug === slug);
    if (!f) return;
    if (act === 'inc') f.qty = Math.min(f.qty + 1, 20);
    if (act === 'dec') f.qty = Math.max(f.qty - 1, 1);
    write(act === 'del' ? lines.filter((l) => l.slug !== slug) : lines);
    render();
    live(act === 'del' ? `${info[slug]!.n} se quitó del carrito.` : `Cantidad de ${info[slug]!.n} actualizada.`);
    const next = act === 'del' ? root.querySelector<HTMLElement>('[data-act]') ?? root.querySelector<HTMLElement>('[data-empty-link]') : root.querySelector<HTMLElement>(`[data-act="${act}"][data-slug="${slug}"]`);
    next?.focus();
  });

  root.querySelector('[data-pay]')?.addEventListener('click', () => {
    checkout.hidden = false;
    checkout.querySelector<HTMLElement>('input')?.focus();
  });

  checkout.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const n = `TA-${Math.floor(1000 + Math.random() * 9000)}`;
    write([]);
    checkout.hidden = true;
    full.hidden = true;
    done.hidden = false;
    out('order').textContent = n;
    done.focus();
    badge();
    live(`Pedido de prueba ${n} simulado. No se cobró nada.`);
  });

  render();
}

badge();
document.querySelectorAll<HTMLElement>('[data-add]').forEach((b) => b.addEventListener('click', () => {
  fly(b);
  add(b.dataset.add!, b.dataset.name || 'El producto');
}));
const filters = document.querySelector<HTMLFormElement>('[data-filters]');
if (filters) initFilters(filters);
const cart = document.querySelector<HTMLElement>('[data-cart-root]');
if (cart) initCart(cart);
initMotion();
