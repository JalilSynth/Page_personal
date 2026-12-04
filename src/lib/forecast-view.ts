/** Dibujo de la demo `forecast-lab` (HTML/SVG como texto), en el build y en el navegador. */
import { compact, bandPath, esc, linePath, niceTicks, scaleLinear } from './chart';
import { intervalOf, monthLabel, type IntervalMethod, type Level, type LabResult, type ModelId } from './forecast';
import { fill } from './text';
import type { FcLabels } from '../i18n/demos';

export interface FcState {
  model: ModelId;
  level: Level;
  method: IntervalMethod;
  horizon: number;
  windows: number;
  origin: number;
}

export interface FcFmt {
  loc: string;
  num: (v: number) => string;
  pct0: (v: number) => string;
  pct1: (v: number) => string;
  d2: (v: number) => string;
}

export function makeFcFmt(loc: string): FcFmt {
  const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const p0 = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0 });
  const p1 = new Intl.NumberFormat(loc, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const d2 = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { loc, num: (v) => num.format(v), pct0: (v) => p0.format(v), pct1: (v) => p1.format(v), d2: (v) => d2.format(v) };
}

const M = { l: 52, r: 14, t: 14, b: 28 };
const H = 300;
const WINDOW_BACK = 36;

const modelName = (m: ModelId, L: FcLabels) => (m === 'hw' ? L.hw : L.snaive);
const methodName = (m: IntervalMethod, L: FcLabels) => (m === 'conformal' ? L.conformal : L.normal);

export function renderFcChart(y: number[], lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt, width: number): string {
  const w = Math.max(280, Math.round(width));
  const start = Math.max(0, s.origin - WINDOW_BACK);
  const end = s.origin + s.horizon - 1;
  const fold = lab.model.folds[lab.model.folds.length - 1]!;
  const base = lab.baseline.folds[lab.baseline.folds.length - 1]!;
  const iv = intervalOf(fold, s.method);
  const lo = s.level === 80 ? iv.lo80 : iv.lo95;
  const hi = s.level === 80 ? iv.hi80 : iv.hi95;
  const vals = [...y.slice(start, end + 1), ...hi, ...fold.forecast.point];
  const ticks = niceTicks(0, Math.max(...vals), 5);
  const top = ticks[ticks.length - 1]!;
  const x = scaleLinear(start, end, M.l, w - M.r);
  const yy = scaleLinear(0, top, H - M.b, M.t);
  const P = (i: number, v: number): [number, number] => [x(i), yy(v)];

  const grid = ticks
    .map((t) => `<line class="ch-grid" x1="${M.l}" x2="${w - M.r}" y1="${yy(t).toFixed(1)}" y2="${yy(t).toFixed(1)}"/><text class="ch-tick" x="${M.l - 8}" y="${(yy(t) + 4).toFixed(1)}" text-anchor="end">${esc(compact(t, fmt.loc))}</text>`)
    .join('');
  const nx = w < 480 ? 3 : 5;
  const xs = Array.from({ length: nx }, (_, k) => Math.round(start + (k * (end - start)) / (nx - 1)));
  const xl = xs
    .map((i, k) => `<text class="ch-tick" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${k === 0 ? 'start' : k === nx - 1 ? 'end' : 'middle'}">${monthLabel(i)}</text>`)
    .join('');

  const hist = linePath(y.slice(start, s.origin).map((v, k) => P(start + k, v)));
  const after = linePath([P(s.origin - 1, y[s.origin - 1]!), ...fold.actual.map((v, k) => P(s.origin + k, v))]);
  const fpts: Array<[number, number]> = fold.forecast.point.map((v, k) => P(s.origin + k, v));
  const fline = linePath([P(s.origin - 1, y[s.origin - 1]!), ...fpts]);
  const band = bandPath(
    hi.map((v, k) => P(s.origin + k, v)),
    lo.map((v, k) => P(s.origin + k, v)),
  );
  const bline = s.model === 'hw' ? linePath([P(s.origin - 1, y[s.origin - 1]!), ...base.forecast.point.map((v, k) => P(s.origin + k, v))]) : '';
  const ox = x(s.origin - 0.5).toFixed(1);
  const aria = `${L.chartTitle}: ${monthLabel(start)} - ${monthLabel(end)}. ${L.originMark} ${monthLabel(s.origin - 1)}, ${modelName(s.model, L)}.`;
  return `<svg class="chart" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${esc(aria)}">
    ${grid}${xl}
    <line class="ch-origin" x1="${ox}" x2="${ox}" y1="${M.t}" y2="${H - M.b}"/>
    <text class="ch-origin-label" x="${(Number(ox) - 6).toFixed(1)}" y="${M.t + 10}" text-anchor="end">${esc(L.originMark)}</text>
    <path class="ch-band" d="${band}"/>
    ${bline ? `<path class="ch-base" d="${bline}"/>` : ''}
    <path class="ch-after" d="${after}"/>
    <path class="ch-hist" d="${hist}"/>
    <path class="ch-fc" d="${fline}"/>
    ${fpts.map((p) => `<circle class="ch-fc-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3"/>`).join('')}
  </svg>`;
}

