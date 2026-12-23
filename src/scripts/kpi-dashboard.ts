/**
 * Isla de la demo `kpi-dashboard`. Genera los datos sintéticos con semilla fija, lee los filtros
 * (periodo y canales) y redibuja cifras, gráfica, tablas y cohortes. Sin dependencias; vive en su
 * propio chunk y solo se carga en /demos/kpi-dashboard.
 */
import { CHANNELS, generateKpiData, type Channel, type Filters, type PeriodId } from '../lib/kpi-data';
import { TREND_M, makeFmt, renderChannels, renderCohorts, renderLedger, renderSlice, renderSummary, renderTrend, renderWeekTable } from '../lib/kpi-view';
import type { KpiLabels } from '../i18n/demos';

export function initKpi(): void {
  const root = document.querySelector<HTMLElement>('[data-kpi]');
  if (!root) return;
  const L = JSON.parse(root.dataset.labels ?? '{}') as KpiLabels;
  const fmt = makeFmt(root.dataset.locale ?? 'en-US');
  const data = generateKpiData();
  const out = (k: string) => root.querySelector<HTMLElement>(`[data-out="${k}"]`)!;
  const slider = root.querySelector<HTMLInputElement>('[data-inspect]')!;
  const periods = [...root.querySelectorAll<HTMLInputElement>('input[name="period"]')];
  const chans = [...root.querySelectorAll<HTMLInputElement>('input[name="channel"]')];

  const back = root.querySelector<HTMLButtonElement>('[data-all]')!;

  const filters = (): Filters => ({
    period: (periods.find((p) => p.checked)?.value ?? '6m') as PeriodId,
    channels: chans.filter((c) => c.checked).map((c) => c.value as Channel),
  });

  let width = out('trend').clientWidth || 720;
  const drawTrend = (f: Filters) => {
    slider.style.setProperty('--p', `${(Number(slider.value) / Math.max(1, Number(slider.max))) * 100}%`);
    const t = renderTrend(data, f, L, fmt, width, Number(slider.value));
    out('trend').innerHTML = t.svg;
    out('readout').innerHTML = t.readout;
    return t.weeks;
  };

  const drawAll = (resetInspect: boolean) => {
    const f = filters();
    out('ledger').innerHTML = renderLedger(data, f, L, fmt);
    out('channels').innerHTML = renderChannels(data, f, L, fmt);
    out('slice').innerHTML = renderSlice(data, f, L, fmt);
    back.hidden = f.channels.length === CHANNELS.length;
    out('cohorts').innerHTML = renderCohorts(data, f, L, fmt);
    out('weeks').innerHTML = renderWeekTable(data, f, L, fmt);
    out('summary').textContent = renderSummary(data, f, L, fmt);
    const weeks = renderTrend(data, f, L, fmt, width, 0).weeks;
    slider.max = String(weeks - 1);
    if (resetInspect) slider.value = String(weeks - 1);
    drawTrend(f);
  };

  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'channel' && !chans.some((c) => c.checked)) {
      t.checked = true; // siempre queda un canal activo
      return;
    }
    if (t.name === 'period' || t.name === 'channel') drawAll(true);
  });
  // Tocar un gajo deja solo ese canal. Es un atajo de los filtros de arriba, que cubren teclado y lector.
  const only = (c: Channel | null) => {
    for (const el of chans) el.checked = c === null || el.value === c;
    drawAll(true);
  };
  out('slice').addEventListener('click', (e) => {
    const c = (e.target as Element).closest<SVGGElement>('[data-channel]')?.dataset.channel as Channel | undefined;
    if (c) only(filters().channels.length === 1 ? null : c);
  });
  back.addEventListener('click', () => {
    only(null);
    chans[0]!.focus();
  });
  slider.addEventListener('input', () => drawTrend(filters()));

  // El cursor sobre la gráfica mueve el mismo control que el teclado.
  out('trend').addEventListener('pointermove', (e) => {
    const svg = out('trend').querySelector('svg');
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const w = box.width;
    const n = Number(slider.max) + 1;
    const k = Math.round(((e.clientX - box.left - TREND_M.l) / Math.max(w - TREND_M.l - TREND_M.r, 1)) * (n - 1));
    const next = String(Math.max(0, Math.min(n - 1, k)));
    if (next !== slider.value) {
      slider.value = next;
      drawTrend(filters());
    }
  });

  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const w = out('trend').clientWidth;
      if (w && Math.abs(w - width) > 2) {
        width = w;
        drawTrend(filters());
      }
    });
  }).observe(out('trend'));

  drawAll(true);
}

