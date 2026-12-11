/**
 * Lógica pura de «Rivera & Ochoa» (sitio de muestra). La calculadora usa las tasas REALES del RESICO de
 * personas físicas (art. 113-E de la LISR) con su vigencia, pero el cálculo es DE EJEMPLO y no es asesoría
 * fiscal: no considera retenciones, otros ingresos ni la declaración anual. Sin DOM, sin Astro: la importan
 * el script del cliente y las pruebas.
 */

/** Tabla mensual del RESICO: ingresos cobrados del mes, sin IVA; la tasa del renglón se aplica a TODO el ingreso. */
export interface TablaResico {
  /** Fechas ISO (inclusive). `hasta` null = vigente sin fecha de término conocida. */
  desde: string;
  hasta: string | null;
  /** Publicación en el DOF que fija esta tabla. */
  dof: string;
  /** Tope de ingresos del ejercicio para tributar en RESICO (MXN). */
  tope: number;
  tramos: { max: number; rate: number }[];
}

const TASAS = [
  { max: 25000, rate: 0.01 },
  { max: 50000, rate: 0.011 },
  { max: 83333.33, rate: 0.015 },
  { max: 208333.33, rate: 0.02 },
];

/** Texto original (DOF 12-11-2021), vigente del 1-ene-2022 al 31-dic-2026. */
export const RESICO_2022: TablaResico = { desde: '2022-01-01', hasta: '2026-12-31', dof: '12-11-2021', tope: 3_500_000, tramos: [...TASAS, { max: 3_500_000, rate: 0.025 }] };
/** Reforma DOF 13-11-2026, en vigor el 1-ene-2027: mismas tasas, el tope sube a 5 millones. */
export const RESICO_2027: TablaResico = { desde: '2027-01-01', hasta: null, dof: '13-11-2026', tope: 5_000_000, tramos: [...TASAS, { max: 5_000_000, rate: 0.025 }] };
export const TABLAS_RESICO = [RESICO_2022, RESICO_2027];

/** Fuentes citadas en la página (texto vigente de la ley y el portal del SAT). */
export const FUENTES_RESICO = {
  ley: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf',
  sat: 'https://wwwmatnp.sat.gob.mx/articulo/58780/articulo-113-e',
};

const isoLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Tabla aplicable en una fecha (por omisión, hoy). */
export function tablaResico(fecha: Date | string = new Date()): TablaResico {
  const f = typeof fecha === 'string' ? fecha : isoLocal(fecha);
  return TABLAS_RESICO.find((t) => f >= t.desde && (t.hasta === null || f <= t.hasta)) ?? RESICO_2027;
}

export const MONTO_MAX = 100_000_000;
/** Tasas de IVA del selector: general (art. 1 LIVA) y tasa 0 % (art. 2-A LIVA). */
export const IVA_TASAS = [0.16, 0] as const;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Acepta «20000», «20,000» o «20,000.50» (hasta 2 decimales). Devuelve null si no es un monto válido. */
export function parseMonto(raw: string): number | null {
  const s = raw.trim().replace(/^\$/, '').replace(/\s/g, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(/,/g, ''));
  return n >= 0 && n <= MONTO_MAX ? n : null;
}

export interface IsrResultado { rate: number; impuesto: number; neto: number }

/** ISR mensual de ejemplo en RESICO: ingreso × tasa del renglón. Arriba del tope de la tabla devuelve null. */
export function isrResico(ingresoMensual: number, tabla: TablaResico = tablaResico()): IsrResultado | null {
  if (ingresoMensual < 0 || ingresoMensual > tabla.tope) return null;
  const t = tabla.tramos.find((x) => ingresoMensual <= x.max)!;
  const impuesto = round2(ingresoMensual * t.rate);
  return { rate: t.rate, impuesto, neto: round2(ingresoMensual - impuesto) };
}

export interface IvaResultado { trasladado: number; acreditable: number; saldo: number; estado: 'a-pagar' | 'a-favor' | 'cero' }

/** IVA de ejemplo del periodo: trasladado (ventas × tasa) contra acreditable (compras × tasa). */
export function ivaEjemplo(ventas: number, compras: number, tasa: number): IvaResultado {
  const trasladado = round2(ventas * tasa);
  const acreditable = round2(compras * tasa);
  const dif = round2(trasladado - acreditable);
  return { trasladado, acreditable, saldo: Math.abs(dif), estado: dif > 0 ? 'a-pagar' : dif < 0 ? 'a-favor' : 'cero' };
}

export const money = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`;
export const pct = (r: number) => `${(r * 100).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %`;

/** Altura mínima visible (proporción) de una barra con valor mayor que cero: que una cifra pequeña no desaparezca. */
export const BARRA_MIN = 0.03;

/**
 * Normaliza valores a proporciones 0–1 para las barras de la gráfica: el mayor llena la barra completa y los demás
 * se escalan contra él. Un valor positivo nunca baja de `min` (se ve algo), y cero, negativo o no finito da 0.
 * Pura y sin DOM: la usa el script del cliente (`transform: scaleY(...)`) y las pruebas.
 */
export function barRatios(valores: number[], min: number = BARRA_MIN): number[] {
  const limpios = valores.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const max = Math.max(0, ...limpios);
  if (max === 0) return limpios.map(() => 0);
  return limpios.map((v) => (v === 0 ? 0 : Math.min(1, Math.max(min, v / max))));
}

/** Avance 0–1 de una línea de tiempo según la posición de su caja en la ventana (arranca al 90 % de la altura y termina al 50 %). */
export function avanceLinea(top: number, height: number, viewport: number): number {
  const inicio = viewport * 0.9;
  const recorrido = viewport * 0.4 + height;
  if (!(recorrido > 0)) return 1;
  return Math.min(1, Math.max(0, (inicio - top) / recorrido));
}

/** ¿El paso `i` (de `n`) ya se alcanzó con ese avance? El primero cuenta en cuanto la línea empieza a avanzar. */
export const pasoAlcanzado = (i: number, n: number, avance: number): boolean => avance > 0 && avance >= i / n - 1e-9;
