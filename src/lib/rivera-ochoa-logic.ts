/**
 * Lógica pura de «Rivera & Ochoa» (sitio de muestra): calculadoras ILUSTRATIVAS. Las tasas y tramos son
 * de EJEMPLO, no son asesoría fiscal ni reflejan la ley vigente. Sin DOM, sin Astro y sin datos de contenido:
 * la importan el script del cliente y las pruebas.
 */

/** Tramos de EJEMPLO por ingreso mensual cobrado (MXN, sin IVA): hasta `max` se aplica `rate`. */
export const ISR_TRAMOS: { max: number; rate: number }[] = [
  { max: 25000, rate: 0.01 },
  { max: 50000, rate: 0.011 },
  { max: 83333.33, rate: 0.015 },
  { max: 208333.33, rate: 0.02 },
  { max: 291666.67, rate: 0.025 },
];
export const ISR_TOPE = ISR_TRAMOS[ISR_TRAMOS.length - 1]!.max;
export const MONTO_MAX = 100_000_000;
/** Tasas de IVA de ejemplo del selector. */
export const IVA_TASAS = [0.16, 0.08, 0] as const;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Acepta «20000», «20,000» o «20,000.50» (hasta 2 decimales). Devuelve null si no es un monto válido. */
export function parseMonto(raw: string): number | null {
  const s = raw.trim().replace(/^\$/, '').replace(/\s/g, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(/,/g, ''));
  return n >= 0 && n <= MONTO_MAX ? n : null;
}

export interface IsrResultado { rate: number; impuesto: number; neto: number }

/** ISR mensual ilustrativo: ingreso × tasa del tramo. Fuera del rango del ejemplo devuelve null. */
export function isrEjemplo(ingresoMensual: number): IsrResultado | null {
  if (ingresoMensual < 0 || ingresoMensual > ISR_TOPE) return null;
  const t = ISR_TRAMOS.find((x) => ingresoMensual <= x.max)!;
  const impuesto = round2(ingresoMensual * t.rate);
  return { rate: t.rate, impuesto, neto: round2(ingresoMensual - impuesto) };
}

export interface IvaResultado { trasladado: number; acreditable: number; saldo: number; estado: 'a-pagar' | 'a-favor' | 'cero' }

/** IVA ilustrativo del periodo: trasladado (ventas × tasa) contra acreditable (compras × tasa). */
export function ivaEjemplo(ventas: number, compras: number, tasa: number): IvaResultado {
  const trasladado = round2(ventas * tasa);
  const acreditable = round2(compras * tasa);
  const dif = round2(trasladado - acreditable);
  return { trasladado, acreditable, saldo: Math.abs(dif), estado: dif > 0 ? 'a-pagar' : dif < 0 ? 'a-favor' : 'cero' };
}

export const money = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`;
export const pct = (r: number) => `${(r * 100).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %`;
