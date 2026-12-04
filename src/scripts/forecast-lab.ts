/**
 * Isla de la demo `forecast-lab`. Genera la serie sintética, corre el modelo y el backtest con lo
 * que mueve la persona (horizonte, ventanas, origen, modelo, método y nivel del intervalo) y redibuja.
 * Sin dependencias; chunk propio, solo en /demos/forecast-lab.
 */
import { generateDemand, monthLabel, originRange, runLab, type IntervalMethod, type Level, type ModelId } from '../lib/forecast';
import { makeFcFmt, renderFcChart, renderFcMetrics, renderFcSummary, renderFcTable, type FcState } from '../lib/forecast-view';
import { fill } from '../lib/text';
import type { FcLabels } from '../i18n/demos';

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

  let width = out('chart').clientWidth || 720;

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

  const draw = (chartOnly = false) => {
    const s = read();
    const lab = runLab(y, s.model, s);
    out('chart').innerHTML = renderFcChart(y, lab, s, L, fmt, width);
    if (chartOnly) return;
    out('metrics').innerHTML = renderFcMetrics(lab, s, L, fmt);
    out('table').innerHTML = renderFcTable(y, lab, s, L, fmt);
    out('summary').textContent = renderFcSummary(lab, s, L, fmt);
    out('hv').textContent = `${s.horizon} ${L.months}`;
    out('wv').textContent = String(s.windows);
    const label = monthLabel(s.origin - 1);
    out('ov').textContent = label;
    oIn.setAttribute('aria-valuetext', label);
    out('levelname').textContent = `${fill(L.interval, { n: s.level })} · ${s.method === 'conformal' ? L.conformal : L.normal}`;
    out('baseline-legend').hidden = s.model !== 'hw';
  };

  root.addEventListener('input', () => draw());
  root.addEventListener('change', () => draw());

  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const w = out('chart').clientWidth;
      if (w && Math.abs(w - width) > 2) {
        width = w;
        draw(true);
      }
    });
  }).observe(out('chart'));

  draw();
}
