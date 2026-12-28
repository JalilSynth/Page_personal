/**
 * Dibujo de la demo `kpi-dashboard`: funciones que devuelven HTML/SVG como texto.
 * Se usan dos veces: en el build (HTML inicial, sin JS) y en el navegador (al cambiar filtros).
 * Los colores y tamaños viven en CSS (clases), no en atributos de estilo, por la CSP.
 */
import { bandPath, compact, esc, linePath, niceTicks, scaleLinear } from './chart';
import {
  CHANNELS,
  PERIOD_MONTHS,
  RETENTION_COLS,
  byChannel,
  cohortMatrix,
  monthlySeries,
  retentionAt,
  select,
  totals,
  weeklyRevenue,
  type Channel,
  type Filters,
  type KpiData,
  type Totals,
} from './kpi-data';
import { fill, isolate } from './text';
import type { KpiLabels } from '../i18n/demos';

export interface Fmt {
  loc: string;
  money: (v: number) => string;
  num: (v: number) => string;
  pct: (v: number) => string;
  ratio: (v: number) => string;
}

export function makeFmt(loc: string): Fmt {
  const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0 });
  const ratio = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // «$6,900 MXN» en ambos idiomas: código de moneda junto a la cifra, nunca «MX$».
  return { loc, money: (v) => isolate(`$${num.format(v)} MXN`, loc), num: (v) => num.format(v), pct: (v) => pct.format(v), ratio: (v) => isolate(`${ratio.format(v)}×`, loc) };
}

const periodName = (f: Filters, L: KpiLabels) => L[`p${f.period}` as 'p3m' | 'p6m' | 'p12m'];
const channelName = (c: Channel, L: KpiLabels) => L[c];
/** Separador de listas del idioma: «، » en árabe, «、» en chino y japonés, «, » en los demás. */
const listSep = (loc = '') => (loc.startsWith('ar') ? '، ' : /^(zh|ja)/.test(loc) ? '、' : ', ');
export const channelsText = (f: Filters, L: KpiLabels, loc?: string) =>
  f.channels.length === CHANNELS.length ? L.allChannels : CHANNELS.filter((c) => f.channels.includes(c)).map((c) => channelName(c, L)).join(listSep(loc));

interface Delta {
  text: string; // «+12.3 %» o «+3.1 pts»
  dir: 'up' | 'down' | 'flat';
}

function pctDelta(cur: number | null, prev: number | null, loc: string): Delta | null {
  if (cur === null || prev === null || prev === 0) return null;
  const d = (cur - prev) / prev;
  const nf = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return { text: isolate(nf.format(d), loc), dir: Math.abs(d) < 0.0005 ? 'flat' : d > 0 ? 'up' : 'down' };
}

function ptsDelta(cur: number | null, prev: number | null, loc: string, unit: string): Delta | null {
  if (cur === null || prev === null) return null;
  const d = (cur - prev) * 100;
  const nf = new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return { text: `${isolate(nf.format(d), loc)} ${unit}`, dir: Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'up' : 'down' };
}

const ARROW = { up: '▲', down: '▼', flat: '■' } as const;

interface Fig {
  key: string;
  name: string;
  value: string | null;
  naMsg: string;
  note: string;
  delta: Delta | null;
  /** Últimos 12 meses, para la minigráfica. */
  series: Array<number | null>;
  /** true si subir es bueno (ingresos, ROAS, retención); false para CAC. */
  upIsGood: boolean;
}

