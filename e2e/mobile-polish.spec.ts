import { expect, test } from '@playwright/test';

/**
 * Pulido móvil de los sitios de muestra (Jalil, 2026-12-04): el menú de la cabecera cabe en una sola
 * línea y el botón flotante de WhatsApp no tapa texto al final de la página.
 */
const SITES = [
  '/es/muestras/tierra-alta',
  '/es/muestras/clinica-alba',
  '/es/muestras/grupo-basalto',
  '/es/muestras/rivera-ochoa',
  '/es/muestras/academia-polar',
  '/es/muestras/cafecito-riquito',
];

test.describe('pulido móvil de las muestras', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo en el proyecto móvil');
  for (const width of [390, 320]) {
    for (const path of SITES) {
      test(`${path} a ${width} px: menú en una línea y WhatsApp sin tapar texto`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        // Menú: todos los enlaces en la misma fila y sin desborde horizontal.
        const tops = await page.locator('header nav li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
        expect(tops.length).toBeGreaterThan(1);
        expect(new Set(tops).size, `filas del menú: ${tops.join(',')}`).toBe(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
        // WhatsApp: al final de la página no se encima con ningún texto del pie.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForTimeout(150);
        const hit = await page.evaluate(() => {
          const wa = document.querySelector('a.wa')!.getBoundingClientRect();
          const walker = document.createTreeWalker(document.querySelector('footer')!, NodeFilter.SHOW_TEXT);
          const bad: string[] = [];
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent?.trim()) continue;
            const r = document.createRange();
            r.selectNodeContents(n);
            for (const b of r.getClientRects()) {
              if (b.width && b.right > wa.left && b.left < wa.right && b.bottom > wa.top && b.top < wa.bottom) bad.push(n.textContent.trim().slice(0, 30));
            }
          }
          return bad;
        });
        expect(hit).toEqual([]);
      });
    }
  }
});
