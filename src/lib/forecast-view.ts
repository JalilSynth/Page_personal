/**
 * Dibujo de la demo `forecast-lab` (HTML/SVG como texto), en el build y en el navegador.
 * La gráfica ocupa toda la serie: a la izquierda del origen, lo que el modelo ve (fondo claro); a la
 * derecha, lo que aún no puede ver (fondo oscuro) con el abanico del pronóstico y lo que pasó.
 */
import { compact, bandPath, esc, linePath, niceTicks, scaleLinear } from './chart';
import { SERIES_START, intervalOf, wape, type IntervalMethod, type Level, type LabResult, type ModelId } from './forecast';
import { fill, isolate } from './text';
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
  /** Mes i de la serie, «nov 2025». */
  month: (i: number) => string;
}

export function makeFcFmt(loc: string): FcFmt {
  const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const p0 = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0 });
  const p1 = new Intl.NumberFormat(loc, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const d2 = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mo = new Intl.DateTimeFormat(loc, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  return {
    loc,
    num: (v) => num.format(v),
    pct0: (v) => p0.format(v),
    pct1: (v) => p1.format(v),
    d2: (v) => d2.format(v),
    month: (i) => mo.format(new Date(Date.UTC(SERIES_START.year, SERIES_START.month + i, 1))),
  };
}

const modelName = (m: ModelId, L: FcLabels) => (m === 'hw' ? L.hw : L.snaive);
const methodName = (m: IntervalMethod, L: FcLabels) => (m === 'conformal' ? L.conformal : L.normal);

/* ---------- gráfica principal ---------- */

/** Números de la gráfica: lo único que se interpola al pasar de un estado a otro. */
export interface FcGeom {
  origin: number;
  point: number[];
  base: number[];
  lo80: number[];
  hi80: number[];
  lo95: number[];
  hi95: number[];
}

export function geomOf(lab: LabResult, s: FcState): FcGeom {
  const fold = lab.model.folds.at(-1)!;
  const iv = intervalOf(fold, s.method);
  return { origin: s.origin, point: fold.forecast.point, base: lab.baseline.folds.at(-1)!.forecast.point, lo80: iv.lo80, hi80: iv.hi80, lo95: iv.lo95, hi95: iv.hi95 };
}

/** Abanico cerrado: el intervalo mide cero. Es el punto de partida de la animación de entrada. */
export const closedGeom = (g: FcGeom): FcGeom => ({ ...g, lo80: g.point, hi80: g.point, lo95: g.point, hi95: g.point });

export function lerpGeom(a: FcGeom, b: FcGeom, t: number): FcGeom {
  const n = (x: number, y: number) => x + (y - x) * t;
  const v = (x: number[], y: number[]) => y.map((q, i) => n(x[Math.min(i, x.length - 1)] ?? q, q));
  return {
    origin: n(a.origin, b.origin),
    point: v(a.point, b.point),
    base: v(a.base, b.base),
    lo80: v(a.lo80, b.lo80),
    hi80: v(a.hi80, b.hi80),
    lo95: v(a.lo95, b.lo95),
    hi95: v(a.hi95, b.hi95),
  };
}

/** Medidas de la gráfica según su ancho; las usa también el arrastre del origen. */
export function fcLayout(width: number, n: number) {
  const w = Math.max(300, Math.round(width));
  const small = w < 720;
  // Márgenes alineados con .wrap (76rem) en pantallas anchas.
  const side = Math.max(16, (w - 1216) / 2);
  const l = side + 40;
  const r = w - side - 8;
  const start = small ? n - 48 : 0;
  const x = scaleLinear(start, n - 1, l, r);
  return { w, h: small ? 380 : 440, t: small ? 72 : 84, b: 48, l, r, start, small, x, at: (px: number) => start + ((px - l) / (r - l)) * (n - 1 - start) };
}

export function renderFcChart(y: number[], lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt, width: number, geom: FcGeom = geomOf(lab, s)): string {
  const K = fcLayout(width, y.length);
  const { w, h, x, small } = K;
  // Eje fijo mientras el intervalo quepa: al arrastrar, la serie no brinca.
  const lo = Math.min(Math.min(...y) * 0.82, ...geom.lo95);
  const hi = Math.max(Math.max(...y) * 1.1, ...geom.hi95);
  const ticks = niceTicks(lo, hi, 5).filter((t) => t >= lo && t <= hi);
  const yy = scaleLinear(lo, hi, h - K.b, K.t);
  const bottom = h - K.b;
  const o = s.origin;
  const P = (i: number, v: number): [number, number] => [x(i), yy(v)];
  // El pronóstico viaja con el origen interpolado.
  const F = (k: number, v: number): [number, number] => [x(geom.origin + k), yy(v)];
  const ox = x(geom.origin - 0.5);
  const anchor: [number, number] = [x(geom.origin - 1), yy(y[o - 1]!)];

  const grid = ticks
    .map((t) => `<line class="ch-grid" x1="${K.l}" x2="${w}" y1="${yy(t).toFixed(1)}" y2="${yy(t).toFixed(1)}"/><text class="ch-tick" x="${K.l - 8}" y="${(yy(t) + 4).toFixed(1)}" text-anchor="end">${esc(compact(t, fmt.loc))}</text>`)
    .join('');
  // Una marca por diciembre (la serie empieza en diciembre); se omite la que choca con la etiqueta del origen.
  const years: string[] = [];
  for (let i = K.start; i < y.length; i += 12) {
    if (Math.abs(x(i) - ox) < (small ? 92 : 74)) continue;
    years.push(`<text class="ch-tick${x(i) > ox ? ' on-dark' : ''}" x="${x(i).toFixed(1)}" y="${h - 18}" text-anchor="${i === K.start ? 'start' : 'middle'}">${esc(small ? fmt.month(i).replace(/^\D+/, '') : fmt.month(i))}</text>`);
  }

  const hist = linePath(y.slice(K.start, o).map((v, k) => P(K.start + k, v)));
  const rest = linePath(y.slice(o - 1).map((v, k) => P(o - 1 + k, v)));
  const band = (hi: number[], lo: number[]) => bandPath([anchor, ...hi.map((v, k) => F(k, v))], [anchor, ...lo.map((v, k) => F(k, v))]);
  const [sLo, sHi] = s.level === 80 ? [geom.lo80, geom.hi80] : [geom.lo95, geom.hi95];
  const edge = (v: number[]) => linePath([anchor, ...v.map((q, k) => F(k, q))]);
  const actual = lab.model.folds.at(-1)!.actual;
  const dots = actual
    .map((v, k) => {
      const inside = v >= sLo[k]! && v <= sHi[k]!;
      const [cx, cy] = P(o + k, v);
      return `<circle class="ch-real${inside ? '' : ' is-out'}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${inside ? 4.5 : 5.5}"/>`;
    })
    .join('');
  const aria = `${L.chartTitle}: ${fmt.month(K.start)} - ${fmt.month(y.length - 1)}. ${L.originMark} ${fmt.month(o - 1)}, ${modelName(s.model, L)}.`;
  const pill = Math.min(Math.max(ox, K.l + 24), w - 52);
  const roomRight = w - ox > 170;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">
    <rect class="ch-future" x="${ox.toFixed(1)}" y="0" width="${Math.max(0, w - ox).toFixed(1)}" height="${h}"/>
    ${grid}${years.join('')}
    <text class="ch-side" x="${(ox - 16).toFixed(1)}" y="34" text-anchor="end">${esc(L.seen)}</text>
    ${roomRight ? `<text class="ch-side on-dark" x="${(ox + 16).toFixed(1)}" y="34">${esc(L.future)}</text>` : ''}
    <path class="ch-band ch-band--95${s.level === 95 ? ' is-sel' : ''}" d="${band(geom.hi95, geom.lo95)}"/>
    <path class="ch-band ch-band--80${s.level === 80 ? ' is-sel' : ''}" d="${band(geom.hi80, geom.lo80)}"/>
    <path class="ch-edge" d="${edge(sHi)}${edge(sLo)}"/>
    <path class="ch-rest" d="${rest}"/>
    ${s.model === 'hw' ? `<path class="ch-base" d="${linePath([anchor, ...geom.base.map((v, k) => F(k, v))])}"/>` : ''}
    <path class="ch-hist" d="${hist}"/>
    <path class="ch-fc" d="${linePath([anchor, ...geom.point.map((v, k) => F(k, v))])}"/>
    ${geom.point.map((v, k) => `<circle class="ch-fc-dot" cx="${F(k, v)[0].toFixed(1)}" cy="${F(k, v)[1].toFixed(1)}" r="3"/>`).join('')}
    ${dots}
    <line class="ch-origin" x1="${ox.toFixed(1)}" x2="${ox.toFixed(1)}" y1="0" y2="${h}"/>
    <g class="ch-grip" transform="translate(${ox.toFixed(1)} ${bottom - 26})"><circle r="19"/><path d="M-4.5 -5.5L-10 0L-4.5 5.5M4.5 -5.5L10 0L4.5 5.5"/></g>
    <g class="ch-now" transform="translate(${pill.toFixed(1)} ${h - 22})"><rect x="-44" y="-14" width="88" height="28" rx="14"/><text text-anchor="middle" y="4.5">${esc(fmt.month(o - 1))}</text></g>
  </svg>`;
}

/** Texto del recuadro al pasar el cursor por el mes i. */
export function readFcMonth(i: number, y: number[], lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): Array<[string, string]> {
  const k = i - s.origin;
  const rows: Array<[string, string]> = [[fmt.month(i), ''], [L.real, fmt.num(y[i]!)]];
  if (k >= 0 && k < s.horizon) {
    const fold = lab.model.folds.at(-1)!;
    const iv = intervalOf(fold, s.method);
    const [lo, hi] = s.level === 80 ? [iv.lo80, iv.hi80] : [iv.lo95, iv.hi95];
    rows.push([L.forecast, fmt.num(fold.forecast.point[k]!)], [fill(L.interval, { n: s.level }), isolate(`${fmt.num(lo[k]!)} – ${fmt.num(hi[k]!)}`, fmt.loc)]);
  }
  return rows;
}

/* ---------- marcadores ---------- */

const BAR = 100;
const bar = (v: number, max: number, cls: string) =>
  `<svg class="hbar" viewBox="0 0 ${BAR} 6" preserveAspectRatio="none" aria-hidden="true"><rect class="hbar__bg" width="${BAR}" height="6"/><rect class="${cls}" width="${((Math.min(v, max) / max) * BAR).toFixed(1)}" height="6"/></svg>`;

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
  const max = Math.max(m.wape, b.wape) * 1.05;
  const cell = (v: number, lvl: Level, on: boolean) => {
    const d = Math.abs(v - lvl / 100) <= 0.05;
    return `<td class="num${on ? ' is-sel' : ''}"><span class="tone tone--${d ? 'good' : 'warn'}">${esc(fmt.pct0(v))}</span></td>`;
  };
  const row = (lvl: Level) =>
    `<tr${lvl === s.level ? ' class="is-level"' : ''}><th scope="row">${esc(fill(L.nominal, { n: lvl }))}</th>${cell(lvl === 80 ? m.cov80 : m.cov95, lvl, s.method === 'normal')}${cell(lvl === 80 ? m.ccov80 : m.ccov95, lvl, s.method === 'conformal')}</tr>`;
  const maseOk = Number.isFinite(m.mase);
  // MASE en una regla de 0 a 2 con la marca del 1 (empate con el naive).
  const mx = Math.min(m.mase, 2) * 50;
  const obs = sel(s.level) * 100;
  return `<ul class="stats">
    <li class="stat stat--wape"><p class="stat__name">${esc(L.wape)}</p><p class="stat__val">${esc(fmt.pct1(m.wape))}</p><p class="stat__extra"><span class="tone tone--${gainTone}">${esc(gain)}</span></p>
      <dl class="duel"><div><dt>${esc(modelName(s.model, L))}</dt><dd>${esc(fmt.pct1(m.wape))}</dd>${bar(m.wape, max, 'hbar__fc')}</div>${
        s.model === 'hw' ? `<div><dt>${esc(L.snaive)}</dt><dd>${esc(fmt.pct1(b.wape))}</dd>${bar(b.wape, max, 'hbar__base')}</div>` : ''
      }</dl>
      <p class="stat__note">${esc(L.wapeNote)}</p></li>
    <li class="stat"><p class="stat__name">${esc(L.mase)}</p><p class="stat__val">${maseOk ? esc(fmt.d2(m.mase)) : '—'}</p>
      ${maseOk ? `<svg class="rule" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><rect class="rule__good" x="0" y="8" width="50" height="6"/><rect class="rule__rest" x="50" y="8" width="50" height="6"/><rect class="rule__mark" x="${Math.max(0, Math.min(98.6, mx - 0.7)).toFixed(1)}" y="0" width="1.4" height="22"/></svg><p class="rule__ends" aria-hidden="true"><span>0</span><span>1</span><span>2</span></p>` : ''}
      <p class="stat__note">${esc(L.maseNote)}</p></li>
    <li class="stat stat--cov"><p class="stat__name">${esc(L.covTitle)}</p><p class="stat__val">${esc(fmt.pct0(sel(s.level)))}</p>
      <svg class="rule" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><rect class="rule__rest" x="0" y="8" width="100" height="6"/><rect class="rule__obs" x="0" y="8" width="${obs.toFixed(1)}" height="6"/><rect class="rule__mark" x="${(s.level - 0.7).toFixed(1)}" y="0" width="1.4" height="22"/></svg>
      <p class="calib tone tone--${calibTone}">${esc(methodName(s.method, L))}: ${esc(calib)}</p>
      <table class="cov">
        <caption class="sr-only">${esc(L.covTitle)}</caption>
        <thead><tr><th scope="col">${esc(L.covNominal)}</th><th scope="col" class="num">${esc(L.normal)}</th><th scope="col" class="num">${esc(L.conformal)}</th></tr></thead>
        <tbody>${row(80)}${row(95)}</tbody>
      </table></li>
  </ul>
  <p class="fine">${esc(fill(L.metricsLead, { w: s.windows, h: s.horizon, p: m.points }))} ${esc(fill(L.covObserved, { p: m.points }))} ${esc(fill(m.calShort ? L.calShort : L.calN, { n: m.calN }))}</p>`;
}

/* ---------- ventana por ventana ---------- */

export function renderFcFolds(y: number[], lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): string {
  const W = 200;
  const H = 96;
  const back = 6;
  const folds = lab.model.folds;
  const ivs = folds.map((f) => intervalOf(f, s.method));
  const pick = (f: (typeof ivs)[number]) => (s.level === 80 ? [f.lo80, f.hi80] : [f.lo95, f.hi95]) as [number[], number[]];
  const all = folds.flatMap((f, i) => [...y.slice(f.origin - back, f.origin + s.horizon), ...pick(ivs[i]!).flat()]);
  const yy = scaleLinear(Math.min(...all), Math.max(...all), H - 6, 6);
  const x = scaleLinear(-back, s.horizon - 1, 4, W - 6);
  const items = folds
    .map((f, i) => {
      const [lo, hi] = pick(ivs[i]!);
      const e = wape(f.actual, f.forecast.point);
      const eb = wape(f.actual, lab.baseline.folds[i]!.forecast.point);
      const verdict = s.model === 'snaive' ? L.foldSame : e < eb ? L.foldBetter : L.foldWorse;
      const tone = s.model === 'snaive' ? 'flat' : e < eb ? 'good' : 'bad';
      const a: [number, number] = [x(-1), yy(y[f.origin - 1]!)];
      const pts = (v: number[]) => v.map((q, k) => [x(k), yy(q)] as [number, number]);
      return `<li class="fold">
        <svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect class="fold__future" x="${x(-0.5).toFixed(1)}" width="${(W - x(-0.5)).toFixed(1)}" height="${H}"/>
        <path class="ch-band is-sel" d="${bandPath([a, ...pts(hi)], [a, ...pts(lo)])}"/>
        <path class="ch-hist" d="${linePath(y.slice(f.origin - back, f.origin).map((v, k) => [x(k - back), yy(v)]))}"/>
        <path class="ch-fc" d="${linePath([a, ...pts(f.forecast.point)])}"/>
        ${f.actual.map((v, k) => `<circle class="ch-real${v >= lo[k]! && v <= hi[k]! ? '' : ' is-out'}" cx="${x(k).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="2.75"/>`).join('')}</svg>
        <p class="fold__row"><span>${esc(fmt.month(f.origin - 1))}</span><strong>${esc(fmt.pct1(e))}</strong></p>
        <p class="fold__verdict tone tone--${tone}">${esc(verdict)}</p>
      </li>`;
    })
    .join('');
  return `<ol class="folds">${items}</ol>`;
}

export function renderFcTable(lab: LabResult, s: FcState, L: FcLabels, fmt: FcFmt): string {
  const fold = lab.model.folds.at(-1)!;
  const iv = intervalOf(fold, s.method);
  const lo = s.level === 80 ? iv.lo80 : iv.lo95;
  const hi = s.level === 80 ? iv.hi80 : iv.hi95;
  const rows = fold.actual
    .map((a, k) => {
      const inside = a >= lo[k]! && a <= hi[k]!;
      return `<tr><th scope="row">${esc(fmt.month(s.origin + k))}</th><td class="num">${fmt.num(a)}</td><td class="num">${fmt.num(fold.forecast.point[k]!)}</td><td class="num">${fmt.num(lo[k]!)}</td><td class="num">${fmt.num(hi[k]!)}</td><td>${esc(inside ? L.yes : L.no)}</td></tr>`;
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
    origin: fmt.month(s.origin - 1),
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
