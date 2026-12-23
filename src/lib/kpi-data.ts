/**
 * Datos sintéticos de la demo `kpi-dashboard`: una tienda ficticia con 24 meses de pedidos
 * (2024-12 a 2026-11) en 4 canales. Todo sale de una semilla fija: mismo resultado en cada
 * visita y en cada prueba. Nada aquí es de un negocio real.
 *
 * Definiciones (las mismas que muestra el panel):
 *   CAC  = gasto / clientes nuevos      (sin gasto no aplica: null)
 *   ROAS = ingresos / gasto             (sin gasto no aplica: null)
 *   Retención mes k = clientes de una cohorte que vuelven a comprar k meses después de su primera compra.
 */
import { gauss, prng } from './prng';

export const CHANNELS = ['organic', 'search', 'social', 'email'] as const;
export type Channel = (typeof CHANNELS)[number];
export const PERIODS = ['3m', '6m', '12m'] as const;
export type PeriodId = (typeof PERIODS)[number];
export const PERIOD_MONTHS: Record<PeriodId, number> = { '3m': 3, '6m': 6, '12m': 12 };

export const SEED = 20261130;
export const MONTHS = 24;
export const RETENTION_COLS = 12;
const START = Date.UTC(2024, 11, 1); // 2024-12-01

export interface DayRow {
  day: number;
  month: number; // 0..23
  date: string; // AAAA-MM-DD
  channel: Channel;
  sessions: number;
  orders: number;
  newCustomers: number;
  revenue: number;
  spend: number;
}

export interface CohortRow {
  month: number;
  label: string; // AAAA-MM
  size: number;
  /** retained[k]: recompras k meses después; null si ese mes aún no se observa. */
  retained: Array<number | null>;
}

export interface KpiData {
  rows: DayRow[];
  /** Primer día (índice) de cada mes, con un elemento final = total de días. */
  monthStart: number[];
  monthLabels: string[];
  cohorts: Record<Channel, CohortRow[]>;
}

const CH = {
  organic: { sessions: 520, cr: 0.021, newShare: 0.6, cpc: 0, aov: 760, r1: 0.28, floor: 0.09, lam: 0.2 },
  search: { sessions: 380, cr: 0.03, newShare: 0.65, cpc: 8.2, aov: 820, r1: 0.22, floor: 0.06, lam: 0.22 },
  social: { sessions: 300, cr: 0.013, newShare: 0.75, cpc: 7.0, aov: 700, r1: 0.15, floor: 0.03, lam: 0.25 },
  email: { sessions: 160, cr: 0.048, newShare: 0.2, cpc: 0, aov: 840, r1: 0.34, floor: 0.12, lam: 0.18 },
} as const;
const EMAIL_DAILY_COST = 1400; // herramienta, diseño y envíos, prorrateado por día
const WEEKDAY = [0.92, 0.96, 1.02, 1.04, 1.05, 1.0, 0.88]; // domingo..sábado

/** Temporada: Hot Sale (fin de mayo), Buen Fin (mediados de noviembre), diciembre y San Valentín. */
function season(date: Date): number {
  const doy = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000;
  const bump = (c: number, w: number, a: number) => a * Math.exp(-0.5 * ((doy - c) / w) ** 2);
  return 1 + bump(45, 3, 0.25) + bump(150, 6, 0.55) + bump(322, 4, 1.1) + bump(350, 9, 0.4);
}

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function generateKpiData(seed: number = SEED): KpiData {
  const r = prng(seed);
  const rows: DayRow[] = [];
  const monthStart: number[] = [];
  const monthLabels: string[] = [];
  let day = 0;
  for (let month = 0; month < MONTHS; month++) {
    monthStart.push(day);
    const first = new Date(Date.UTC(2024, 11 + month, 1));
    monthLabels.push(isoDate(first.getTime()).slice(0, 7));
    const days = new Date(Date.UTC(2024, 12 + month, 0)).getUTCDate();
    for (let i = 0; i < days; i++, day++) {
      const ms = START + day * 86400000;
      const date = new Date(ms);
      const sea = season(date);
      const wk = WEEKDAY[date.getUTCDay()]!;
      const trend = 1 + 0.0006 * day;
      for (const channel of CHANNELS) {
        const p = CH[channel];
        const sessions = Math.max(0, Math.round(p.sessions * trend * wk * (channel === 'organic' ? 1 + (sea - 1) * 0.5 : sea) * (1 + 0.07 * gauss(r))));
        const cr = p.cr * (1 + 0.3 * (sea - 1));
        const orders = Math.max(0, Math.round(sessions * cr * (1 + 0.12 * gauss(r))));
        const newCustomers = Math.min(orders, Math.round(orders * p.newShare * (1 + 0.08 * gauss(r))));
        const revenue = orders === 0 ? 0 : Math.round(orders * p.aov * (1 + 0.05 * gauss(r)));
        const spend =
          channel === 'email' ? EMAIL_DAILY_COST : Math.round(sessions * p.cpc * (1 + 0.0003 * day) * (1 + 0.05 * gauss(r)));
        rows.push({ day, month, date: isoDate(ms), channel, sessions, orders, newCustomers, revenue, spend });
      }
    }
  }
  monthStart.push(day);

  const cohorts = {} as Record<Channel, CohortRow[]>;
  for (const channel of CHANNELS) {
    const p = CH[channel];
    cohorts[channel] = monthLabels.map((label, month) => {
      let size = 0;
      for (const row of rows) if (row.channel === channel && row.month === month) size += row.newCustomers;
      const retained = Array.from({ length: RETENTION_COLS }, (_, k): number | null => {
        if (month + k > MONTHS - 1) return null;
        if (k === 0) return size;
        const rate = p.floor + (p.r1 - p.floor) * Math.exp(-p.lam * (k - 1));
        return Math.max(0, Math.min(size, Math.round(size * rate * (1 + 0.07 * gauss(r)))));
      });
      return { month, label, size, retained };
    });
  }
  return { rows, monthStart, monthLabels, cohorts };
}

