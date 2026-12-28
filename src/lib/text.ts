/** Rellena {clave} en una plantilla de texto. */
export const fill = (tpl: string, vars: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

/**
 * Aísla una cifra dentro de un texto de derecha a izquierda (U+2066 … U+2069): sin esto, «$8,900 MXN» o «+12.3 %»
 * se ven en otro orden junto al árabe. En los demás idiomas devuelve la cifra igual.
 */
export const isolate = (value: string, locale: string): string => (locale.startsWith('ar') ? `\u2066${value}\u2069` : value);
