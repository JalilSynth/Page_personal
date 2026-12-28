import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// TEMPORAL (rama idiomas-nuevos): capturas y revisión de desborde. No va a main.
const N = ['zh', 'ja', 'ar', 'hi', 'id', 'ru'];
const all = [...readFileSync('dist/sitemap-0.xml', 'utf8').matchAll(/<loc>https:\/\/mrjalil\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]!);
const PAGES = ['', '/about', '/projects', '/services', '/services/forecasting', '/quantum-ai', '/activities', '/contact', '/samples', '/demos/kpi-dashboard', '/demos/forecast-lab', '/demos/inmuebles-dinamicos'];

for (const lang of [...N, 'en', 'es']) {
  test(`capturas ${lang}`, async ({ page }, info) => {
    test.setTimeout(240_000);
    for (const p of lang === 'en' || lang === 'es' ? ['', '/services/forecasting', '/about'] : PAGES) {
      await page.goto((lang === 'en' ? p || '/' : `/${lang}${p}`));
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(p === '' ? 2500 : 500);
      const name = `capturas/${lang}${p.replace(/\//g, '_') || '_inicio'}-${info.project.name}`;
      await page.screenshot({ path: `${name}.jpg`, type: 'jpeg', quality: 70 });
      await page.screenshot({ path: `${name}-completa.jpg`, type: 'jpeg', quality: 60, fullPage: true });
    }
    // Menú de idiomas (y el de páginas, en celular) abierto.
    await page.goto(lang === 'en' ? '/about' : `/${lang}/about`);
    await page.locator('header details[data-langsel] summary').first().click().catch(() => {});
    await page.waitForTimeout(300);
    await page.screenshot({ path: `capturas/${lang}_menu-${info.project.name}.jpg`, type: 'jpeg', quality: 70 });
  });
  test(`desborde ${lang}`, async ({ page }) => {
    test.setTimeout(240_000);
    const bad: string[] = [];
    for (const p of all.filter((u) => (lang === 'en' ? !/^\/(es|pt|fr|de|zh|ja|ar|hi|id|ru)\//.test(u) : u.startsWith(`/${lang}/`)))) {
      await page.goto(p, { waitUntil: 'load' });
      const r = await page.evaluate(() => {
        const W = window.innerWidth;
        const over = document.documentElement.scrollWidth - W;
        const cut = [...document.querySelectorAll<HTMLElement>('main *, header *, footer *')].filter((e) => {
          const cs = getComputedStyle(e);
          return e.children.length === 0 && (e.textContent ?? '').trim() && cs.overflowX === 'hidden' && cs.textOverflow !== 'ellipsis' && e.clientWidth > 4 && e.scrollWidth > e.clientWidth + 2;
        }).slice(0, 4).map((e) => `${e.tagName}.${e.className}: ${(e.textContent ?? '').trim().slice(0, 40)}`);
        const out = over > 0 ? [...document.querySelectorAll<HTMLElement>('main *, header *, footer *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > W + 1 || b.left < -1); }).slice(0, 4).map((e) => `${e.tagName}.${e.className}`) : [];
        return { over, cut, out };
      });
      if (r.over > 0 || r.cut.length) bad.push(`${p} ${JSON.stringify(r)}`);
    }
    console.log(`DESBORDE ${lang}: ${bad.length}\n${bad.join('\n')}`);
    expect(bad).toEqual([]);
  });
}