export interface Filters {
  period: PeriodId;
  channels: Channel[];
}
export type Which = 'cur' | 'prev';

/** Rango de meses [from, to) del periodo actual o del anterior (misma duración). */
export function monthRange(period: PeriodId, which: Which): [number, number] {
  const n = PERIOD_MONTHS[period];
  return which === 'cur' ? [MONTHS - n, MONTHS] : [MONTHS - 2 * n, MONTHS - n];
}

export function select(data: KpiData, f: Filters, which: Which): DayRow[] {
  const [a, b] = monthRange(f.period, which);
  return data.rows.filter((r) => r.month >= a && r.month < b && f.channels.includes(r.channel));
}

export interface Totals {
  sessions: number;
  orders: number;
  newCustomers: number;
  revenue: number;
  spend: number;
  aov: number | null;
  cac: number | null;
  roas: number | null;
}

export function totals(rows: DayRow[]): Totals {
  const t = { sessions: 0, orders: 0, newCustomers: 0, revenue: 0, spend: 0 };
  for (const r of rows) {
    t.sessions += r.sessions;
    t.orders += r.orders;
    t.newCustomers += r.newCustomers;
    t.revenue += r.revenue;
    t.spend += r.spend;
  }
  return {
    ...t,
    aov: t.orders > 0 ? t.revenue / t.orders : null,
    cac: t.spend > 0 && t.newCustomers > 0 ? t.spend / t.newCustomers : null,
    roas: t.spend > 0 ? t.revenue / t.spend : null,
  };
}

export interface Week {
  start: string; // fecha del primer día
  revenue: number;
}

/** Ingresos por semanas completas de 7 días desde el inicio del periodo. */
export function weeklyRevenue(data: KpiData, f: Filters, which: Which): Week[] {
  const [a, b] = monthRange(f.period, which);
  const d0 = data.monthStart[a]!;
  const d1 = data.monthStart[b]!;
  const weeks = Math.floor((d1 - d0) / 7);
  const out: Week[] = Array.from({ length: weeks }, (_, i) => ({ start: isoDate(START + (d0 + i * 7) * 86400000), revenue: 0 }));
  for (const r of select(data, f, which)) {
    const i = Math.floor((r.day - d0) / 7);
    if (i < weeks) out[i]!.revenue += r.revenue;
  }
  return out;
}

export interface ChannelRow extends Totals {
  channel: Channel;
}

export function byChannel(data: KpiData, f: Filters): ChannelRow[] {
  const rows = select(data, f, 'cur');
  return CHANNELS.filter((c) => f.channels.includes(c)).map((channel) => ({ channel, ...totals(rows.filter((r) => r.channel === channel)) }));
}

export interface CohortView {
  month: number;
  label: string;
  size: number;
  /** Fracción que volvió k meses después (0..1); null si aún no se observa. El mes 0 es 1. */
  cells: Array<number | null>;
}

function sumCohorts(data: KpiData, channels: Channel[], month: number): CohortRow {
  const base = data.cohorts[channels[0]!]![month]!;
  const retained = base.retained.map((_, k): number | null => {
    if (base.retained[k] === null) return null;
    return channels.reduce((s, c) => s + (data.cohorts[c]![month]!.retained[k] ?? 0), 0);
  });
  return { month, label: base.label, size: retained[0] ?? 0, retained };
}

export function cohortMatrix(data: KpiData, f: Filters, which: Which = 'cur'): CohortView[] {
  const [a, b] = monthRange(f.period, which);
  const out: CohortView[] = [];
  for (let m = a; m < b; m++) {
    const c = sumCohorts(data, f.channels, m);
    out.push({ month: m, label: c.label, size: c.size, cells: c.retained.map((v) => (v === null ? null : c.size > 0 ? v / c.size : 0)) });
  }
  return out;
}

/** Retención al mes k ponderada por tamaño de cohorte, solo con cohortes que ya llegaron a ese mes. */
export function retentionAt(data: KpiData, f: Filters, k: number, which: Which): number | null {
  const [a, b] = monthRange(f.period, which);
  let kept = 0;
  let size = 0;
  for (let m = a; m < b; m++) {
    const c = sumCohorts(data, f.channels, m);
    const v = c.retained[k];
    if (v === null || v === undefined) continue;
    kept += v;
    size += c.size;
  }
  return size > 0 ? kept / size : null;
}

export interface MonthPoint {
  month: number;
  revenue: number;
  cac: number | null;
  roas: number | null;
  /** Retención al mes 3 de la cohorte de ese mes; null si aún no se observa. */
  ret3: number | null;
}

/** Serie mensual de los últimos `n` meses para las minigráficas. */
export function monthlySeries(data: KpiData, channels: Channel[], n = 12): MonthPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const month = MONTHS - n + i;
    const t = totals(data.rows.filter((r) => r.month === month && channels.includes(r.channel)));
    const c = sumCohorts(data, channels, month);
    const kept = c.retained[3];
    return { month, revenue: t.revenue, cac: t.cac, roas: t.roas, ret3: kept === null || kept === undefined || c.size === 0 ? null : kept / c.size };
  });
}
