import { expect, test } from '@playwright/test';

/**
 * Regla de Jalil (2026-12-04): el código de moneda va junto a cada cifra en pesos, «$6,900 MXN»,
 * en todo el sitio, incluidas las demos. Nunca «MX$» ni «$» solo.
 */
const PAGES = [
  '/es/services?still=1',
  '/es/services/websites?still=1',
  '/es/services/ai-visibility?still=1',
  '/demos/kpi-dashboard',
  '/es/demos/kpi-dashboard',
  '/es/muestras/tierra-alta',
  '/es/muestras/tierra-alta/carrito',
  '/es/muestras/clinica-alba',
  '/es/muestras/grupo-basalto',
  '/es/muestras/grupo-basalto/cotizacion',
  '/es/muestras/rivera-ochoa',
  '/es/muestras/academia-polar',
  '/es/muestras/academia-polar/cursos',
  '/es/muestras/cafecito-riquito',
  '/es/muestras/cafecito-riquito/menu',
];

/** Cifras con «$» que no van seguidas de «MXN». */
function loosePesos(text: string): string[] {
  const bad: string[] = [];
  for (const m of text.matchAll(/\$\s?\d[\d,]*(?:\.\d+)?/g)) {
    const after = text.slice(m.index! + m[0].length, m.index! + m[0].length + 8);
    if (!/^(?:\s| )*MXN/.test(after)) bad.push(text.slice(Math.max(0, m.index! - 20), m.index! + m[0].length + 12));
  }
  return bad;
}

test.describe('moneda', () => {
  for (const path of PAGES) {
    test(`${path}: toda cifra en pesos lleva «MXN» y nunca «MX$»`, async ({ page }) => {
      const res = await page.goto(path);
      test.skip(res?.status() === 404, 'página aún no existe');
      await page.waitForLoadState('networkidle');
      const text = await page.locator('body').innerText();
      expect(text).not.toMatch(/MX\$/);
      expect(loosePesos(text)).toEqual([]);
    });
  }
});
