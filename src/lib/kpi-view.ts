/**
 * Dibujo de la demo `kpi-dashboard`: funciones que devuelven HTML/SVG como texto.
 * Se usan dos veces: en el build (HTML inicial, sin JS) y en el navegador (al cambiar filtros).
 * Los colores y tamaños viven en CSS (clases), no en atributos de estilo, por la CSP.
 */
import { compact, esc, linePath, niceTicks, scaleLinear } from './chart';
import {
  CHANNELS,
  PERIOD_MONTHS,
  RETENTION_COLS,
  byChannel,
  cohortMatrix,
  retentionAt,
  select,
  totals,
  weeklyRevenue,
  type Channel,
  type Filters,
  type KpiData,
  type Totals,
} from './kpi-data';
import { fill } from './text';
import type { KpiLabels } from '../i18n/demos';

export interface Fmt {
  loc: string;
  money: (v: number) => string;
  num: (v: number) => string;
  pct: (v: number) => string;
  ratio: (v: number) => string;
}

export function makeFmt(loc: string): Fmt {
  const money = new Intl.NumberFormat(loc, { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0 });
  const ratio = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { loc, money: (v) => money.format(v), num: (v) => num.format(v), pct: (v) => pct.format(v), ratio: (v) => `${ratio.format(v)}×` };
}

const periodName = (f: Filters, L: KpiLabels) => L[`p${f.period}` as 'p3m' | 'p6m' | 'p12m'];
const channelName = (c: Channel, L: KpiLabels) => L[c];
export const channelsText = (f: Filters, L: KpiLabels) =>
  f.channels.length === CHANNELS.length ? L.allChannels : CHANNELS.filter((c) => f.channels.includes(c)).map((c) => channelName(c, L)).join(', ');

interface Delta {
  text: string; // «+12.3 %» o «+3.1 pts»
  dir: 'up' | 'down' | 'flat';
}

function pctDelta(cur: number | null, prev: number | null, loc: string): Delta | null {
  if (cur === null || prev === null || prev === 0) return null;
  const d = (cur - prev) / prev;
  const nf = new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return { text: nf.format(d), dir: Math.abs(d) < 0.0005 ? 'flat' : d > 0 ? 'up' : 'down' };
}

function ptsDelta(cur: number | null, prev: number | null, loc: string, unit: string): Delta | null {
  if (cur === null || prev === null) return null;
  const d = (cur - prev) * 100;
  const nf = new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  return { text: `${nf.format(d)} ${unit}`, dir: Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'up' : 'down' };
}

const ARROW = { up: '▲', down: '▼', flat: '■' } as const;

interface Fig {
  key: string;
  name: string;
  value: string | null;
  naMsg: string;
  note: string;
  delta: Delta | null;
  /** true si subir es bueno (ingresos, ROAS, retención); false para CAC. */
  upIsGood: boolean;
}

function figHtml(g: Fig, L: KpiLabels, prevLabel: string): string {
  const na = g.value === null;
  const tone = !g.delta || g.delta.dir === 'flat' ? 'flat' : (g.delta.dir === 'up') === g.upIsGood ? 'good' : 'bad';
  return `<li class="fig" data-fig="${g.key}">
    <p class="fig__name">${esc(g.name)}</p>
    <p class="fig__val${na ? ' is-na' : ''}">${na ? esc(L.na) : esc(g.value!)}</p>
    ${
      na
        ? `<p class="fig__delta is-flat">${esc(g.naMsg)}</p>`
        : g.delta
          ? `<p class="fig__delta is-${tone}"><span aria-hidden="true">${ARROW[g.delta.dir]}</span> ${esc(g.delta.text)}<span class="sr-only"> (${esc(L[g.delta.dir])})</span> ${esc(prevLabel)}</p>`
          : `<p class="fig__delta is-flat">${esc(L.naNoData)}</p>`
    }
    <p class="fig__note">${esc(g.note)}</p>
  </li>`;
}

