/** Actividades de los reels (plan docs/plans/2026-12-25-actividades.md): lo listo abre su cuaderno y nada en preparación tiene enlace. */
import { expect, test } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);

for (const lang of LANGS) {
  test(`${lang}: actividades por serie, sin series vacías ni enlaces a lo que no existe`, async ({ page }) => {
    const asked: string[] = [];
    const blocked: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
    await page.route(/youtube|ytimg/, (r) => { asked.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: '<title>video</title>' }); });
    await page.goto(`${pre(lang)}/activities`);
    await expect(page.locator('h1')).toHaveText(ui[lang]['activities.title']);
    await expect(page.locator('header nav a[aria-current="page"]')).toHaveText(ui[lang]['nav.activities']);
    for (const s of await page.locator('[data-series]').all()) expect(await s.locator('.act').count()).toBeGreaterThan(0);
    for (const card of await page.locator('.act').all()) {
      const soon = await card.locator('.act__soon').count();
      const build = await card.locator('a[href*="/BUILD"]').count();
      await expect(card.locator('a[href*="jalilsynth-lab"]')).toHaveCount(soon ? 0 : 3 + build);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

    const ready = page.locator('#linear-regression');
    await expect(ready.getByRole('link', { name: ui[lang]['activities.open'] })).toHaveAttribute('href', 'https://colab.research.google.com/github/JalilSynth/jalilsynth-lab/blob/main/machine-learning/01-linear-regression/activity.ipynb');

    const reel = page.locator('#silent-night');
    const play = reel.getByRole('link', { name: ui[lang]['activities.play'] });
    await expect(play).toHaveAttribute('href', 'https://www.youtube.com/watch?v=QMOfRNCFWJQ');
    expect(asked).toEqual([]);
    await play.click();
    await expect(reel.locator('iframe')).toBeVisible();
    await expect.poll(() => asked[0]).toContain('https://www.youtube-nocookie.com/embed/QMOfRNCFWJQ');
    expect(blocked).toEqual([]);
  });

  test(`${lang}: se llega a las actividades desde el inicio`, async ({ page }) => {
    await page.goto(`${pre(lang)}/`);
    await page.getByRole('link', { name: ui[lang]['home.tourActivities'] }).click();
    await expect(page.locator('h1')).toHaveText(ui[lang]['activities.title']);
  });
}
