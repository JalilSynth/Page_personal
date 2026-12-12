/**
 * JS de «Academia Polar» (sitio de muestra): filtro de cursos e inscripción SIMULADA. No guarda nada (ni localStorage),
 * no hace ninguna petición y no envía datos a ningún lado. Cada parte solo se activa si la página trae su formulario.
 * Va inline en el HTML (con hash en la CSP) y no toca el chunk del hero.
 */
import { countText, matches } from '../lib/academia-polar-logic';

const live = document.querySelector<HTMLElement>('[data-live]');
const say = (m: string) => { if (live) live.textContent = m; };
const params = new URLSearchParams(location.search);

/* ---- Filtro de cursos ---- */
const filters = document.querySelector<HTMLFormElement>('form[data-filters]');
if (filters) {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-courses] > .course')];
  const count = document.querySelector<HTMLElement>('[data-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const val = (n: string) => (filters.elements.namedItem(n) as RadioNodeList).value;
  const pick = (n: string, v: string | null) => {
    if (!v) return;
    const r = filters.querySelector<HTMLInputElement>(`input[name="${n}"][value="${CSS.escape(v)}"]`);
    if (r) r.checked = true;
  };
  const apply = (announce: boolean) => {
    const l = val('nivel'), s = val('materia');
    let n = 0;
    for (const c of cards) {
      const ok = matches(l, s, c.dataset.level!, c.dataset.subject!);
      c.hidden = !ok;
      if (ok) n++;
    }
    count.textContent = countText(n);
    empty.hidden = n > 0;
    if (announce) say(countText(n));
  };
  filters.addEventListener('change', () => apply(true));
  filters.addEventListener('submit', (e) => e.preventDefault());
  pick('nivel', params.get('nivel'));
  pick('materia', params.get('materia'));
  count.removeAttribute('aria-hidden');
  filters.hidden = false;
  apply(false);
}

/* ---- Movimiento de la portada (osito 3D, ruta del temario, lugares libres y quiz): módulo aparte, tras `load` y en reposo ---- */
if (document.querySelector('[data-oso], [data-ruta], [data-cupo], [data-quiz]')) {
  const cargar = () => { void import('./academia-polar-motion'); };
  const reposo = () => { if ('requestIdleCallback' in window) window.requestIdleCallback(cargar, { timeout: 2500 }); else setTimeout(cargar, 300); };
  if (document.readyState === 'complete') reposo(); else addEventListener('load', reposo, { once: true });
}

/* ---- Inscripción simulada ---- */
const form = document.querySelector<HTMLFormElement>('form[data-enroll]');
if (form) {
  const f = form;
  const alumno = f.querySelector<HTMLInputElement>('#en-alumno')!;
  const nivel = f.querySelector<HTMLSelectElement>('#en-nivel')!;
  const curso = f.querySelector<HTMLSelectElement>('#en-curso')!;
  const horario = f.querySelector<HTMLSelectElement>('#en-horario')!;
  const summary = f.querySelector<HTMLElement>('[data-summary]')!;
  const done = document.querySelector<HTMLElement>('[data-done]')!;
  const cursoAll = [...curso.options].slice(1);
  const horarioAll = [...horario.options].slice(1);
  const cursoHead = curso.options[0]!;
  const horarioHead = horario.options[0]!;
  const text = (s: HTMLSelectElement) => s.selectedOptions[0]?.textContent ?? '';

  const setErr = (key: string, el: HTMLElement, msg: string) => {
    const e = f.querySelector<HTMLElement>(`[data-err="${key}"]`)!;
    e.textContent = msg; e.hidden = !msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const fill = (sel: HTMLSelectElement, head: HTMLOptionElement, headText: string, opts: HTMLOptionElement[]) => {
    head.textContent = headText;
    sel.replaceChildren(head, ...opts);
    sel.value = '';
    sel.disabled = opts.length === 0;
  };
  const refresh = () => {
    const parts = [alumno.value.trim() && `Alumno: ${alumno.value.trim()}`, nivel.value && text(nivel), curso.value && text(curso), horario.value && text(horario)].filter(Boolean);
    summary.textContent = parts.length ? `Tu selección de ejemplo: ${parts.join(' · ')}.` : 'Todavía no has elegido nada.';
  };
  const onNivel = () => {
    const opts = nivel.value ? cursoAll.filter((o) => o.dataset.level === nivel.value) : [];
    fill(curso, cursoHead, nivel.value ? 'Elige un curso' : 'Primero elige un nivel', opts);
    fill(horario, horarioHead, 'Primero elige un curso', []);
    if (nivel.value) say(`${opts.length} cursos de ejemplo en este nivel.`);
    refresh();
  };
  const onCurso = () => {
    const opts = curso.value ? horarioAll.filter((o) => o.dataset.course === curso.value) : [];
    fill(horario, horarioHead, curso.value ? 'Elige un horario' : 'Primero elige un curso', opts);
    if (curso.value) say(`${opts.length} horarios de ejemplo para este curso.`);
    refresh();
  };
  nivel.addEventListener('change', () => { setErr('nivel', nivel, ''); onNivel(); });
  curso.addEventListener('change', () => { setErr('curso', curso, ''); onCurso(); });
  horario.addEventListener('change', () => { setErr('horario', horario, ''); refresh(); });
  alumno.addEventListener('input', () => { if (alumno.value.trim()) setErr('alumno', alumno, ''); refresh(); });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const checks: [string, HTMLInputElement | HTMLSelectElement, string][] = [
      ['alumno', alumno, alumno.value.trim() ? '' : 'Escribe un nombre (puede ser inventado).'],
      ['nivel', nivel, nivel.value ? '' : 'Elige un nivel.'],
      ['curso', curso, curso.value ? '' : 'Elige un curso.'],
      ['horario', horario, horario.value ? '' : 'Elige un horario.'],
    ];
    let first: HTMLElement | null = null;
    for (const [k, el, m] of checks) { setErr(k, el, m); if (m && !first) first = el; }
    if (first) { first.focus(); return; }
    done.querySelector('[data-result]')!.textContent = `${alumno.value.trim()}: ${text(curso)}. ${text(horario)}.`;
    f.hidden = true;
    done.hidden = false;
    const h = done.querySelector<HTMLElement>('h2')!;
    h.tabIndex = -1;
    h.focus();
  });
  done.querySelector('[data-again]')?.addEventListener('click', () => {
    f.reset();
    for (const [k, el] of [['alumno', alumno], ['nivel', nivel], ['curso', curso], ['horario', horario]] as const) setErr(k, el, '');
    onNivel();
    done.hidden = true;
    f.hidden = false;
    alumno.focus();
  });

  const pre = params.get('curso');
  const target = pre ? cursoAll.find((o) => o.value === pre) : undefined;
  if (target) { nivel.value = target.dataset.level!; onNivel(); curso.value = target.value; onCurso(); }
  f.hidden = false;
  refresh();
}
