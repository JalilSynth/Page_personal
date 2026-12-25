import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = ['/', '/about', '/projects', '/quantum-ai', '/activities', '/now', '/contact', '/contact/sent', '/contact/error', '/es', '/es/about', '/es/projects', '/es/quantum-ai', '/es/activities', '/es/now', '/es/contact', '/es/contact/sent', '/es/contact/error'];

for (const path of pages) {
  test(`axe sin violaciones AA en ${path}`, async ({ page }) => {
    await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
    await page.goto(`${path}?still=1`);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
