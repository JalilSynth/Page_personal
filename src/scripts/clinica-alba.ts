/**
 * JS de «Clínica Alba» (sitio de muestra): agenda de citas SIMULADA. No guarda nada (ni localStorage),
 * no hace ninguna petición y no envía datos a ningún lado. Solo se activa si la página trae
 * el formulario [data-agenda]. Chunk propio, no toca el del hero.
 */
import { availabilityRatio, freeSlots, isoDate, nextDays } from '../lib/clinica-alba-slots';

const form = document.querySelector<HTMLFormElement>('form[data-agenda]');
if (form) init(form);

/**
 * Recorrido 3D de la maqueta: respaldo fijo (el póster, sin pedir el chunk 3D) con movimiento reducido,
 * Save-Data o gama muy baja (deviceMemory ≤ 2). No se mira hardwareConcurrency ni 4 GB: muchos celulares
 * buenos reportan valores redondeados. La falta de WebGL2 la detecta el chunk de movimiento.
 */
const walkStage = document.querySelector<HTMLElement>('[data-walk]');
if (walkStage) {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true) walkStage.dataset.modo = 'fijo';
}

/** El movimiento (trazos de íconos, recorrido 3D, bandas) va en otro chunk y solo se pide después de `load`. */
const motion = () => import('./clinica-alba-motion');
if (document.querySelector('[data-draw], [data-walk]')) {
  const start = () => { void motion().then((m) => m.initMotion()); };
  if (document.readyState === 'complete') start();
  else addEventListener('load', () => (typeof requestIdleCallback === 'function' ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200)), { once: true });
}

function init(f: HTMLFormElement) {
  const q = <T extends HTMLElement>(s: string) => f.querySelector<T>(s)!;
  const esp = q<HTMLSelectElement>('#ag-esp');
  const doc = q<HTMLSelectElement>('#ag-doc');
  const days = q<HTMLElement>('[data-days]');
  const times = q<HTMLElement>('[data-times]');
  const summary = q<HTMLElement>('[data-summary]');
  const submit = q<HTMLButtonElement>('[data-submit]');
  const done = document.querySelector<HTMLElement>('[data-done]')!;
  const live = document.querySelector<HTMLElement>('[data-live]');
  const say = (m: string) => { if (live) live.textContent = m; };
  const val = (name: string) => (f.elements.namedItem(name) as RadioNodeList | null)?.value ?? '';

  const allDocs = [...doc.options].filter((o) => o.value).map((o) => ({ value: o.value, text: o.text, esp: o.dataset.esp ?? '' }));
  const fmtLong = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y!, m! - 1, d).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const radio = (name: string, value: string, label: string, sub?: string, ratio?: number, free?: number) => {
    const l = document.createElement('label');
    l.className = 'chip';
    const i = document.createElement('input');
    i.type = 'radio'; i.name = name; i.value = value;
    const s = document.createElement('span');
    s.textContent = label;
    if (sub) { const b = document.createElement('small'); b.textContent = sub; s.append(b); }
    if (ratio !== undefined) {
      // Banda de disponibilidad: decorativa; el dato va en texto para lectores de pantalla.
      const band = document.createElement('span');
      band.className = 'band';
      band.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('i');
      fill.style.setProperty('--r', ratio.toFixed(3));
      band.append(fill);
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = `, ${free} horarios libres de ejemplo`;
      s.append(band, sr);
    }
    l.append(i, s);
    return l;
  };

  const refresh = () => {
    const d = val('day'), t = val('time');
    submit.disabled = !(esp.value && doc.value && d && t);
    const parts = esp.value ? [esp.selectedOptions[0]?.dataset.name, doc.value ? doc.selectedOptions[0]?.text : '', d ? fmtLong(d) : '', t ? `${t} h` : ''].filter(Boolean) : [];
    summary.textContent = parts.length ? `Tu selección de ejemplo: ${parts.join(' · ')}.` : 'Todavía no has elegido nada.';
  };

  const renderTimes = () => {
    times.replaceChildren();
    const d = val('day');
    if (!doc.value || !d) { times.hidden = true; refresh(); return; }
    const free = freeSlots(doc.value, d);
    for (const s of free) times.append(radio('time', s, `${s} h`));
    times.hidden = false;
    say(`Hay ${free.length} horarios libres de ejemplo.`);
    refresh();
  };

  const renderDays = () => {
    days.replaceChildren();
    times.replaceChildren();
    times.hidden = true;
    if (!doc.value) { days.hidden = true; refresh(); return; }
    for (const d of nextDays(new Date())) {
      const iso = isoDate(d);
      days.append(radio('day', iso, d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', ''), d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', ''), availabilityRatio(doc.value, iso), freeSlots(doc.value, iso).length));
    }
    days.hidden = false;
    void motion().then((m) => m.bands(days));
    refresh();
  };

  esp.addEventListener('change', () => {
    doc.replaceChildren(new Option(esp.value ? 'Elige un médico' : 'Elige primero una especialidad', ''));
    for (const o of allDocs.filter((x) => x.esp === esp.value)) { const op = new Option(o.text, o.value); op.dataset.esp = o.esp; doc.add(op); }
    doc.disabled = !esp.value;
    if (doc.options.length === 2) doc.selectedIndex = 1;
    renderDays();
  });
  doc.addEventListener('change', renderDays);
  days.addEventListener('change', renderTimes);
  times.addEventListener('change', refresh);

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = val('day'), t = val('time');
    if (!esp.value || !doc.value || !d || !t) return;
    const price = Number(esp.selectedOptions[0]?.dataset.price ?? 0);
    done.querySelector('[data-result]')!.textContent = `${esp.selectedOptions[0]?.dataset.name} con ${doc.selectedOptions[0]?.text}, ${fmtLong(d)} a las ${t} h. Consulta de ejemplo: $${price.toLocaleString('es-MX')} MXN.`;
    f.hidden = true;
    done.hidden = false;
    const h = done.querySelector<HTMLElement>('h2')!;
    h.tabIndex = -1;
    h.focus();
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    f.reset();
    doc.replaceChildren(new Option('Elige primero una especialidad', ''));
    doc.disabled = true;
    days.replaceChildren();
    days.hidden = true;
    times.replaceChildren();
    times.hidden = true;
    done.hidden = true;
    f.hidden = false;
    refresh();
    esp.focus();
  });

  f.hidden = false;
  refresh();
}
