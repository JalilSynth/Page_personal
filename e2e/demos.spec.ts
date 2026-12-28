import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { sampleBarT } from '../src/i18n/components';
import { shellT } from '../src/i18n/demos';
import { htmlLang } from '../src/i18n/bundle';
import { EXTRA_LANGS, LANGS, type Lang } from '../src/i18n/ui';

/** Textos esperados de la barra y del sello «datos sintéticos» en cada idioma. */
const bar = (l: Lang) => sampleBarT(l);
const synth = (l: Lang) => shellT(l).synthetic;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const demos = [
  ['en', '/demos/kpi-dashboard', 'dashboards-kpi'],
  ['es', '/es/demos/kpi-dashboard', 'dashboards-kpi'],
  ['en', '/demos/forecast-lab', 'forecasting'],
  ['es', '/es/demos/forecast-lab', 'forecasting'],
  ...EXTRA_LANGS.flatMap((l) => [
    [l, `/${l}/demos/kpi-dashboard`, 'dashboards-kpi'] as const,
    [l, `/${l}/demos/forecast-lab`, 'forecasting'] as const,
  ]),
] as const;

for (const [lang, path, slug] of demos) {
  test.describe(path, () => {
    test('barra delgada fija, enlace a la ficha, datos sintéticos y sin desborde', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[lang]);
      const T = bar(lang);
      const sb = page.locator('.samplebar');
      await expect(sb.locator('.samplebar__text')).toHaveText(new RegExp(`${esc(T.by)}\\s*·\\s*${esc(T.back)}`));
      await expect(sb.getByRole('link', { name: T.back, exact: true })).toHaveAttribute('href', `${lang === 'en' ? '' : `/${lang}`}/services/${slug}`);
      // Selector de idioma con todos los idiomas, que llevan a la misma demo.
      await expect(sb.locator('details[data-langsel] a[hreflang]')).toHaveCount(LANGS.length);
      await expect(sb.locator('details[data-langsel] a[hreflang="de-DE"]')).toHaveAttribute('href', `/de${path.replace(new RegExp(`^/(${LANGS.join('|')})(?=/)`), '')}`);
      expect(await sb.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
      expect((await sb.boundingBox())!.height).toBeLessThanOrEqual(40);
      await expect(page.locator('.synth')).toContainText(synth(lang));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
    test('la barra fija no tapa el foco ni el contenido', async ({ page }) => {
      await page.goto(path);
      const barBottom = (await page.locator('.samplebar').boundingBox())!.height;
      const h1Top = (await page.locator('h1').boundingBox())!.y;
      expect(h1Top).toBeGreaterThanOrEqual(barBottom);
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        const top = await page.evaluate(() => (document.activeElement && document.activeElement !== document.body ? document.activeElement.getBoundingClientRect().top : 999));
        if (!(await page.locator('.samplebar :focus').count())) expect(top).toBeGreaterThanOrEqual(barBottom - 1);
      }
    });
    test('axe sin violaciones AA', async ({ page }) => {
      await page.goto(path);
      await page.locator('[data-out="summary"]').waitFor({ state: 'attached' });
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  });
}

test.describe('kpi-dashboard interactivo', () => {
  test('cambiar periodo y canales recalcula; siempre queda un canal; el deslizador mueve la semana', async ({ page }) => {
    await page.goto('/demos/kpi-dashboard');
    const rev = page.locator('[data-fig="revenue"] .fig__val');
    const before = await rev.textContent();
    await page.getByLabel('Last 12 months').check();
    await expect(rev).not.toHaveText(before!);
    await expect(page.locator('.cohorts tbody tr')).toHaveCount(12);
    await page.getByLabel('Last 3 months').check();
    await expect(page.locator('.cohorts tbody tr')).toHaveCount(3);

    // Solo orgánico: CAC y ROAS no aplican (sin gasto), no son cero.
    for (const c of ['Paid search', 'Paid social', 'Email']) await page.getByLabel(c).uncheck();
    await expect(page.locator('[data-fig="cac"] .fig__val')).toHaveText('n/a');
    await expect(page.locator('[data-fig="roas"] .fig__val')).toHaveText('n/a');
    // El último canal no se puede apagar.
    await page.getByLabel('Organic').click();
    await expect(page.getByLabel('Organic')).toBeChecked();

    const slider = page.getByLabel('Inspect week');
    const readout = page.locator('[data-out="readout"]');
    const last = await readout.textContent();
    await slider.focus();
    await page.keyboard.press('Home');
    await expect(readout).not.toHaveText(last!);
    await expect(page.locator('[data-out="summary"]')).toContainText('Organic');
  });

  test('la tabla alternativa de las semanas tiene datos', async ({ page }) => {
    await page.goto('/es/demos/kpi-dashboard');
    await page.locator('summary', { hasText: 'Ingresos semanales en tabla' }).click();
    expect(await page.locator('[data-out="weeks"] tbody tr').count()).toBeGreaterThan(20);
  });

  test('es determinista: dos cargas dan las mismas cifras', async ({ page }) => {
    await page.goto('/demos/kpi-dashboard');
    const a = await page.locator('.ledger').innerText();
    await page.reload();
    expect(await page.locator('.ledger').innerText()).toBe(a);
  });
});

test.describe('forecast-lab interactivo', () => {
  test('modelo, horizonte y origen cambian pronóstico y métricas; la cobertura va de 0 a 100 %', async ({ page }) => {
    await page.goto('/demos/forecast-lab');
    const wape = page.locator('.stat').first().locator('.stat__val');
    const hw = await wape.textContent();
    await page.getByLabel(/^Seasonal naive/).check();
    await expect(wape).not.toHaveText(hw!);
    await expect(page.locator('.stat').first().locator('.stat__extra')).toHaveText('This is the baseline');
    await expect(page.locator('[data-out="baseline-legend"]')).toBeHidden();

    await page.getByLabel(/^Holt-Winters/).check();
    await expect(page.locator('[data-out="baseline-legend"]')).toBeVisible();
    await page.getByLabel(/^Horizon/).fill('12');
    await expect(page.locator('[data-out="hv"]')).toHaveText('12 months');
    await expect(page.locator('.chart .ch-fc-dot')).toHaveCount(12);
    await page.getByLabel('95 %').check();
    await expect(page.locator('[data-out="levelname"]')).toHaveText('95 % interval · Conformal');

    // Cobertura nominal vs observada para los dos métodos.
    const cov = page.locator('table.cov');
    await expect(cov.locator('thead')).toContainText(/Nominal.*Normal.*Conformal/);
    await expect(cov.locator('tbody tr')).toHaveCount(2);
    for (const t of await cov.locator('tbody td').allTextContents()) {
      const n = parseInt(t, 10);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(100);
    }
    await expect(cov.locator('td.is-sel')).toHaveCount(2);
    await page.getByLabel(/^Normal/).check();
    await expect(page.locator('[data-out="levelname"]')).toHaveText('95 % interval · Normal');
    await expect(page.locator('.calib')).toContainText('Normal');

    // El origen se limita para que siempre queden meses reales con qué comparar.
    const origin = page.getByLabel(/^Forecast origin/);
    expect(Number(await origin.getAttribute('max'))).toBe(72 - 12);
  });

  test('con el origen en el mínimo la tabla compara 6 meses reales y marca dentro o fuera', async ({ page }) => {
    await page.goto('/es/demos/forecast-lab');
    await page.getByText('Este pronóstico en tabla').click();
    const rows = page.locator('[data-out="table"] tbody tr');
    await expect(rows).toHaveCount(6);
    await expect(rows.first().locator('td').last()).toHaveText(/sí|no/);
    await expect(page.locator('[data-out="summary"]')).toContainText('WAPE');
  });
});

test.describe('gestos de las demos', () => {
  test('arrastrar la gráfica mueve el origen del pronóstico', async ({ page }) => {
    await page.goto('/demos/forecast-lab');
    const origin = page.locator('#f-o');
    const chart = page.locator('[data-out="chart"]');
    await chart.scrollIntoViewIfNeeded();
    const box = (await chart.boundingBox())!;
    const before = Number(await origin.inputValue());
    await page.mouse.move(box.x + box.width * 0.72, box.y + 150);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + 150, { steps: 6 });
    await page.mouse.up();
    expect(Number(await origin.inputValue())).toBeLessThan(before);
    await expect(page.locator('.fold')).toHaveCount(6);
  });

  test('«Run through time» avanza mes a mes y se puede pausar', async ({ page }) => {
    await page.goto('/demos/forecast-lab');
    const origin = page.locator('#f-o');
    await origin.fill('40');
    await page.getByRole('button', { name: 'Run through time' }).click();
    await expect.poll(async () => Number(await origin.inputValue())).toBeGreaterThan(41);
    await page.getByRole('button', { name: 'Pause' }).click();
    const at = await origin.inputValue();
    await page.waitForTimeout(1200);
    expect(await origin.inputValue()).toBe(at);
  });

  test('tocar un gajo deja solo ese canal y el botón los devuelve', async ({ page }) => {
    await page.goto('/demos/kpi-dashboard');
    await expect(page.locator('.gajo')).toHaveCount(4);
    await page.locator('.gajo--search .seg-fill').click();
    await expect(page.locator('.gajo')).toHaveCount(1);
    await expect(page.getByLabel('Organic')).not.toBeChecked();
    await expect(page.getByLabel('Paid search')).toBeChecked();
    await page.getByRole('button', { name: 'Back to all channels' }).click();
    await expect(page.locator('.gajo')).toHaveCount(4);
  });
});

test('las fichas dashboards-kpi y forecasting enlazan a su demo', async ({ page }) => {
  for (const [path, href] of [
    ['/services/dashboards-kpi', '/demos/kpi-dashboard'],
    ['/es/services/forecasting', '/es/demos/forecast-lab'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('#s-demo')).toBeVisible();
    await expect(page.locator('section[aria-labelledby="s-demo"] a')).toHaveAttribute('href', href);
  }
  await page.goto('/services/seo');
  await expect(page.locator('#s-demo')).toHaveCount(0);
});

test.describe('figura de Datos en /services', () => {
  test('tiene texto alternativo y enlaces a las demos', async ({ page }) => {
    await page.goto('/services');
    const svg = page.locator('figure.anat svg');
    await expect(svg).toHaveAttribute('role', 'img');
    await expect(svg).toHaveAttribute('aria-label', /forecasting pipeline/);
    await expect(page.locator('figure.anat a')).toHaveCount(2);
  });
  test('con prefers-reduced-motion el flujo queda quieto', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/services');
    expect(await page.locator('figure.anat .flow').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
    await ctx.close();
    const ctx2 = await browser.newContext({ reducedMotion: 'no-preference' });
    const p2 = await ctx2.newPage();
    await p2.goto('/services');
    expect(await p2.locator('figure.anat .flow').first().evaluate((e) => getComputedStyle(e).animationName)).not.toBe('none');
    await ctx2.close();
  });
});
