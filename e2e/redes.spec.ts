import { expect, test } from '@playwright/test';

const REDES = { YouTube: 'https://www.youtube.com/@MRJalilSynth', Instagram: 'https://www.instagram.com/mrjalilsynth/', TikTok: 'https://www.tiktok.com/@mrjalilsynth' };

for (const [path, lugar] of [['/', '.profiles'], ['/es', '.profiles'], ['/ar', '.profiles'], ['/es/contact', 'main'], ['/es/about', 'footer.foot'], ['/ja/projects', 'footer.foot'], ['/ar/activities', 'footer.foot']] as const) {
  test(`las tres redes se pueden pulsar en ${path} (${lugar})`, async ({ page }) => {
    await page.goto(path);
    for (const [nombre, url] of Object.entries(REDES)) {
      const a = page.locator(lugar).getByRole('link', { name: nombre }).first();
      await a.scrollIntoViewIfNeeded();
      await expect(a).toBeVisible();
      await expect(a).toHaveAttribute('href', url);
      await a.click({ trial: true }); // nada la tapa, tampoco Helyx
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