/** Minigráfica decorativa: la cifra y su variación ya están en texto. */
function sparkline(v: Array<number | null>): string {
  const known = v.filter((q): q is number => q !== null);
  if (known.length < 2) return '';
  const W = 240;
  const H = 56;
  const x = scaleLinear(0, v.length - 1, 4, W - 6);
  const y = scaleLinear(Math.min(...known), Math.max(...known), H - 6, 6);
  const pts = v.map((q, i) => (q === null ? null : ([x(i), y(q)] as [number, number])));
  const last = pts.filter((q) => q !== null).at(-1)!;
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${linePath(pts)}"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4.5"/></svg>`;
}

/** «$7,273,658 MXN» con el código de moneda en chico. */
const bigValue = (v: string) => esc(v).replace(/ MXN(\u2069?)$/, ' <small>MXN</small>$1');

function figHtml(g: Fig, L: KpiLabels, prevLabel: string): string {
  const na = g.value === null;
  const tone = !g.delta || g.delta.dir === 'flat' ? 'flat' : (g.delta.dir === 'up') === g.upIsGood ? 'good' : 'bad';
  return `<li class="fig" data-fig="${g.key}">
    <p class="fig__name">${esc(g.name)}</p>
    <p class="fig__val${na ? ' is-na' : ''}">${na ? esc(L.na) : bigValue(g.value!)}</p>
    ${
      na
        ? `<p class="fig__delta is-flat">${esc(g.naMsg)}</p>`
        : g.delta
          ? `<p class="fig__delta is-${tone}"><span aria-hidden="true">${ARROW[g.delta.dir]}</span> ${esc(g.delta.text)}<span class="sr-only"> (${esc(L[g.delta.dir])})</span> ${esc(prevLabel)}</p>`
          : `<p class="fig__delta is-flat">${esc(L.naNoData)}</p>`
    }
    <p class="fig__note">${esc(g.note)}</p>
    ${na ? '' : sparkline(g.series)}
  </li>`;
}

export function renderLedger(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const cur: Totals = totals(select(data, f, 'cur'));
  const prev: Totals = totals(select(data, f, 'prev'));
  const r3 = retentionAt(data, f, 3, 'cur');
  const r3p = retentionAt(data, f, 3, 'prev');
  const prevLabel = fill(L.vsPrev, { n: PERIOD_MONTHS[f.period] });
  const months = monthlySeries(data, f.channels);
  const figs: Fig[] = [
    { key: 'revenue', name: L.revenue, value: fmt.money(cur.revenue), naMsg: '', note: L.revenueNote, delta: pctDelta(cur.revenue, prev.revenue, fmt.loc), series: months.map((q) => q.revenue), upIsGood: true },
    { key: 'cac', name: L.cac, value: cur.cac === null ? null : fmt.money(cur.cac), naMsg: L.naNoSpend, note: L.cacNote, delta: pctDelta(cur.cac, prev.cac, fmt.loc), series: months.map((q) => q.cac), upIsGood: false },
    { key: 'roas', name: L.roas, value: cur.roas === null ? null : fmt.ratio(cur.roas), naMsg: L.naNoSpend, note: L.roasNote, delta: pctDelta(cur.roas, prev.roas, fmt.loc), series: months.map((q) => q.roas), upIsGood: true },
    { key: 'ret3', name: L.ret3, value: r3 === null ? null : fmt.pct(r3), naMsg: L.naNoData, note: L.ret3Note, delta: ptsDelta(r3, r3p, fmt.loc, L.pts), series: months.map((q) => q.ret3), upIsGood: true },
  ];
  return `<ul class="ledger">${figs.map((g) => figHtml(g, L, prevLabel)).join('')}</ul>
  <dl class="subfigs">
    <div><dt>${esc(L.orders)}</dt><dd>${esc(fmt.num(cur.orders))}</dd></div>
    <div><dt>${esc(L.aov)}</dt><dd>${cur.aov === null ? esc(L.na) : esc(fmt.money(cur.aov))}</dd></div>
    <div><dt>${esc(L.newCust)}</dt><dd>${esc(fmt.num(cur.newCustomers))}</dd></div>
  </dl>`;
}

export function renderSummary(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const cur = totals(select(data, f, 'cur'));
  const prev = totals(select(data, f, 'prev'));
  const d = pctDelta(cur.revenue, prev.revenue, fmt.loc);
  const r3 = retentionAt(data, f, 3, 'cur');
  return fill(L.summary, {
    period: periodName(f, L).toLowerCase(),
    channels: channelsText(f, L, fmt.loc),
    revenue: fmt.money(cur.revenue),
    revDir: d ? L[d.dir] : L.flat,
    revPct: d ? d.text.replace(/^[+-]/, '') : '',
    cac: cur.cac === null ? L.na : fmt.money(cur.cac),
    roas: cur.roas === null ? L.na : fmt.ratio(cur.roas),
    ret3: r3 === null ? L.na : fmt.pct(r3),
  });
}

/* ---------- tendencia semanal ---------- */

export const TREND_M = { l: 48, r: 12, t: 16, b: 32 };
const M = TREND_M;
const H = 320;

export interface Trend {
  svg: string;
  readout: string;
  weeks: number;
}

export function renderTrend(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt, width: number, inspect: number): Trend {
  const cur = weeklyRevenue(data, f, 'cur');
  const prev = weeklyRevenue(data, f, 'prev');
  const n = cur.length;
  const i = Math.max(0, Math.min(inspect, n - 1));
  const w = Math.max(280, Math.round(width));
  const max = Math.max(...cur.map((x) => x.revenue), ...prev.map((x) => x.revenue), 1);
  const ticks = niceTicks(0, max, 5);
  const top = ticks[ticks.length - 1]!;
  const x = scaleLinear(0, Math.max(n - 1, 1), M.l, w - M.r);
  const y = scaleLinear(0, top, H - M.b, M.t);
  const dayFmt = new Intl.DateTimeFormat(fmt.loc, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const label = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));
  const nx = w < 480 ? 3 : 6;
  const xs = Array.from({ length: nx }, (_, k) => Math.round((k * (n - 1)) / (nx - 1)));
  const peak = cur.reduce((b, c, k) => (c.revenue > cur[b]!.revenue ? k : b), 0);

  const grid = ticks
    .map((t) => `<line class="ch-grid" x1="${M.l}" x2="${w - M.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text class="ch-tick" x="${M.l - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(compact(t, fmt.loc))}</text>`)
    .join('');
  const xl = xs
    .map((k, idx) => `<text class="ch-tick" x="${x(k).toFixed(1)}" y="${H - 10}" text-anchor="${idx === 0 ? 'start' : idx === xs.length - 1 ? 'end' : 'middle'}">${esc(label(cur[k]!.start))}</text>`)
    .join('');
  const pc = linePath(prev.slice(0, n).map((p, k) => [x(k), y(p.revenue)] as [number, number]));
  const cc = linePath(cur.map((p, k) => [x(k), y(p.revenue)] as [number, number]));
  const cx = x(i).toFixed(1);
  const aria = `${L.trendTitle}, ${label(cur[0]!.start)} - ${label(cur[n - 1]!.start)}. ${L.peak}: ${fill(L.weekOf, { d: label(cur[peak]!.start) })}, ${fmt.money(cur[peak]!.revenue)}.`;
  const svg = `<svg class="chart" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${esc(aria)}">
    ${grid}${xl}
    <path class="ch-area" d="${bandPath(cur.map((p, k) => [x(k), y(p.revenue)] as [number, number]), cur.map((_, k) => [x(k), y(0)] as [number, number]))}"/>
    <path class="ch-prev" d="${pc}"/><path class="ch-cur" d="${cc}"/>
    <line class="ch-cursor" x1="${cx}" x2="${cx}" y1="${M.t}" y2="${H - M.b}"/>
    <circle class="ch-dot" cx="${cx}" cy="${y(cur[i]!.revenue).toFixed(1)}" r="6"/>
    ${prev[i] ? `<circle class="ch-dot ch-dot--prev" cx="${cx}" cy="${y(prev[i]!.revenue).toFixed(1)}" r="4.5"/>` : ''}
  </svg>`;
  const pv = prev[i]?.revenue;
  const readout = `<strong>${esc(fill(L.weekOf, { d: label(cur[i]!.start) }))}</strong>: ${esc(L.cur)} ${esc(fmt.money(cur[i]!.revenue))}${pv !== undefined ? `. ${esc(L.prev)} ${esc(fmt.money(pv))}.` : '.'}`;
  return { svg, readout, weeks: n };
}

export function renderWeekTable(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const cur = weeklyRevenue(data, f, 'cur');
  const prev = weeklyRevenue(data, f, 'prev');
  const dayFmt = new Intl.DateTimeFormat(fmt.loc, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const d = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(L.tableToggle)}"><table>
    <caption class="sr-only">${esc(L.trendTitle)}</caption>
    <thead><tr><th scope="col">${esc(L.week)}</th><th scope="col" class="num">${esc(L.cur)}</th><th scope="col" class="num">${esc(L.prev)}</th></tr></thead>
    <tbody>${cur.map((c, k) => `<tr><th scope="row">${esc(d(c.start))}</th><td class="num">${esc(fmt.money(c.revenue))}</td><td class="num">${prev[k] ? esc(fmt.money(prev[k]!.revenue)) : ''}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

/* ---------- el pomelo: de dónde vienen las ventas ---------- */

const TAU = Math.PI * 2;
const polar = (r: number, a: number): [number, number] => [r * Math.sin(a), -r * Math.cos(a)];
const n1 = (v: number) => v.toFixed(1);

/** Gajo entre los ángulos a0 y a1, separado de sus vecinos por la piel blanca (`gap`, en unidades del SVG). */
function segmentPath(a0: number, a1: number, r0: number, r1: number, gap: number): string {
  const g1 = gap / 2 / r1;
  const g0 = gap / 2 / r0;
  const [p1, p2, p3, p4] = [polar(r1, a0 + g1), polar(r1, a1 - g1), polar(r0, Math.max(a1 - g0, (a0 + a1) / 2)), polar(r0, Math.min(a0 + g0, (a0 + a1) / 2))];
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p1.map(n1).join(' ')}A${r1} ${r1} 0 ${big} 1 ${p2.map(n1).join(' ')}L${p3.map(n1).join(' ')}A${r0} ${r0} 0 ${big} 0 ${p4.map(n1).join(' ')}Z`;
}

/** Vesículas de la pulpa: trazos cortos radiales, repartidos con un patrón fijo. */
function pulp(a0: number, a1: number): string {
  let d = '';
  const step = 0.105;
  const n = Math.floor((a1 - a0 - 0.12) / step);
  for (let i = 0; i <= n; i++) {
    const a = a0 + 0.06 + ((a1 - a0 - 0.12) * (i + 0.5)) / (n + 1);
    for (const [k, r] of [48, 74, 100].entries()) {
      if (k === 0 && i % 2) continue;
      const from = r + ((i * 7 + k * 5) % 9);
      const [p, q] = [polar(from, a + (k % 2 ? 0.03 : 0)), polar(from + 15, a + (k % 2 ? 0.03 : 0))];
      d += `M${p.map(n1).join(' ')}L${q.map(n1).join(' ')}`;
    }
  }
  return `<path class="pulp" d="${d}"/>`;
}

/** Cada gajo mide la parte de los ingresos de su canal. Las mismas cifras están en la tabla de canales. */
export function renderSlice(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const rows = byChannel(data, f);
  const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
  let a = 0;
  const segs = rows
    .map((r) => {
      const share = r.revenue / total;
      const a0 = a;
      a += share * TAU;
      const mid = (a0 + a) / 2;
      const [tx, ty] = polar(rows.length === 1 ? 0 : 84, mid);
      const body =
        rows.length === 1
          ? `<circle class="seg-fill" r="126"/>${pulp(0, TAU)}`
          : `<path class="seg-fill" d="${segmentPath(a0, a, 14, 126, 7)}"/>${pulp(a0, a)}`;
      const label = share > 0.07 ? `<text x="${n1(tx)}" y="${n1(ty + 7)}" text-anchor="middle">${esc(fmt.pct(share))}</text>` : '';
      return `<g class="gajo gajo--${r.channel}" data-channel="${r.channel}">${body}${label}</g>`;
    })
    .join('');
  const legend = rows
    .map((r) => `<li><span class="dot dot--${r.channel}"></span><span>${esc(channelName(r.channel, L))}</span><strong>${esc(fmt.pct(r.revenue / total))}</strong></li>`)
    .join('');
  return `<svg class="pomelo" viewBox="-150 -150 300 300" aria-hidden="true"><circle class="pomelo__rind" r="148"/><circle class="pomelo__pith" r="137"/>${segs}</svg>
  <ul class="shares">${legend}</ul>`;
}

/* ---------- canales ---------- */

export function renderChannels(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const rows = byChannel(data, f);
  const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
  const BW = 96;
  const body = rows
    .map((r) => {
      const share = r.revenue / total;
      return `<tr>
        <th scope="row"><span class="dot dot--${r.channel}"></span>${esc(channelName(r.channel, L))}</th>
        <td class="num">${esc(fmt.money(r.revenue))}</td>
        <td class="share"><svg class="bar" width="${BW}" height="10" viewBox="0 0 ${BW} 10" aria-hidden="true"><rect class="bar__bg" width="${BW}" height="10"/><rect class="bar__fg bar__fg--${r.channel}" width="${(share * BW).toFixed(1)}" height="10"/></svg><span>${esc(fmt.pct(share))}</span></td>
        <td class="num">${r.spend > 0 ? esc(fmt.money(r.spend)) : `<span title="${esc(L.naNoSpend)}">${esc(L.na)}</span>`}</td>
        <td class="num">${r.cac === null ? `<span title="${esc(L.naNoSpend)}">${esc(L.na)}</span>` : esc(fmt.money(r.cac))}</td>
        <td class="num">${r.roas === null ? `<span title="${esc(L.naNoSpend)}">${esc(L.na)}</span>` : esc(fmt.ratio(r.roas))}</td>
      </tr>`;
    })
    .join('');
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(L.chanTitle)}"><table>
    <thead><tr><th scope="col">${esc(L.channel)}</th><th scope="col" class="num">${esc(L.revenue)}</th><th scope="col">${esc(L.share)}</th><th scope="col" class="num">${esc(L.spend)}</th><th scope="col" class="num">${esc(L.cac)}</th><th scope="col" class="num">${esc(L.roas)}</th></tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

/* ---------- cohortes ---------- */

/** Nivel de color 1..5 de una retención k ≥ 1. */
export function retentionLevel(v: number): 1 | 2 | 3 | 4 | 5 {
  return v < 0.05 ? 1 : v < 0.1 ? 2 : v < 0.15 ? 3 : v < 0.22 ? 4 : 5;
}

export function renderCohorts(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const rows = cohortMatrix(data, f);
  // La cohorte más vieja del periodo marca cuántos meses se pueden observar: sin columnas vacías.
  const cols = Math.min(RETENTION_COLS, PERIOD_MONTHS[f.period]);
  const head = Array.from({ length: cols }, (_, k) => `<th scope="col" class="num">M${k}</th>`).join('');
  const body = rows
    .map(
      (r) => `<tr><th scope="row">${esc(r.label)}</th><td class="num">${esc(fmt.num(r.size))}</td>${r.cells
        .slice(0, cols)
        .map((v, k) =>
          v === null
            ? `<td class="c na"><span class="sr-only">${esc(L.notYet)}</span></td>`
            : k === 0
              ? `<td class="c lv0">${esc(fmt.pct(v))}</td>`
              : `<td class="c lv${retentionLevel(v)}">${esc(fmt.pct(v))}</td>`,
        )
        .join('')}</tr>`,
    )
    .join('');
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(L.cohortTitle)}"><table class="cohorts">
    <thead><tr><th scope="col">${esc(L.cohortCol)}</th><th scope="col" class="num">${esc(L.cohortSize)}</th>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}