export function renderLedger(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const cur: Totals = totals(select(data, f, 'cur'));
  const prev: Totals = totals(select(data, f, 'prev'));
  const r3 = retentionAt(data, f, 3, 'cur');
  const r3p = retentionAt(data, f, 3, 'prev');
  const prevLabel = fill(L.vsPrev, { n: PERIOD_MONTHS[f.period] });
  const figs: Fig[] = [
    { key: 'revenue', name: L.revenue, value: fmt.money(cur.revenue), naMsg: '', note: L.revenueNote, delta: pctDelta(cur.revenue, prev.revenue, fmt.loc), upIsGood: true },
    { key: 'cac', name: L.cac, value: cur.cac === null ? null : fmt.money(cur.cac), naMsg: L.naNoSpend, note: L.cacNote, delta: pctDelta(cur.cac, prev.cac, fmt.loc), upIsGood: false },
    { key: 'roas', name: L.roas, value: cur.roas === null ? null : fmt.ratio(cur.roas), naMsg: L.naNoSpend, note: L.roasNote, delta: pctDelta(cur.roas, prev.roas, fmt.loc), upIsGood: true },
    { key: 'ret3', name: L.ret3, value: r3 === null ? null : fmt.pct(r3), naMsg: L.naNoData, note: L.ret3Note, delta: ptsDelta(r3, r3p, fmt.loc, L.pts), upIsGood: true },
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
    channels: channelsText(f, L),
    revenue: fmt.money(cur.revenue),
    revDir: d ? L[d.dir] : L.flat,
    revPct: d ? d.text.replace(/^[+-]/, '') : '',
    cac: cur.cac === null ? L.na : fmt.money(cur.cac),
    roas: cur.roas === null ? L.na : fmt.ratio(cur.roas),
    ret3: r3 === null ? L.na : fmt.pct(r3),
  });
}

/* ---------- tendencia semanal ---------- */

export const TREND_M = { l: 52, r: 12, t: 12, b: 28 };
const M = TREND_M;
const H = 260;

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
    .map((k, idx) => `<text class="ch-tick" x="${x(k).toFixed(1)}" y="${H - 8}" text-anchor="${idx === 0 ? 'start' : idx === xs.length - 1 ? 'end' : 'middle'}">${esc(label(cur[k]!.start))}</text>`)
    .join('');
  const pc = linePath(prev.slice(0, n).map((p, k) => [x(k), y(p.revenue)] as [number, number]));
  const cc = linePath(cur.map((p, k) => [x(k), y(p.revenue)] as [number, number]));
  const cx = x(i).toFixed(1);
  const aria = `${L.trendTitle}, ${label(cur[0]!.start)} - ${label(cur[n - 1]!.start)}. ${L.peak}: ${fill(L.weekOf, { d: label(cur[peak]!.start) })}, ${fmt.money(cur[peak]!.revenue)}.`;
  const svg = `<svg class="chart" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${esc(aria)}">
    ${grid}${xl}
    <path class="ch-prev" d="${pc}"/><path class="ch-cur" d="${cc}"/>
    <line class="ch-cursor" x1="${cx}" x2="${cx}" y1="${M.t}" y2="${H - M.b}"/>
    <circle class="ch-dot" cx="${cx}" cy="${y(cur[i]!.revenue).toFixed(1)}" r="4.5"/>
    ${prev[i] ? `<circle class="ch-dot ch-dot--prev" cx="${cx}" cy="${y(prev[i]!.revenue).toFixed(1)}" r="3.5"/>` : ''}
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

/* ---------- canales ---------- */

export function renderChannels(data: KpiData, f: Filters, L: KpiLabels, fmt: Fmt): string {
  const rows = byChannel(data, f);
  const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
  const BW = 96;
  const body = rows
    .map((r) => {
      const share = r.revenue / total;
      return `<tr>
        <th scope="row">${esc(channelName(r.channel, L))}</th>
        <td class="num">${esc(fmt.money(r.revenue))}</td>
        <td class="share"><svg class="bar" width="${BW}" height="10" viewBox="0 0 ${BW} 10" aria-hidden="true"><rect class="bar__bg" width="${BW}" height="10"/><rect class="bar__fg" width="${(share * BW).toFixed(1)}" height="10"/></svg><span>${esc(fmt.pct(share))}</span></td>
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
  const head = Array.from({ length: RETENTION_COLS }, (_, k) => `<th scope="col" class="num">M${k}</th>`).join('');
  const body = rows
    .map(
      (r) => `<tr><th scope="row">${esc(r.label)}</th><td class="num">${esc(fmt.num(r.size))}</td>${r.cells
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
