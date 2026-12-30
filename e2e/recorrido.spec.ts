import { expect, test } from '@playwright/test';
import { LANGS, ui } from '../src/i18n/ui';

/** Recorrido en video del inicio: entre la presentación y Quantum + AI, y sin YouTube hasta pulsarlo. */
for (const lang of LANGS) {
  test(`${lang}: el recorrido va antes de Quantum + AI y solo carga YouTube al pulsarlo`, async ({ page }) => {
    const asked: string[] = [];
    const blocked: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
    await page.route(/youtube|ytimg/, (r) => { asked.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: '<title>video</title>' }); });
    await page.goto(lang === 'en' ? '/' : `/${lang}/`);
    const features = await page.locator('main [data-feature]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.feature));
    expect(features.slice(0, 2)).toEqual(['tour', 'quantum-ai']);
    const channel = 'https://www.youtube.com/@MRJalilSynth';
    await expect(page.locator('[data-feature="tour"]').getByRole('link', { name: ui[lang]['home.tourChannel'] })).toHaveAttribute('href', channel);
    await expect(page.locator(`.hero__plate a[href="${channel}"]`)).toBeVisible();
    const play = page.locator('[data-feature="tour"]').getByRole('link', { name: ui[lang]['home.tourPlay'] });
    await play.scrollIntoViewIfNeeded();
    await expect(play).toHaveAttribute('href', 'https://www.youtube.com/watch?v=d4d32IHgQ8c');
    await expect(play.locator('img')).toHaveJSProperty('complete', true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(asked).toEqual([]);
    await play.click();
    await expect(page.getByTitle(ui[lang]['home.tourFrame'])).toBeVisible();
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    expect(asked[0]).toContain('https://www.youtube-nocookie.com/embed/d4d32IHgQ8c');
    expect(blocked).toEqual([]);
  });
}
