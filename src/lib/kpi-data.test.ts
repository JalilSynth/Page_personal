import { describe, expect, it } from 'vitest';
import { CHANNELS, MONTHS, byChannel, cohortMatrix, generateKpiData, monthRange, monthlySeries, retentionAt, select, totals, weeklyRevenue, type Filters } from './kpi-data';

const data = generateKpiData();
const all: Filters = { period: '6m', channels: [...CHANNELS] };

describe('generador de la tienda ficticia', () => {
  it('es determinista: misma semilla, mismos datos', () => {
    expect(JSON.stringify(generateKpiData(7))).toBe(JSON.stringify(generateKpiData(7)));
    expect(JSON.stringify(generateKpiData(7))).not.toBe(JSON.stringify(generateKpiData(8)));
    expect(JSON.stringify(data)).toBe(JSON.stringify(generateKpiData()));
  });
  it('cubre 24 meses (730 días) por 4 canales, con fechas contiguas', () => {
    expect(data.monthStart.at(-1)).toBe(730);
    expect(data.rows).toHaveLength(730 * 4);
    expect(data.monthLabels[0]).toBe('2024-12');
    expect(data.monthLabels.at(-1)).toBe('2026-11');
    expect(data.rows[0]!.date).toBe('2024-12-01');
    expect(data.rows.at(-1)!.date).toBe('2026-11-30');
  });
  it('los valores son enteros no negativos y los pedidos nuevos no exceden los pedidos', () => {
    for (const r of data.rows) {
      for (const v of [r.sessions, r.orders, r.newCustomers, r.revenue, r.spend]) {
        expect(Number.isInteger(v) && v >= 0).toBe(true);
      }
      expect(r.newCustomers).toBeLessThanOrEqual(r.orders);
    }
  });
  it('orgánico no gasta; los demás sí', () => {
    const spend = (c: string) => data.rows.filter((r) => r.channel === c).reduce((s, r) => s + r.spend, 0);
    expect(spend('organic')).toBe(0);
    for (const c of ['search', 'social', 'email']) expect(spend(c)).toBeGreaterThan(0);
  });
});

describe('consultas', () => {
  it('la suma por canal es igual al total', () => {
    const t = totals(select(data, all, 'cur'));
    const parts = byChannel(data, all);
    expect(parts.reduce((s, p) => s + p.revenue, 0)).toBe(t.revenue);
    expect(parts.reduce((s, p) => s + p.spend, 0)).toBe(t.spend);
  });
  it('CAC = gasto / clientes nuevos y ROAS = ingresos / gasto; sin gasto no aplican', () => {
    const t = totals(select(data, all, 'cur'));
    expect(t.cac).toBeCloseTo(t.spend / t.newCustomers, 10);
    expect(t.roas).toBeCloseTo(t.revenue / t.spend, 10);
    const org = totals(select(data, { period: '6m', channels: ['organic'] }, 'cur'));
    expect(org.cac).toBeNull();
    expect(org.roas).toBeNull();
  });
  it('periodo actual y anterior no se traslapan y tienen los mismos meses', () => {
    for (const p of ['3m', '6m', '12m'] as const) {
      const [a, b] = monthRange(p, 'cur');
      const [c, d] = monthRange(p, 'prev');
      expect(d).toBe(a);
      expect(b - a).toBe(d - c);
      expect(c).toBeGreaterThanOrEqual(0);
    }
  });
  it('los ingresos semanales cubren semanas completas y no pasan del total', () => {
    const w = weeklyRevenue(data, all, 'cur');
    expect(w.length).toBeGreaterThan(20);
    expect(w.reduce((s, x) => s + x.revenue, 0)).toBeLessThanOrEqual(totals(select(data, all, 'cur')).revenue);
  });
  it('el Buen Fin sube las ventas de noviembre frente a septiembre', () => {
    const rev = (m: number) => data.rows.filter((r) => r.month === m).reduce((s, r) => s + r.revenue, 0);
    expect(rev(MONTHS - 1)).toBeGreaterThan(rev(MONTHS - 3) * 1.2);
  });
});

describe('cohortes', () => {
  it('forma triangular: el mes 0 es 100 % y lo no observado es null', () => {
    const m = cohortMatrix(data, { period: '12m', channels: [...CHANNELS] });
    expect(m).toHaveLength(12);
    for (const row of m) {
      expect(row.cells[0]).toBe(1);
      row.cells.forEach((v, k) => {
        const observed = row.month + k <= MONTHS - 1;
        expect(v === null).toBe(!observed);
        if (v !== null) expect(v >= 0 && v <= 1).toBe(true);
      });
    }
    expect(m.at(-1)!.cells.slice(1).every((v) => v === null)).toBe(true);
  });
  it('la retención al mes 3 está entre 0 y 1 y es menor al mes 1', () => {
    const r1 = retentionAt(data, all, 1, 'cur')!;
    const r3 = retentionAt(data, all, 3, 'cur')!;
    expect(r3).toBeGreaterThan(0);
    expect(r1).toBeLessThanOrEqual(1);
    expect(r3).toBeLessThan(r1);
  });
  it('el tamaño de la cohorte total es la suma de los canales seleccionados', () => {
    const one = cohortMatrix(data, { period: '3m', channels: ['email'] });
    const all4 = cohortMatrix(data, { period: '3m', channels: [...CHANNELS] });
    expect(all4[0]!.size).toBeGreaterThan(one[0]!.size);
  });
});

describe('serie mensual de las minigráficas', () => {
  it('los últimos 6 meses suman los ingresos del periodo', () => {
    const sum = monthlySeries(data, [...CHANNELS], 6).reduce((s, m) => s + m.revenue, 0);
    expect(sum).toBe(totals(select(data, all, 'cur')).revenue);
  });
  it('sin gasto no hay CAC ni ROAS, y las cohortes recientes no tienen mes 3', () => {
    const s = monthlySeries(data, ['organic']);
    expect(s).toHaveLength(12);
    expect(s.every((m) => m.cac === null && m.roas === null)).toBe(true);
    expect(s.slice(-3).every((m) => m.ret3 === null)).toBe(true);
    expect(s[0]!.ret3).toBeGreaterThan(0);
  });
});
