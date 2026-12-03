import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const published = ['forecasting', 'dashboards-kpi', 'ml-custom', 'data-engineering', 'marketing-measurement', 'chatbots', 'websites', 'seo', 'digital-products'];
const drafts = ['video-editing', 'design', 'creative', 'clipping', 'ads', 'setter', 'shadow-operator'];

const visiblePrice = (page: Page, cur: 'mxn' | 'usd') => page.locator(`[data-cur="${cur}"]:visible`);

test.describe('índice', () => {
  for (const [lang, base, divisions] of [
    ['en', '/services', ['Data and AI', 'Web']],
    ['es', '/es/services', ['Datos e IA', 'Web']],
  ] as const) {
    test(`${base} muestra solo divisiones y servicios publicados`, async ({ page }) => {
      await page.goto(`${base}?still=1`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('main h2')).toHaveText(divisions as unknown as string[]);
      const links = page.locator('main article h3 a');
      await expect(links).toHaveCount(published.length);
      const hrefs = await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')));
      expect(hrefs.sort()).toEqual(published.map((s) => `${lang === 'es' ? '/es' : ''}/services/${s}`).sort());
      await expect(page.locator('main')).not.toContainText(/pr[oó]ximamente|coming soon/i);
    });
  }

  test('los borradores no generan página', async ({ request }) => {
    for (const slug of drafts) {
      expect((await request.get(`/services/${slug}`)).status(), slug).toBe(404);
      expect((await request.get(`/es/services/${slug}`)).status(), slug).toBe(404);
    }
  });

  test('Servicios está en la navegación', async ({ page }) => {
    await page.goto('/es?still=1');
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Servicios' })).toHaveAttribute('href', '/es/services');
  });
});

test.describe('página de servicio', () => {
  test('en: secciones en el orden del plan y CTA a /contact con parámetros', async ({ page }) => {
    await page.goto('/services/forecasting?still=1');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Forecasting');
    await expect(page.locator('main h2')).toHaveText(['The problem', 'How it works', 'The number I track', 'Packages', 'See it working', 'Tools, all free', 'Questions', 'Not sure which package fits?']);
    await expect(page.locator('#s-demo')).toHaveCount(1);
    await expect(page.locator('.pkg')).toHaveCount(3);
    const cta = page.locator('.pkg').nth(1).getByRole('link', { name: /Choose/ });
    await expect(cta).toHaveAttribute('href', '/contact?service=forecasting&package=standard');
    await expect(page.locator('section.cta').getByRole('link')).toHaveAttribute('href', '/contact?service=forecasting');
  });

  test('es: secciones, precios exactos y CTA a /es/contact', async ({ page }) => {
    await page.goto('/es/services/forecasting?still=1');
    await expect(page.locator('main h2')).toHaveText(['El problema', 'Cómo funciona', 'El número que rastreo', 'Paquetes', 'Míralo funcionando', 'Herramientas, todas gratuitas', 'Preguntas', '¿No sabes qué paquete te conviene?']);
    await expect(page.locator('.pkg').nth(0)).toContainText('$8,900');
    await expect(page.locator('.pkg').nth(2)).toContainText('$34,900 + $2,900/mes');
    await expect(page.locator('.pkg').nth(0)).toContainText('+ IVA');
    await expect(page.locator('.pkg').nth(0).getByRole('link', { name: /Elegir/ })).toHaveAttribute('href', '/es/contact?service=forecasting&package=basic');
  });

  test('chatbots avisa que Meta cobra aparte los mensajes de WhatsApp', async ({ page }) => {
    await page.goto('/es/services/chatbots?still=1');
    await expect(page.locator('main')).toContainText('Meta cobra aparte los mensajes de WhatsApp');
  });
});