export function renderFcMetrics(lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): string {
  const m = lab.model.metrics;
  const b = lab.baseline.metrics;
  const gain = s.model === 'snaive' ? L.gainSame : lab.gain >= 0 ? fill(L.gainBetter, { p: fmt.pct0(lab.gain) }) : fill(L.gainWorse, { p: fmt.pct0(-lab.gain) });
  const gainTone = s.model === 'snaive' ? 'flat' : lab.gain >= 0 ? 'good' : 'bad';
  const sel = (lvl: Level) => (s.method === 'conformal' ? (lvl === 80 ? m.ccov80 : m.ccov95) : lvl === 80 ? m.cov80 : m.cov95);
  const nom = s.level / 100;
  const dev = sel(s.level) - nom;
  const calib =
    dev < -0.05 ? fill(L.under, { c: fmt.pct0(sel(s.level)), n: fmt.pct0(nom) }) : dev > 0.05 ? fill(L.over, { c: fmt.pct0(sel(s.level)), n: fmt.pct0(nom) }) : L.ok;
  const calibTone = Math.abs(dev) <= 0.05 ? 'good' : 'warn';
  const item = (name: string, val: string, note: string, extra = '') =>
    `<li class="stat"><p class="stat__name">${esc(name)}</p><p class="stat__val">${esc(val)}</p>${extra ? `<p class="stat__extra">${extra}</p>` : ''}<p class="stat__note">${esc(note)}</p></li>`;
  const cell = (v: number, lvl: Level, on: boolean) => {
    const d = Math.abs(v - lvl / 100) <= 0.05;
    return `<td class="num${on ? ' is-sel' : ''}"><span class="tone tone--${d ? 'good' : 'warn'}">${esc(fmt.pct0(v))}</span></td>`;
  };
  const row = (lvl: Level) =>
    `<tr${lvl === s.level ? ' class="is-level"' : ''}><th scope="row">${esc(fill(L.nominal, { n: lvl }))}</th>${cell(lvl === 80 ? m.cov80 : m.cov95, lvl, s.method === 'normal')}${cell(lvl === 80 ? m.ccov80 : m.ccov95, lvl, s.method === 'conformal')}</tr>`;
  return `<p class="lead-sm">${esc(fill(L.metricsLead, { w: s.windows, h: s.horizon, p: m.points }))}</p>
  <ul class="stats">
    ${item(L.wape, fmt.pct1(m.wape), L.wapeNote, `<span class="tone tone--${gainTone}">${esc(gain)}</span>`)}
    ${item(L.baseline, fmt.pct1(b.wape), L.baselineNote)}
    ${item(L.mase, Number.isFinite(m.mase) ? fmt.d2(m.mase) : '—', L.maseNote)}
  </ul>
  <h3 class="cov-title">${esc(L.covTitle)}</h3>
  <div class="tablewrap"><table class="cov">
    <caption class="sr-only">${esc(L.covTitle)}</caption>
    <thead><tr><th scope="col">${esc(L.covNominal)}</th><th scope="col" class="num">${esc(L.normal)}</th><th scope="col" class="num">${esc(L.conformal)}</th></tr></thead>
    <tbody>${row(80)}${row(95)}</tbody>
  </table></div>
  <p class="stat__note">${esc(fill(L.covObserved, { p: m.points }))} ${esc(fill(m.calShort ? L.calShort : L.calN, { n: m.calN }))}</p>
  <p class="calib tone tone--${calibTone}">${esc(methodName(s.method, L))}: ${esc(calib)}</p>`;
}

export function renderFcTable(y: number[], lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): string {
  const fold = lab.model.folds[lab.model.folds.length - 1]!;
  const iv = intervalOf(fold, s.method);
  const lo = s.level === 80 ? iv.lo80 : iv.lo95;
  const hi = s.level === 80 ? iv.hi80 : iv.hi95;
  void y;
  const rows = fold.actual
    .map((a, k) => {
      const inside = a >= lo[k]! && a <= hi[k]!;
      return `<tr><th scope="row">${monthLabel(s.origin + k)}</th><td class="num">${fmt.num(a)}</td><td class="num">${fmt.num(fold.forecast.point[k]!)}</td><td class="num">${fmt.num(lo[k]!)}</td><td class="num">${fmt.num(hi[k]!)}</td><td>${esc(inside ? L.yes : L.no)}</td></tr>`;
    })
    .join('');
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(L.tableToggle)}"><table>
    <caption class="sr-only">${esc(fill(L.interval, { n: s.level }))} · ${esc(methodName(s.method, L))}</caption>
    <thead><tr><th scope="col">${esc(L.month)}</th><th scope="col" class="num">${esc(L.real)}</th><th scope="col" class="num">${esc(L.point)}</th><th scope="col" class="num">${esc(L.low)}</th><th scope="col" class="num">${esc(L.high)}</th><th scope="col">${esc(L.inside)}</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

export function renderFcSummary(lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): string {
  const m = lab.model.metrics;
  return fill(L.summary, {
    model: modelName(s.model, L),
    origin: monthLabel(s.origin - 1),
    h: s.horizon,
    w: s.windows,
    wape: fmt.pct1(m.wape),
    base: fmt.pct1(lab.baseline.metrics.wape),
    mase: Number.isFinite(m.mase) ? fmt.d2(m.mase) : '—',
    method: methodName(s.method, L),
    c80: fmt.pct0(s.method === 'conformal' ? m.ccov80 : m.cov80),
    c95: fmt.pct0(s.method === 'conformal' ? m.ccov95 : m.cov95),
  });
}
