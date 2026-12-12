/**
 * JS de «Rivera & Ochoa» (sitio de muestra): calculadoras ILUSTRATIVAS y agenda de asesoría SIMULADA.
 * No guarda nada (ni localStorage), no hace ninguna petición y no envía datos a ningún lado. Cada parte solo
 * se activa si la página trae su formulario. Va inline en el HTML (con hash en la CSP) y no toca el chunk del hero.
 */
import { freeSlots, isoDate, nextDays } from '../lib/clinica-alba-slots';
import { barRatios, isrResico, ivaEjemplo, money, parseMonto, pct, tablaResico } from '../lib/rivera-ochoa-logic';

const live = document.querySelector<HTMLElement>('[data-live]');
const say = (m: string) => { if (live) live.textContent = m; };

function setErr(form: HTMLFormElement, input: HTMLInputElement, key: string, msg: string) {
  const e = form.querySelector<HTMLElement>(`[data-err="${key}"]`)!;
  e.textContent = msg;
  e.hidden = !msg;
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}
const out = (root: ParentNode, key: string, text: string) => { root.querySelector<HTMLElement>(`[data-out="${key}"]`)!.textContent = text; };

/* ---- Gráfica de barras de los resultados (ilustrativa) ----
   Las barras llenan su pista y crecen con transform: scaleY (origen abajo) mediante la variable --h; el CSS
   pone la transición corta y la quita con prefers-reduced-motion. La primera vez que aparece el resultado
   arranca en 0 y crece; después, cada cambio de valor anima de la altura anterior a la nueva. Los textos de
   la gráfica (valores y pie) son su equivalente accesible; las barras van aria-hidden. Si hay 3D, la maqueta
   se monta encima de la pista y estas barras quedan debajo como respaldo. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function drawBars(result: HTMLElement, items: { key: string; value: number; text: string }[], caption: string, firstTime: boolean) {
  const fig = result.querySelector<HTMLElement>('[data-bars]');
  if (!fig) return;
  const ratios = barRatios(items.map((i) => i.value));
  const fills = items.map((i) => fig.querySelector<HTMLElement>(`[data-bar="${i.key}"]`)!);
  if (firstTime && !reduce.matches) {
    for (const f of fills) f.style.setProperty('--h', '0');
    void fig.offsetWidth; // fuerza el estilo inicial para que la transición arranque en 0
  }
  items.forEach((it, n) => {
    fills[n]!.style.setProperty('--h', String(ratios[n]));
    fills[n]!.dataset.h = ratios[n]!.toFixed(3);
    fig.querySelector<HTMLElement>(`[data-bval="${it.key}"]`)!.textContent = it.text;
  });
  out(fig, 'chart', caption);
  // La maqueta 3D (rivera-ochoa-3d.ts), si se cargó, escucha este evento y anima sus barras a las mismas proporciones.
  fig.dataset.ratios = ratios.map((r) => r.toFixed(4)).join(',');
  fig.dispatchEvent(new CustomEvent('ro:bars', { detail: { ratios, first: firstTime } }));
}

/* ---- ISR de ejemplo con las tasas reales del RESICO (tabla vigente hoy) ---- */
const isr = document.querySelector<HTMLFormElement>('form[data-isr]');
if (isr) {
  const box = isr.parentElement!;
  const result = box.querySelector<HTMLElement>('[data-result]')!;
  const ingreso = isr.elements.namedItem('ingreso') as HTMLInputElement;
  isr.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = parseMonto(ingreso.value);
    const tabla = tablaResico();
    let msg = '';
    if (n === null) msg = 'Escribe un monto en pesos, solo con números (por ejemplo 45,000 o 45000.50).';
    else if (n > tabla.tope) msg = `Con el RESICO solo se calcula hasta ${money(tabla.tope)}: arriba de ese tope ya no aplica este régimen.`;
    setErr(isr, ingreso, 'ingreso', msg);
    if (msg) { result.hidden = true; ingreso.focus(); return; }
    const r = isrResico(n!, tabla)!;
    out(result, 'tasa', pct(r.rate));
    out(result, 'tabla', `Art. 113-E LISR, DOF ${tabla.dof}${tabla.hasta ? ` (vigente hasta el ${tabla.hasta.split('-').reverse().join('-')})` : ''}`);
    out(result, 'impuesto', money(r.impuesto));
    out(result, 'neto', money(r.neto));
    const first = Boolean(result.hidden);
    result.hidden = false;
    drawBars(result, [
      { key: 'ingreso', value: n!, text: money(n!) },
      { key: 'isr', value: r.impuesto, text: money(r.impuesto) },
      { key: 'neto', value: r.neto, text: money(r.neto) },
    ], `Gráfica de ejemplo: de ${money(n!)} de ingreso, ${money(r.impuesto)} son ISR (${pct(r.rate)}) y quedan ${money(r.neto)}.`, first);
    say(`Cálculo de ejemplo: ISR ${money(r.impuesto)}.`);
  });
  isr.addEventListener('reset', () => { setErr(isr, ingreso, 'ingreso', ''); result.hidden = true; });
  isr.hidden = false;
}

