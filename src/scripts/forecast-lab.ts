/**
 * Isla de la demo `forecast-lab`. Genera la serie sintética, corre el modelo y el backtest con lo
 * que mueve la persona (origen, horizonte, ventanas, modelo, método y nivel del intervalo) y redibuja.
 * El origen se mueve arrastrando la gráfica, con el deslizador o con «Recorrer el tiempo».
 * Sin dependencias; chunk propio, solo en /demos/forecast-lab.
 */
import { generateDemand, originRange, runLab, type IntervalMethod, type LabResult, type Level, type ModelId } from '../lib/forecast';
import { closedGeom, fcLayout, geomOf, lerpGeom, makeFcFmt, readFcMonth, renderFcChart, renderFcFolds, renderFcMetrics, renderFcSummary, renderFcTable, type FcGeom, type FcState } from '../lib/forecast-view';
import { fill } from '../lib/text';
import type { FcLabels } from '../i18n/demos';

const STEP_MS = 520;

export function initForecast(): void {
  const root = document.querySelector<HTMLElement>('[data-fc]');
  if (!root) return;
  const L = JSON.parse(root.dataset.labels ?? '{}') as FcLabels;
  const fmt = makeFcFmt(root.dataset.locale ?? 'en-US');
  const y = generateDemand();
  const out = (k: string) => root.querySelector<HTMLElement>(`[data-out="${k}"]`)!;
  const input = (name: string) => root.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
  const checked = (name: string) => root.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value;
  const hIn = input('horizon');
  const wIn = input('windows');
  const oIn = input('origin');
  const chart = out('chart');
  const tip = out('tip');
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let width = chart.clientWidth || 1280;
  let state!: FcState;
  let lab!: LabResult;
  let shown: FcGeom | null = null; // lo que está dibujado ahora mismo
  let frame = 0;
  let settle = 0;
  let timer = 0;

  const read = (): FcState => {
    const horizon = Number(hIn.value);
    const windows = Number(wIn.value);
    const { min, max } = originRange(y.length, horizon, windows);
    oIn.min = String(min);
    oIn.max = String(max);
    const origin = Math.max(min, Math.min(max, Number(oIn.value)));
    oIn.value = String(origin);
    return { model: checked('model') as ModelId, level: Number(checked('level')) as Level, method: checked('method') as IntervalMethod, horizon, windows, origin };
  };

  const paint = (g: FcGeom) => {
    shown = g;
    chart.innerHTML = renderFcChart(y, lab, state, L, fmt, width, g);
  };

  /** Pasa de lo dibujado al estado nuevo; interrumpible: siempre parte de lo que se ve. */
  const morph = (ms: number) => {
    cancelAnimationFrame(frame);
    const to = geomOf(lab, state);
    const from = shown;
    if (!from || calm.matches || ms === 0) return paint(to);
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      paint(t === 1 ? to : lerpGeom(from, to, 1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  const track = (el: HTMLInputElement) => el.style.setProperty('--p', `${((Number(el.value) - Number(el.min)) / Math.max(1, Number(el.max) - Number(el.min))) * 100}%`);

  const draw = (ms = 260) => {
    state = read();
    lab = runLab(y, state.model, state);
    tip.hidden = true;
    morph(ms);
    const s = state;
    out('metrics').innerHTML = renderFcMetrics(lab, s, L, fmt);
    out('folds').innerHTML = renderFcFolds(y, lab, s, L, fmt);
    out('folds-lead').textContent = fill(L.foldsLead, { w: s.windows });
    out('table').innerHTML = renderFcTable(lab, s, L, fmt);
    out('hv').textContent = `${s.horizon} ${L.months}`;
    out('wv').textContent = String(s.windows);
    const label = fmt.month(s.origin - 1);
    out('ov').textContent = label;
    oIn.setAttribute('aria-valuetext', label);
    out('levelname').textContent = `${fill(L.interval, { n: s.level })} · ${s.method === 'conformal' ? L.conformal : L.normal}`;
    out('baseline-legend').hidden = s.model !== 'hw';
    [hIn, wIn, oIn].forEach(track);
    // El resumen para lector de pantalla espera a que termine el movimiento.
    clearTimeout(settle);
    settle = window.setTimeout(() => (out('summary').textContent = renderFcSummary(lab, s, L, fmt)), 350);
  };

  /* ---------- recorrer el tiempo ---------- */
  const stop = () => {
    clearInterval(timer);
    timer = 0;
    play.querySelector('[data-play-label]')!.textContent = L.play;
    play.classList.remove('is-on');
  };
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (oIn.value === oIn.max) {
      oIn.value = oIn.min;
      draw(500);
    }
    play.querySelector('[data-play-label]')!.textContent = L.pause;
    play.classList.add('is-on');
    timer = window.setInterval(() => {
      if (document.hidden) return;
      oIn.value = String(Number(oIn.value) + 1);
      draw(STEP_MS - 120);
      if (oIn.value === oIn.max) stop();
    }, STEP_MS);
  });

  root.addEventListener('input', () => {
    stop();
    draw();
  });

  /* ---------- arrastrar el origen y leer un mes ---------- */
  let dragging = false;
  const monthAt = (e: PointerEvent) => fcLayout(width, y.length).at(e.clientX - chart.getBoundingClientRect().left);
  const dragTo = (e: PointerEvent) => {
    const next = String(Math.max(Number(oIn.min), Math.min(Number(oIn.max), Math.round(monthAt(e) + 0.5))));
    if (next === oIn.value) return;
    oIn.value = next;
    draw(120);
  };
  chart.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    stop();
    dragging = true;
    chart.setPointerCapture(e.pointerId);
    chart.classList.add('is-drag');
    dragTo(e);
  });
  const end = () => {
    dragging = false;
    chart.classList.remove('is-drag');
  };
  chart.addEventListener('pointerup', end);
  chart.addEventListener('pointercancel', end);
  chart.addEventListener('pointerleave', () => (tip.hidden = true));
  chart.addEventListener('pointermove', (e) => {
    if (dragging) return dragTo(e);
    if (e.pointerType !== 'mouse') return;
    const K = fcLayout(width, y.length);
    const i = Math.round(monthAt(e));
    if (i < K.start || i >= y.length) {
      tip.hidden = true;
      return;
    }
    tip.replaceChildren(
      ...readFcMonth(i, y, lab, state, L, fmt).map(([k, v], n) => {
        const p = document.createElement('p');
        if (n === 0) {
          const b = document.createElement('strong');
          b.textContent = k;
          p.append(b);
        } else {
          const a = document.createElement('span');
          a.textContent = k;
          const b = document.createElement('b');
          b.textContent = v;
          p.append(a, b);
        }
        return p;
      }),
    );
    tip.hidden = false;
    const px = K.x(i);
    const flip = px > width - 230;
    tip.style.transform = `translate(${Math.round(flip ? px - tip.offsetWidth - 14 : px + 14)}px, ${K.t}px)`;
  });

  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const w = chart.clientWidth;
      if (w && Math.abs(w - width) > 2) {
        width = w;
        morph(0);
      }
    });
  }).observe(chart);

  // Entrada: el abanico se abre una vez.
  state = read();
  lab = runLab(y, state.model, state);
  if (!calm.matches) shown = closedGeom(geomOf(lab, state));
  draw(900);
}