test.describe('toggle MXN/USD', () => {
  test('con JS: respeta el idioma por defecto, usa aria-pressed y recuerda la elección', async ({ page }) => {
    await page.goto('/es/services/forecasting?still=1');
    const group = page.getByRole('group', { name: 'Moneda' });
    await expect(group).toBeVisible();
    const mxn = group.getByRole('button', { name: 'MXN' });
    const usd = group.getByRole('button', { name: 'USD' });
    await expect(mxn).toHaveAttribute('aria-pressed', 'true');
    await expect(usd).toHaveAttribute('aria-pressed', 'false');
    await expect(visiblePrice(page, 'usd')).toHaveCount(0);
    await expect(visiblePrice(page, 'mxn')).toHaveCount(3);

    await usd.click();
    await expect(usd).toHaveAttribute('aria-pressed', 'true');
    await expect(mxn).toHaveAttribute('aria-pressed', 'false');
    await expect(visiblePrice(page, 'mxn')).toHaveCount(0);
    await expect(page.locator('.pkg').nth(0)).toContainText('USD 500');
    await expect(page.locator('.vat:visible')).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('group', { name: 'Moneda' }).getByRole('button', { name: 'USD' })).toHaveAttribute('aria-pressed', 'true');
    // La elección también vale en el índice y en inglés.
    await page.goto('/services?still=1');
    await expect(visiblePrice(page, 'mxn')).toHaveCount(0);
    await expect(visiblePrice(page, 'usd').first()).toBeVisible();
  });

  test('con teclado se cambia con Enter y Espacio', async ({ page }) => {
    await page.goto('/services?still=1');
    const usd = page.getByRole('button', { name: 'USD' });
    const mxn = page.getByRole('button', { name: 'MXN' });
    await mxn.focus();
    await page.keyboard.press('Enter');
    await expect(mxn).toHaveAttribute('aria-pressed', 'true');
    await usd.focus();
    await page.keyboard.press('Space');
    await expect(usd).toHaveAttribute('aria-pressed', 'true');
  });

  test('el índice muestra «desde» y «+ IVA» en MXN', async ({ page }) => {
    await page.goto('/es/services?still=1');
    const card = page.locator('article', { hasText: 'Páginas web' });
    await expect(card).toContainText('desde');
    await expect(card).toContainText('$6,900');
    await expect(card).toContainText('+ IVA');
  });
});

test.describe('sin JS', () => {
  test.use({ javaScriptEnabled: false });
  test('se ven ambos precios y el toggle no estorba', async ({ page }) => {
    await page.goto('/es/services/forecasting?still=1');
    await expect(visiblePrice(page, 'mxn')).toHaveCount(3);
    await expect(visiblePrice(page, 'usd')).toHaveCount(3);
    await expect(page.getByRole('group', { name: 'Moneda' })).toBeHidden();
    await expect(page.locator('.pkg').nth(0).getByRole('link', { name: /Elegir/ })).toBeVisible();
  });
});

test.describe('contacto con servicio y paquete', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  });
  test('antepone servicio y paquete al mensaje', async ({ page }) => {
    await page.goto('/contact?service=forecasting&package=standard');
    await expect(page.getByLabel('Message')).toHaveValue('Service: forecasting\nPackage: standard\n\n');
    await page.goto('/es/contact?service=seo&package=audit');
    await expect(page.getByLabel('Mensaje')).toHaveValue('Servicio: seo\nPaquete: audit\n\n');
  });
  test('sin parámetros el mensaje queda vacío', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByLabel('Message')).toHaveValue('');
  });
});

test('pricing.json se genera del catálogo', async ({ request }) => {
  const r = await request.get('/pricing.json');
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.services.map((s: { slug: string }) => s.slug).sort()).toEqual([...published].sort());
  const f = j.services.find((s: { slug: string }) => s.slug === 'forecasting');
  expect(f.packages.map((p: { mxn: { amount: number }; usd: { amount: number } }) => [p.mxn.amount, p.usd.amount])).toEqual([[8900, 500], [19900, 1150], [34900, 1950]]);
});

test.describe('accesibilidad y responsivo', () => {
  const paths = ['/services', '/es/services', ...published.flatMap((s) => [`/services/${s}`, `/es/services/${s}`])];
  for (const path of paths) {
    test(`axe sin violaciones AA en ${path}`, async ({ page }) => {
      await page.goto(`${path}?still=1`);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }

  test('axe con USD elegido y FAQ abierta', async ({ page }) => {
    await page.goto('/services/forecasting?still=1');
    await page.getByRole('button', { name: 'USD' }).click();
    await page.locator('summary').first().click();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  for (const path of ['/services', '/es/services/forecasting', '/services/chatbots']) {
    test(`sin desborde horizontal a 320 px en ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`${path}?still=1`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('header a 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ['/', '/es', '/services', '/es/services', '/es/services/websites', '/services/dashboards-kpi', '/projects', '/about', '/now', '/contact']) {
    test(`el selector de idioma entra completo y no hay desborde en ${path}`, async ({ page }) => {
      await page.goto(`${path}?still=1`);
      const r = await page.evaluate(() => {
        const l = document.querySelector('header .lang')!.getBoundingClientRect();
        return { right: l.right, left: l.left, width: innerWidth, over: document.documentElement.scrollWidth - innerWidth };
      });
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.right).toBeLessThanOrEqual(r.width);
      expect(r.over).toBeLessThanOrEqual(0);
    });
  }
});