/* ---- IVA trasladado contra acreditable ---- */
const iva = document.querySelector<HTMLFormElement>('form[data-iva]');
if (iva) {
  const box = iva.parentElement!;
  const result = box.querySelector<HTMLElement>('[data-result]')!;
  const ventas = iva.elements.namedItem('ventas') as HTMLInputElement;
  const compras = iva.elements.namedItem('compras') as HTMLInputElement;
  const tasa = iva.elements.namedItem('tasa') as HTMLSelectElement;
  iva.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = parseMonto(ventas.value);
    const c = parseMonto(compras.value);
    const bad = 'Escribe un monto en pesos, solo con números (por ejemplo 100,000).';
    setErr(iva, ventas, 'ventas', v === null ? bad : '');
    setErr(iva, compras, 'compras', c === null ? bad : '');
    if (v === null) { result.hidden = true; ventas.focus(); return; }
    if (c === null) { result.hidden = true; compras.focus(); return; }
    const r = ivaEjemplo(v, c, Number(tasa.value));
    out(result, 'trasladado', money(r.trasladado));
    out(result, 'acreditable', money(r.acreditable));
    const label = r.estado === 'a-pagar' ? 'Saldo a pagar (ejemplo)' : r.estado === 'a-favor' ? 'Saldo a favor (ejemplo)' : 'Saldo (ejemplo)';
    out(result, 'saldo-label', label);
    out(result, 'saldo', money(r.saldo));
    const first = Boolean(result.hidden);
    result.hidden = false;
    drawBars(result, [
      { key: 'trasladado', value: r.trasladado, text: money(r.trasladado) },
      { key: 'acreditable', value: r.acreditable, text: money(r.acreditable) },
      { key: 'saldo', value: r.saldo, text: money(r.saldo) },
    ], `Gráfica de ejemplo: IVA trasladado ${money(r.trasladado)}, acreditable ${money(r.acreditable)} y ${label.toLowerCase()} ${money(r.saldo)}.`, first);
    say(`Cálculo de ejemplo: ${label.toLowerCase()} ${money(r.saldo)}.`);
  });
  iva.addEventListener('reset', () => { setErr(iva, ventas, 'ventas', ''); setErr(iva, compras, 'compras', ''); result.hidden = true; });
  iva.hidden = false;
}

/* ---- Agenda de asesoría simulada ---- */
const form = document.querySelector<HTMLFormElement>('form[data-agenda]');
if (form) {
  const f = form;
  const q = <T extends HTMLElement>(s: string) => f.querySelector<T>(s)!;
  const area = q<HTMLSelectElement>('#ag-area');
  const days = q<HTMLElement>('[data-days]');
  const times = q<HTMLElement>('[data-times]');
  const summary = q<HTMLElement>('[data-summary]');
  const submit = q<HTMLButtonElement>('[data-submit]');
  const done = document.querySelector<HTMLElement>('[data-done]')!;
  const val = (name: string) => (f.elements.namedItem(name) as RadioNodeList | null)?.value ?? '';
  const modeText = () => f.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.parentElement?.textContent?.trim() ?? '';
  const fmtLong = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y!, m! - 1, d).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const radio = (name: string, value: string, label: string, sub?: string) => {
    const l = document.createElement('label');
    l.className = 'chip';
    const i = document.createElement('input');
    i.type = 'radio'; i.name = name; i.value = value;
    const s = document.createElement('span');
    s.textContent = label;
    if (sub) { const b = document.createElement('small'); b.textContent = sub; s.append(b); }
    l.append(i, s);
    return l;
  };
  const refresh = () => {
    const d = val('day'), t = val('time');
    submit.disabled = !(area.value && d && t);
    const parts = area.value ? [area.selectedOptions[0]?.textContent, modeText(), d ? fmtLong(d) : '', t ? `${t} h` : ''].filter(Boolean) : [];
    summary.textContent = parts.length ? `Tu selección de ejemplo: ${parts.join(' · ')}.` : 'Todavía no has elegido nada.';
  };
  const renderTimes = () => {
    times.replaceChildren();
    const d = val('day');
    if (!area.value || !d) { times.hidden = true; refresh(); return; }
    const free = freeSlots(`ro-${area.value}`, d);
    for (const s of free) times.append(radio('time', s, `${s} h`));
    times.hidden = false;
    say(`Hay ${free.length} horarios libres de ejemplo.`);
    refresh();
  };
  const renderDays = () => {
    days.replaceChildren();
    times.replaceChildren();
    times.hidden = true;
    if (!area.value) { days.hidden = true; refresh(); return; }
    for (const d of nextDays(new Date())) {
      days.append(radio('day', isoDate(d), d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', ''), d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', '')));
    }
    days.hidden = false;
    refresh();
  };
  area.addEventListener('change', renderDays);
  f.querySelector('[data-modes]')!.addEventListener('change', refresh);
  days.addEventListener('change', renderTimes);
  times.addEventListener('change', refresh);

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = val('day'), t = val('time');
    if (!area.value || !d || !t) return;
    done.querySelector('[data-result]')!.textContent = `${area.selectedOptions[0]?.textContent}, ${modeText().toLowerCase()}, ${fmtLong(d)} a las ${t} h.`;
    f.hidden = true;
    done.hidden = false;
    const h = done.querySelector<HTMLElement>('h2')!;
    h.tabIndex = -1;
    h.focus();
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    f.reset();
    days.replaceChildren(); days.hidden = true;
    times.replaceChildren(); times.hidden = true;
    done.hidden = true;
    f.hidden = false;
    refresh();
    area.focus();
  });
  f.hidden = false;
  refresh();
}
