import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TA = '/es/muestras/tierra-alta';
const noOverflow = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe('indice de muestras', () => {
  for (const [lang, path, h1, btn] of [['en', '/samples', 'Sample sites', 'View demo'], ['es', '/es/muestras', 'Sitios de muestra', 'Ver demo']] as const) {
    test(`${path}: tarjeta con captura, giro, nombre y boton`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
      const card = page.locator('article.card').first();
      await expect(card.locator('img')).toBeVisible();
      await expect(card.getByRole('heading', { name: 'Tierra Alta' })).toBeVisible();
      await expect(card.getByRole('link', { name: new RegExp(btn) })).toHaveAttribute('href', TA);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    });
    test(`${path}: navegacion y axe`, async ({ page }) => {
      await page.goto(path);
      const nav = page.getByRole('navigation', { name: lang === 'es' ? 'Principal' : 'Main' });
      await expect(nav.getByRole('link', { name: lang === 'es' ? 'Muestras' : 'Samples' })).toHaveAttribute('aria-current', 'page');
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
  test('alternos de idioma apuntan a la otra ruta', async ({ page }) => {
    await page.goto('/samples');
    const sel = page.locator('header details[data-langsel]');
    await expect(sel.locator('a[hreflang="es"]')).toHaveAttribute('href', '/es/muestras');
    await expect(sel.locator('a[hreflang="pt-BR"]')).toHaveAttribute('href', '/pt/samples');
    await expect(page.locator('link[rel="alternate"][hreflang="de-DE"]')).toHaveAttribute('href', /\/de\/samples$/);
    // Créditos solo existen en en/es: hreflang solo de esos dos y el selector lleva a la otra ruta.
    await page.goto('/es/muestras/creditos');
    await expect(page.locator('header details[data-langsel] a[hreflang="en"]')).toHaveAttribute('href', '/samples/credits');
    await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveCount(0);
    // Índice en pt/fr/de: nota de que los sitios están en español.
    await page.goto('/de/samples');
    await expect(page.locator('.esnote')).toBeVisible();
  });
  test('/muestras redirige a /es/muestras', async ({ page }) => {
    await page.goto('/muestras');
    await page.waitForURL('**/es/muestras');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sitios de muestra');
  });
  test('la ficha websites enlaza a las muestras', async ({ page }) => {
    await page.goto('/es/services/websites');
    await expect(page.getByRole('link', { name: 'Ver los sitios de muestra' })).toHaveAttribute('href', '/es/muestras');
  });
});

test.describe('creditos', () => {
  for (const path of ['/es/muestras/creditos', '/samples/credits']) {
    test(`${path}: tabla con autor, licencia y URL, sin recursos externos cargados`, async ({ page }) => {
      const ext: string[] = [];
      page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) ext.push(r.url()); });
      await page.goto(path);
      const rows = page.locator('tbody tr');
      expect(await rows.count()).toBeGreaterThanOrEqual(6);
      await expect(page.locator('tbody')).toContainText('SIL Open Font License 1.1');
      await expect(page.locator('tbody a').first()).toHaveAttribute('href', /^https:\/\//);
      expect(ext).toEqual([]);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});

test.describe('Tierra Alta', () => {
  test('SampleBar, WhatsApp de ejemplo, sin desborde', async ({ page }) => {
    await page.goto(TA);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.samplebar').getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/es/muestras');
    const wa = page.locator('a.wa');
    await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(wa).toContainText('Ejemplo');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('llms.txt');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('filtros por categoria, precio y tecnica', async ({ page }) => {
    await page.goto(TA);
    const visible = page.locator('[data-product]:not([hidden])');
    await expect(page.locator('form[data-filters]')).toBeVisible();
    await expect(visible).toHaveCount(12);
    await page.getByLabel('Categoría').selectOption('textiles');
    await expect(visible).toHaveCount(5);
    await page.getByLabel('Precio').selectOption('500-1000');
    await expect(visible).toHaveCount(2);
    await expect(page.locator('[data-count]')).toContainText('Mostrando 2 de 12');
    await page.getByLabel('Categoría').selectOption('');
    await page.getByLabel('Precio').selectOption('all');
    await page.getByLabel('Técnica').selectOption('Barro bruñido');
    await expect(visible).toHaveCount(2);
    await page.getByLabel('Categoría').selectOption('cesteria');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(visible).toHaveCount(12);
  });

  test('ficha, carrito, cantidades, persistencia y pago de prueba', async ({ page }) => {
    await page.goto(TA);
    await page.getByRole('link', { name: 'Jarrón Ceniza' }).first().click();
    await expect(page).toHaveURL(`${TA}/producto/jarron-ceniza`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jarrón Ceniza');
    await expect(page.locator('.pdp__price')).toContainText('$1,280 MXN');
    await expect(page.locator('.pdp__price')).toContainText('Precio de ejemplo');
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('[data-added]')).toContainText('se agregó');
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('[data-cart-count]')).toContainText('2');
    await page.goto(`${TA}/producto/cuenco-maiz`);
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await page.goto(`${TA}/carrito`);
    await expect(page.locator('.line')).toHaveCount(2);
    await expect(page.locator('[data-sub]')).toHaveText('$2,980 MXN');
    await expect(page.locator('[data-ship]')).toHaveText('Gratis');
    await page.getByRole('button', { name: 'Quitar una unidad de Jarrón Ceniza' }).click();
    await expect(page.locator('[data-sub]')).toHaveText('$1,700 MXN');
    await page.getByRole('button', { name: 'Quitar Jarrón Ceniza' }).click();
    await expect(page.locator('.line')).toHaveCount(1);
    await expect(page.locator('[data-ship]')).toHaveText('$150 MXN');
    await expect(page.locator('[data-total]')).toHaveText('$570 MXN');
    await page.reload();
    await expect(page.locator('.line')).toHaveCount(1);
    await page.getByRole('button', { name: 'Ir al pago de prueba' }).click();
    await expect(page.locator('[data-checkout]')).toContainText('no escribas datos reales');
    await page.getByLabel('Nombre (cualquiera)').fill('Prueba');
    await page.getByLabel('Correo (inventado)').fill('a@ejemplo.com');
    await page.getByRole('button', { name: 'Simular pedido' }).click();
    await expect(page.locator('[data-done]')).toContainText('No se cobró nada');
    await expect(page.locator('[data-cart-count]')).toContainText('0');
    expect(await page.evaluate(() => localStorage.getItem('ta-cart-v1'))).toBe('[]');
  });

  test('JSON-LD valido: Organization, FAQPage y Product', async ({ page, request }) => {
    const read = async (url: string) => {
      await page.goto(url);
      return (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    };
    const home = await read(TA);
    const graph = home.find((o) => o['@graph'])['@graph'];
    expect(graph.map((n: { '@type': string }) => n['@type'])).toEqual(['Organization', 'WebSite']);
    const faq = home.find((o) => o['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(6);
    expect(faq.mainEntity[0]).toMatchObject({ '@type': 'Question', acceptedAnswer: { '@type': 'Answer' } });
    const prod = (await read(`${TA}/producto/rebozo-alba`))[0];
    expect(prod).toMatchObject({ '@type': 'Product', name: 'Rebozo Alba', offers: { '@type': 'Offer', price: '2400', priceCurrency: 'MXN' } });
    expect((await request.get(new URL(prod.image).pathname)).headers()['content-type']).toContain('image/svg+xml');
    const llms = await request.get(`${TA}/llms.txt`);
    expect(llms.ok()).toBe(true);
    expect(await llms.text()).toContain('EJEMPLO');
  });

  for (const path of [TA, `${TA}/producto/jarron-ceniza`, `${TA}/carrito`]) {
    test(`${path}: axe sin violaciones AA y sin desborde`, async ({ page }) => {
      await page.goto(path);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});

const CA = '/es/muestras/clinica-alba';
test.describe('Clinica Alba', () => {
  test('indice: tarjeta con enlace a la demo', async ({ page }) => {
    await page.goto('/es/muestras');
    const card = page.locator('article.card', { has: page.getByRole('heading', { name: 'Clínica Alba' }) });
    await expect(card.locator('img')).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver demo/ })).toHaveAttribute('href', CA);
  });

  test('SampleBar, aviso 911, WhatsApp de ejemplo y recuadro', async ({ page }) => {
    await page.goto(CA);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.ca-emerg')).toContainText('En una emergencia llama al 911');
    await expect(page.locator('a.wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(page.locator('a.wa')).toContainText('Ejemplo');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('MedicalClinic');
    await expect(page.locator('.doc .ejemplo').first()).toHaveText('Ejemplo');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('agenda simulada: flujo completo, aviso de demo y sin peticiones de datos', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${CA}/agenda`);
    await expect(page.getByRole('button', { name: 'Simular cita' })).toBeDisabled();
    await page.getByLabel('Especialidad').selectOption('pediatria');
    await expect(page.getByLabel('Médico')).toHaveValue('ximena-torrealba');
    await page.locator('[data-days] label').nth(1).click();
    await page.locator('[data-times] label').first().click();
    await expect(page.locator('[data-summary]')).toContainText('Pediatría');
    await page.getByRole('button', { name: 'Simular cita' }).click();
    await expect(page.getByRole('heading', { name: /Cita simulada/ })).toBeFocused();
    await expect(page.locator('[data-done]')).toContainText('No se agendó nada');
    await expect(page.locator('[data-done]')).toContainText('no se envió nada');
    await expect(page.locator('[data-result]')).toContainText('Dra. Ximena Torrealba');
    await page.getByRole('button', { name: 'Probar otra cita' }).click();
    await expect(page.getByLabel('Especialidad')).toHaveValue('');
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('JSON-LD: MedicalClinic, Physician y FAQPage; llms.txt', async ({ page, request }) => {
    await page.goto(CA);
    const all = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const graph = all.find((o) => o['@graph'])['@graph'];
    expect(graph[0]['@type']).toBe('MedicalClinic');
    expect(graph.some((n: { '@type': string }) => n['@type'] === 'Physician')).toBe(true);
    expect(all.find((o) => o['@type'] === 'FAQPage').mainEntity.length).toBeGreaterThanOrEqual(6);
    expect(await (await request.get(`${CA}/llms.txt`)).text()).toContain('EJEMPLO');
  });

  test('privacidad: marcada como plantilla de ejemplo', async ({ page }) => {
    await page.goto(`${CA}/privacidad`);
    await expect(page.locator('.notice').first()).toContainText('no es asesoría legal');
  });

  for (const path of [CA, `${CA}/agenda`, `${CA}/privacidad`]) {
    test(`${path}: axe AA y sin desborde`, async ({ page }) => {
      await page.goto(path);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
  test('agenda: axe con el flujo abierto', async ({ page }) => {
    await page.goto(`${CA}/agenda`);
    await page.getByLabel('Especialidad').selectOption('medicina-general');
    await page.getByLabel('Médico').selectOption('teodoro-albarran');
    await page.locator('[data-days] label').first().click();
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

const GB = '/es/muestras/grupo-basalto';
test.describe('Grupo Basalto', () => {
  test('indice: tarjeta con captura y enlace a la demo', async ({ page }) => {
    await page.goto('/es/muestras');
    const card = page.locator('article.card', { has: page.getByRole('heading', { name: 'Grupo Basalto' }) });
    await expect(card.locator('img')).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver demo/ })).toHaveAttribute('href', GB);
  });

  test('SampleBar, WhatsApp de ejemplo, recuadro y marcas de ejemplo', async ({ page }) => {
    await page.goto(GB);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.samplebar').getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/es/muestras');
    await expect(page.locator('a.wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(page.locator('a.wa')).toContainText('Ejemplo');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('GeneralContractor');
    await expect(page.locator('.stats .ejemplo')).toHaveCount(3);
    await expect(page.locator('.q-tag').first()).toHaveText('Certificación de ejemplo');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('portafolio: filtros por tipo, estado y año', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    const visible = page.locator('[data-project]:not([hidden])');
    await expect(visible).toHaveCount(10);
    await page.getByLabel('Tipo').selectOption('industrial');
    await expect(visible).toHaveCount(3);
    await page.getByLabel('Estado').selectOption('en-obra');
    await expect(visible).toHaveCount(1);
    await expect(page.locator('[data-count]')).toContainText('Mostrando 1 de 10');
    await page.getByLabel('Año').selectOption('2020');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(visible).toHaveCount(10);
    await expect(page.locator('[data-empty]')).toBeHidden();
    await page.getByLabel('Año').selectOption('2025');
    await expect(visible).toHaveCount(3);
  });

  test('ficha de proyecto: datos, alcance y JSON-LD', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    await page.getByRole('link', { name: 'Torre Sauce' }).first().click();
    await expect(page).toHaveURL(`${GB}/proyectos/torre-sauce`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Torre Sauce');
    await expect(page.locator('.fx')).toContainText('18,400 m²');
    await expect(page.locator('.fx .ejemplo').first()).toHaveText('Ejemplo');
    await expect(page.getByRole('heading', { name: 'Alcance' })).toBeVisible();
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld['@type']).toBe('BreadcrumbList');
  });

  test('cotización simulada: validación, rango, aviso de demo y sin peticiones no-GET', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${GB}/cotizacion`);
    await page.getByRole('button', { name: 'Calcular rango de ejemplo' }).click();
    await expect(page.locator('#q-m2-e')).toContainText('entre 20 y 100,000');
    await expect(page.getByLabel('Superficie en m²')).toBeFocused();
    await page.getByLabel('Superficie en m²').fill('1000');
    await page.getByRole('radio', { name: 'Industrial' }).check();
    await page.getByRole('button', { name: 'Calcular rango de ejemplo' }).click();
    await expect(page.locator('#q-place-e')).toContainText('ubicación');
    await page.getByLabel('Ubicación de la obra').fill('Zona inventada');
    await page.getByLabel('Plazo deseado').selectOption('holgado');
    await page.getByRole('button', { name: 'Calcular rango de ejemplo' }).click();
    await expect(page.getByRole('heading', { name: /Cotización simulada/ })).toBeFocused();
    await expect(page.locator('[data-range]')).toContainText('$8,820,000 MXN');
    await expect(page.locator('[data-range]')).toContainText('$10,780,000 MXN');
    await expect(page.locator('[data-done]')).toContainText('No se envió nada');
    await page.getByRole('button', { name: 'Probar otra cotización' }).click();
    await expect(page.getByLabel('Superficie en m²')).toHaveValue('');
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('JSON-LD: GeneralContractor y FAQPage; llms.txt', async ({ page, request }) => {
    await page.goto(GB);
    const all = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(all.find((o) => o['@graph'])['@graph'][0]['@type']).toBe('GeneralContractor');
    expect(all.find((o) => o['@type'] === 'FAQPage').mainEntity.length).toBeGreaterThanOrEqual(6);
    expect(await (await request.get(`${GB}/llms.txt`)).text()).toContain('EJEMPLO');
  });

  for (const path of [GB, `${GB}/proyectos`, `${GB}/proyectos/cielo-norte`, `${GB}/cotizacion`]) {
    test(`${path}: axe AA y sin desborde`, async ({ page }) => {
      await page.goto(path);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
  test('cotización: axe con errores y con confirmación', async ({ page }) => {
    await page.goto(`${GB}/cotizacion`);
    await page.getByRole('button', { name: 'Calcular rango de ejemplo' }).click();
    let r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await page.getByLabel('Superficie en m²').fill('200');
    await page.getByLabel('Ubicación de la obra').fill('Zona inventada');
    await page.getByRole('button', { name: 'Calcular rango de ejemplo' }).click();
    r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

const RO = '/es/muestras/rivera-ochoa';
test.describe('Rivera & Ochoa', () => {
  test('indice: tarjeta con captura y enlace a la demo', async ({ page }) => {
    await page.goto('/es/muestras');
    const card = page.locator('article.card', { has: page.getByRole('heading', { name: 'Rivera & Ochoa' }) });
    await expect(card.locator('img')).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver demo/ })).toHaveAttribute('href', RO);
  });

  test('SampleBar, WhatsApp de ejemplo, recuadro y marcas de ejemplo', async ({ page }) => {
    await page.goto(RO);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.samplebar').getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/es/muestras');
    await expect(page.locator('a.wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(page.locator('a.wa')).toContainText('Ejemplo');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('AccountingService');
    await expect(page.locator('.stats .ejemplo')).toHaveCount(3);
    await expect(page.locator('.person .ced')).toHaveCount(4);
    for (const t of await page.locator('.person .ced').allTextContents()) expect(t).toContain('Ejemplo');
    await expect(page.locator('.area')).toHaveCount(6);
    await expect(page.locator('.ro-foot')).toContainText('00 0000 0000');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('calculadora: valores conocidos, validación y aviso', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${RO}/calculadora`);
    await expect(page.locator('.notice').first()).toContainText('no es asesoría fiscal');
    await expect(page.locator('.notice').first()).toContainText('De ejemplo, no es asesoría fiscal');
    await expect(page.locator('.notice').first()).toContainText('art. 113-E de la Ley del ISR');
    // Tabla real con vigencia y fuente del SAT.
    const rates = page.locator('section.rates');
    await expect(rates.locator('tbody tr')).toHaveCount(5);
    await expect(rates.locator('tbody')).toContainText('2.5 %');
    await expect(rates).toContainText('13-11-2026');
    await expect(rates).toContainText('1 de enero de 2027');
    await expect(rates.locator('a[href*="sat.gob.mx"]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    await expect(page.locator('#c-ingreso-e')).toContainText('Escribe un monto');
    await expect(page.getByLabel(/Ingresos cobrados/)).toBeFocused();
    await page.getByLabel(/Ingresos cobrados/).fill('6,000,000');
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    await expect(page.locator('#c-ingreso-e')).toContainText('solo se calcula hasta');
    await page.getByLabel(/Ingresos cobrados/).fill('45,000');
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    const isr = page.locator('.calc').first().locator('[data-result]');
    await expect(isr).toBeVisible();
    await expect(isr.locator('[data-out="tasa"]')).toHaveText('1.1 %');
    await expect(isr.locator('[data-out="impuesto"]')).toHaveText('$495.00 MXN');
    await expect(isr.locator('[data-out="neto"]')).toHaveText('$44,505.00 MXN');
    await expect(isr).toContainText('no es asesoría fiscal');
    await expect(isr.locator('[data-out="tabla"]')).toContainText('Art. 113-E LISR');

    await page.getByLabel(/Ventas del periodo/).fill('100000');
    await page.getByLabel(/Compras y gastos/).fill('40,000');
    await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
    const iva = page.locator('.calc').nth(1).locator('[data-result]');
    await expect(iva.locator('[data-out="trasladado"]')).toHaveText('$16,000.00 MXN');
    await expect(iva.locator('[data-out="acreditable"]')).toHaveText('$6,400.00 MXN');
    await expect(iva.locator('[data-out="saldo-label"]')).toHaveText('Saldo a pagar (ejemplo)');
    await expect(iva.locator('[data-out="saldo"]')).toHaveText('$9,600.00 MXN');
    await page.getByLabel(/Compras y gastos/).fill('500000');
    await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
    await expect(iva.locator('[data-out="saldo-label"]')).toHaveText('Saldo a favor (ejemplo)');
    await page.getByLabel(/Ventas del periodo/).fill('x');
    await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
    await expect(page.locator('#c-ventas-e')).toBeVisible();
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('blog: lista, artículo, marcas de ejemplo y BlogPosting', async ({ page }) => {
    await page.goto(`${RO}/blog`);
    await expect(page.locator('.post')).toHaveCount(3);
    await expect(page.locator('.post .ejemplo')).toHaveCount(3);
    await page.getByRole('link', { name: /Cinco hábitos/ }).click();
    await expect(page).toHaveURL(`${RO}/blog/orden-documental-antes-de-cerrar-el-mes`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cinco hábitos');
    await expect(page.locator('.article')).toContainText('no constituye asesoría');
    await expect(page.locator('.article time')).toHaveAttribute('datetime', '2026-10-06');
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld['@type']).toBe('BlogPosting');
    expect(ld.author['@type']).toBe('Person');
    expect(ld.headline).toContain('ejemplo');
  });

  test('agenda simulada: flujo completo, aviso de demo y sin peticiones no-GET', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${RO}/asesoria`);
    await expect(page.getByRole('button', { name: 'Simular asesoría' })).toBeDisabled();
    await page.getByLabel('Área').selectOption('fiscal');
    await page.getByRole('radio', { name: 'En la oficina (ficticia)' }).check();
    await page.locator('[data-days] input').first().check();
    await page.locator('[data-times] input').first().check();
    await expect(page.locator('[data-summary]')).toContainText('Fiscal');
    await page.getByRole('button', { name: 'Simular asesoría' }).click();
    await expect(page.getByRole('heading', { name: /Asesoría simulada/ })).toBeFocused();
    await expect(page.locator('[data-done]')).toContainText('No se agendó nada');
    await expect(page.locator('[data-result]')).toContainText('Fiscal');
    await page.getByRole('button', { name: 'Probar otra asesoría' }).click();
    await expect(page.getByLabel('Área')).toHaveValue('');
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('JSON-LD: AccountingService, LegalService y FAQPage parseables; llms.txt', async ({ page, request }) => {
    await page.goto(RO);
    const all = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(all.find((o) => o['@graph'])['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual(['AccountingService', 'LegalService']);
    const faq = all.find((o) => o['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(6);
    const txt = await (await request.get(`${RO}/llms.txt`)).text();
    expect(txt).toContain('EJEMPLO');
    expect(txt).toContain('NO es asesoría fiscal');
  });

  for (const path of [RO, `${RO}/calculadora`, `${RO}/blog`, `${RO}/blog/primer-contrato-de-trabajo-preguntas`, `${RO}/asesoria`]) {
    test(`${path}: axe AA y sin desborde`, async ({ page }) => {
      await page.goto(path);
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
  test('calculadora y agenda: axe con errores y resultados abiertos', async ({ page }) => {
    await page.goto(`${RO}/calculadora`);
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
    let r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await page.getByLabel(/Ingresos cobrados/).fill('45000');
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    await page.getByLabel(/Ventas del periodo/).fill('100000');
    await page.getByLabel(/Compras y gastos/).fill('40000');
    await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
    r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await page.goto(`${RO}/asesoria`);
    await page.getByLabel('Área').selectOption('nomina');
    await page.locator('[data-days] input').first().check();
    await page.locator('[data-times] input').first().check();
    r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await page.getByRole('button', { name: 'Simular asesoría' }).click();
    r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

const AP = '/es/muestras/academia-polar';
test.describe('Academia Polar', () => {
  test('indice: tarjeta con captura y enlace a la demo', async ({ page }) => {
    await page.goto('/es/muestras');
    const card = page.locator('article.card', { has: page.getByRole('heading', { name: 'Academia Polar' }) });
    await expect(card.locator('img')).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver demo/ })).toHaveAttribute('href', AP);
  });

  test('SampleBar, WhatsApp de ejemplo, recuadro y marcas de ejemplo', async ({ page }) => {
    await page.goto(AP);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.samplebar').getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/es/muestras');
    await expect(page.locator('a.wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(page.locator('a.wa')).toContainText('Ejemplo');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('EducationalOrganization');
    await expect(page.locator('.stats .ejemplo')).toHaveCount(3);
    await expect(page.locator('.quotes .ejemplo')).toHaveCount(3);
    await expect(page.locator('.teacher')).toHaveCount(4);
    await expect(page.locator('.pl-foot')).toContainText('00 0000 0000');
    await expect(page.locator('.pl-foot')).toContainText('No se afirma incorporación a la SEP');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('filtro de cursos por nivel y materia', async ({ page }) => {
    await page.goto(`${AP}/cursos`);
    const shown = page.locator('[data-courses] > .course:not([hidden])');
    await expect(shown).toHaveCount(12);
    await page.getByLabel('Primaria', { exact: false }).first().check({ force: true });
    await expect(shown).toHaveCount(2);
    await page.getByLabel('Química').check({ force: true });
    await expect(shown).toHaveCount(0);
    await expect(page.locator('[data-empty]')).toBeVisible();
    await page.getByLabel('Preparatoria', { exact: false }).first().check({ force: true });
    await expect(shown).toHaveCount(1);
    await expect(shown.first()).toContainText('química');
    await page.getByLabel('Todos').check({ force: true });
    await page.getByLabel('Todas').check({ force: true });
    await expect(shown).toHaveCount(12);
    await page.goto(`${AP}/cursos?nivel=secundaria`);
    await expect(shown).toHaveCount(5);
  });

  test('inscripcion simulada: validacion, flujo, aviso de demo y sin peticiones no-GET', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${AP}/inscripcion`);
    await expect(page.getByLabel(/Curso/)).toBeDisabled();
    await page.getByRole('button', { name: 'Simular inscripción' }).click();
    await expect(page.locator('#en-alumno-e')).toContainText('Escribe un nombre');
    await expect(page.getByLabel(/Nombre del alumno/)).toBeFocused();
    await page.getByLabel(/Nombre del alumno/).fill('Alumno Ejemplo');
    await page.getByLabel('Nivel').selectOption('preparatoria');
    await expect(page.getByLabel(/Curso/)).toBeEnabled();
    expect(await page.getByLabel(/Curso/).locator('option').count()).toBe(1 + 5);
    await page.getByLabel(/Curso/).selectOption('ingreso-universidad');
    expect(await page.getByLabel('Horario', { exact: false }).locator('option').count()).toBe(1 + 2);
    await page.getByLabel('Horario', { exact: false }).selectOption({ index: 1 });
    await expect(page.locator('[data-summary]')).toContainText('Alumno Ejemplo');
    await page.getByRole('button', { name: 'Simular inscripción' }).click();
    const done = page.locator('[data-done]');
    await expect(done).toBeVisible();
    await expect(done).toContainText('No se inscribió a nadie');
    await expect(done).toContainText('no se envió ni se guardó ningún dato');
    await expect(page.locator('#en-done')).toBeFocused();
    await page.getByRole('button', { name: 'Probar otra inscripción' }).click();
    await expect(page.locator('[data-enroll]')).toBeVisible();
    await page.goto(`${AP}/inscripcion?curso=fisica-preparatoria`);
    await expect(page.getByLabel('Nivel')).toHaveValue('preparatoria');
    await expect(page.getByLabel(/Curso/)).toHaveValue('fisica-preparatoria');
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('JSON-LD parseable: EducationalOrganization, FAQPage y Course por curso', async ({ page }) => {
    await page.goto(AP);
    const home = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(home.map((o) => o['@type'])).toEqual(['EducationalOrganization', 'FAQPage']);
    await page.goto(`${AP}/cursos`);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    const cs = ld['@graph'].filter((x: { '@type': string }) => x['@type'] === 'Course');
    expect(cs).toHaveLength(12);
    expect(cs[0].hasCourseInstance[0].startDate).toMatch(/^2027-/);
    const llms = await page.request.get(`${AP}/llms.txt`);
    expect(await llms.text()).toContain('EJEMPLO');
  });

  test('reduced-motion: sin animaciones ni transiciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(AP);
    const names = await page.evaluate(() => ['.pl-float', '.pl-spin', '.pl-blink', '.hero__copy > p', '.btn', '.teacher__av'].map((s) => { const c = getComputedStyle(document.querySelector(s)!); return [c.animationName, c.transitionDuration]; }));
    for (const [a, t] of names) { expect(a).toBe('none'); expect(t).toBe('0s'); }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.pl-float')!).animationName)).toBe('pl-float');
  });

  for (const path of [AP, `${AP}/cursos`, `${AP}/inscripcion`]) {
    test(`axe: ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // axe no debe medir contraste a media animación de entrada
      await page.goto(path);
      let r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      if (path.endsWith('inscripcion')) {
        await page.getByRole('button', { name: 'Simular inscripción' }).click();
        r = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      }
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});

const CR = '/es/muestras/cafecito-riquito';
test.describe('Un cafecito riquito riquito', () => {
  test('indice: tarjeta con captura y enlace a la demo', async ({ page }) => {
    await page.goto('/es/muestras');
    const card = page.locator('article.card', { has: page.getByRole('heading', { name: 'Un cafecito riquito riquito' }) });
    await expect(card.locator('img')).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver demo/ })).toHaveAttribute('href', CR);
  });

  test('SampleBar, WhatsApp de ejemplo, recuadro y marcas de ejemplo', async ({ page }) => {
    await page.goto(CR);
    await expect(page.locator('.samplebar__text')).toHaveText(/Sitio de muestra de J\. Muñoz Robles\s*·\s*Volver/);
    await expect(page.locator('.samplebar').getByRole('link', { name: 'Volver' })).toHaveAttribute('href', '/es/muestras');
    await expect(page.locator('a.wa')).toHaveAttribute('href', /^https:\/\/wa\.me\/5210000000000/);
    await expect(page.locator('a.wa')).toContainText('Ejemplo');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Un cafecito riquito riquito.');
    await expect(page.getByRole('complementary', { name: 'Qué incluye este sitio' })).toContainText('CafeOrCoffeeShop');
    await expect(page.locator('.quotes .ejemplo')).toHaveCount(3);
    await expect(page.locator('#visita .ejemplo')).toHaveCount(1);
    await expect(page.locator('.cr-foot')).toContainText('00 0000 0000');
    await expect(page.locator('.cr-foot')).toContainText('Calle Ejemplo 123');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('menu: filtro por categoria, precios con MXN y enlace al pedido', async ({ page }) => {
    await page.goto(`${CR}/menu`);
    const shown = page.locator('[data-items] > .item:not([hidden])');
    await expect(shown).toHaveCount(23);
    await expect(page.locator('[data-count]')).toHaveText('Mostrando 23 productos.');
    await page.getByLabel('Sin café').check({ force: true });
    await expect(shown).toHaveCount(5);
    await expect(page.locator('[data-count]')).toHaveText('Mostrando 5 productos.');
    await page.getByLabel('Panadería y postres').check({ force: true });
    await expect(shown).toHaveCount(6);
    await expect(shown.first()).toContainText('Concha de vainilla');
    await expect(shown.first()).toContainText('$30 MXN');
    await shown.first().getByRole('link', { name: /Pedir/ }).click();
    await expect(page).toHaveURL(/\/pedido\?add=concha$/);
    await expect(page.locator('#q-concha')).toHaveValue('1');
    await expect(page.locator('[data-total]')).toHaveText('$30 MXN');
  });

  test('pedido simulado: validacion, total, aviso de demo y sin peticiones no-GET', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(`${CR}/pedido`);
    await expect(page.locator('[data-total]')).toHaveText('$0 MXN');
    await page.getByRole('button', { name: 'Simular pedido' }).click();
    await expect(page.locator('#od-items-e')).toContainText('Agrega al menos un producto');
    await expect(page.locator('#q-espresso')).toBeFocused();
    await page.getByRole('button', { name: 'Agregar uno: Espresso' }).click();
    await page.getByRole('button', { name: 'Agregar uno: Espresso' }).click();
    await page.getByRole('button', { name: 'Agregar uno: Concha de vainilla' }).click();
    await page.getByRole('button', { name: 'Quitar uno: Concha de vainilla' }).click();
    await page.getByRole('button', { name: 'Agregar uno: Brownie de cacao' }).click();
    await expect(page.locator('[data-total]')).toHaveText('$131 MXN');
    await expect(page.locator('[data-summary-text]')).toContainText('2 × Espresso, 1 × Brownie de cacao');
    await page.getByRole('button', { name: 'Simular pedido' }).click();
    await expect(page.locator('#od-name-e')).toContainText('Escribe un nombre');
    await expect(page.getByLabel(/Nombre para el pedido/)).toBeFocused();
    await page.getByLabel(/Nombre para el pedido/).fill('Cliente Ejemplo');
    await page.getByRole('button', { name: 'Simular pedido' }).click();
    await expect(page.locator('#od-time-e')).toContainText('Elige una hora');
    await page.getByLabel(/Hora de recogida/).selectOption('10:30');
    await page.getByRole('button', { name: 'Simular pedido' }).click();
    const done = page.locator('[data-done]');
    await expect(done).toBeVisible();
    await expect(done).toContainText('No se pidió nada');
    await expect(done).toContainText('no se envió ni se guardó ningún dato');
    await expect(done).toContainText('Cliente Ejemplo');
    await expect(done).toContainText('10:30 h');
    await expect(done.locator('[data-result-total]')).toHaveText('$131 MXN');
    await expect(page.locator('#od-done')).toBeFocused();
    await page.getByRole('button', { name: 'Probar otro pedido' }).click();
    await expect(page.locator('[data-order]')).toBeVisible();
    await expect(page.locator('[data-total]')).toHaveText('$0 MXN');
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('JSON-LD parseable: CafeOrCoffeeShop con hasMenu, FAQPage y Menu', async ({ page }) => {
    await page.goto(CR);
    const home = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(home.map((o) => o['@type'])).toEqual(['CafeOrCoffeeShop', 'FAQPage']);
    expect(home[0].hasMenu['@id']).toContain('#menu');
    await page.goto(`${CR}/menu`);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    const menu = ld['@graph'].find((x: { '@type': string }) => x['@type'] === 'Menu');
    expect(menu.hasMenuSection).toHaveLength(4);
    expect(menu.hasMenuSection[0].hasMenuItem[0].offers.priceCurrency).toBe('MXN');
    const llms = await page.request.get(`${CR}/llms.txt`);
    expect(await llms.text()).toContain('EJEMPLO');
  });

  test('reduced-motion: sin animaciones ni transiciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(CR);
    const names = await page.evaluate(() => ['.cr-steam', '.cr-float', '.cr-blink', '.hero__copy > p', '.btn', '.item'].map((s) => { const c = getComputedStyle(document.querySelector(s)!); return [c.animationName, c.transitionDuration]; }));
    for (const [a, t] of names) { expect(a).toBe('none'); expect(t).toBe('0s'); }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.cr-steam')!).animationName)).toBe('cr-steam');
  });

  for (const w of [390, 320]) {
    test(`movil ${w} px: menu de cabecera en una sola linea y WhatsApp sin tapar texto`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 800 });
      for (const path of [CR, `${CR}/menu`, `${CR}/pedido`]) {
        await page.goto(path);
        const tops = await page.locator('.cr-nav li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
        expect(new Set(tops).size, `${path}: ${tops}`).toBe(1);
        expect(await noOverflow(page)).toBeLessThanOrEqual(0);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const gap = await page.evaluate(() => {
          const wa = document.querySelector('a.wa')!.getBoundingClientRect();
          const last = [...document.querySelectorAll('.cr-foot li, .cr-foot address span, .cr-foot p')].map((e) => e.getBoundingClientRect()).sort((a, b) => b.bottom - a.bottom)[0]!;
          return wa.top - last.bottom;
        });
        expect(gap, path).toBeGreaterThanOrEqual(0);
      }
    });
  }

  for (const path of [CR, `${CR}/menu`, `${CR}/pedido`]) {
    test(`axe: ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // axe no debe medir contraste a media animación de entrada
      await page.goto(path);
      let r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      if (path.endsWith('pedido')) {
        await page.getByRole('button', { name: 'Simular pedido' }).click();
        r = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
        await page.getByRole('button', { name: 'Agregar uno: Espresso' }).click();
        await page.getByLabel(/Nombre para el pedido/).fill('Cliente Ejemplo');
        await page.getByLabel(/Hora de recogida/).selectOption('10:30');
        await page.getByRole('button', { name: 'Simular pedido' }).click();
        r = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      }
      expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});
