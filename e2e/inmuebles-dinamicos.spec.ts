/**
 * Inmuebles dinámicos (ficha docs/features/2026-12-12-inmuebles-dinamicos.md):
 *   - ficha /services/inmuebles-dinamicos en los 5 idiomas: idioma, hreflang, Service en el JSON-LD, póster
 *     AVIF con tamaño explícito, atribución CC BY 4.0 / CC0, demo y CTA de contacto; axe AA;
 *   - tarjeta destacada en /services;
 *   - demo /demos/inmuebles-dinamicos: carga sus recursos de /inmuebles/v2/ sin pedir nada fuera del sitio,
 *     sin errores de consola, monta el canvas; estado de error si falta el modelo;
 *   - escritorio: W camina y Shift cambia la velocidad; táctil (proyecto mobile): joystick y arrastre a la vez
 *     con dos dedos (CDP Input.dispatchTouchEvent), botón de acción, velocidad y Día/Noche.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { htmlLang } from '../src/i18n/bundle';
import { LANGS, type Lang } from '../src/i18n/ui';
import { readFileSync } from 'node:fs';
import { inmuebles } from '../src/i18n/inmuebles';

const recorridoV2 = JSON.parse(readFileSync(new URL('../public/inmuebles/v2/recorrido.json', import.meta.url), 'utf8')) as {
  lightmaps: Record<string, string>;
  exterior: { inicio: { posicion: [number, number, number] } };
};

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

for (const lang of LANGS) {
  const T = inmuebles[lang];
  const path = `${pre(lang)}/services/inmuebles-dinamicos`;

  test.describe(path, () => {
    test('ficha: idioma, hreflang, Service JSON-LD, póster, atribución, demo y CTA', async ({ page, request }) => {
      await page.goto(`${path}?still=1`);
      await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[lang]);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(T.page.title);
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(LANGS.length + 1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://mrjalil.com${path}/`);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', 'https://mrjalil.com/services/inmuebles-dinamicos/');

      // Un solo grafo: Person, WebSite, WebPage y el Service (sin precios).
      const scripts = page.locator('script[type="application/ld+json"]');
      await expect(scripts).toHaveCount(1);
      const graph = JSON.parse((await scripts.textContent())!)['@graph'] as Record<string, unknown>[];
      expect(graph.map((n) => n['@type'])).toEqual(['Person', 'WebSite', 'WebPage', 'Service']);
      const svc = graph[3]!;
      expect(svc.provider).toEqual({ '@id': 'https://mrjalil.com/#person' });
      expect(svc.inLanguage).toBe(htmlLang[lang]);
      expect(svc).not.toHaveProperty('offers');

      // Tarjeta para redes propia.
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(og).toBe('https://mrjalil.com/og/inmuebles-dinamicos.png');
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', T.meta.ogAlt);
      const png = await (await request.get('/og/inmuebles-dinamicos.png')).body();
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

      // Póster: AVIF con respaldo WebP y tamaño explícito (sin CLS).
      const img = page.locator('main picture img');
      await expect(img).toHaveAttribute('width', '1280');
      await expect(img).toHaveAttribute('height', '720');
      await expect(img).toHaveAttribute('alt', T.page.posterAlt);
      await expect(page.locator('main picture source[type="image/avif"]')).toHaveCount(1);

      // Límites honestos de la versión 1 y atribución.
      await expect(page.locator('#s-limits')).toHaveText(T.limits.title);
      await expect(page.locator('main a[href="https://doi.org/10.5281/zenodo.7070952"]')).toHaveCount(1);
      await expect(page.locator('main a[href="https://creativecommons.org/licenses/by/4.0/"]')).toHaveCount(1);
      await expect(page.locator('main a[href="https://creativecommons.org/publicdomain/zero/1.0/"]')).toHaveCount(1);
      await expect(page.locator('main')).not.toContainText(/\$|MXN|USD/);

      // Demo y contacto.
      const demo = page.getByRole('link', { name: T.page.openDemo }).first();
      await expect(demo).toHaveAttribute('href', `${pre(lang)}/demos/inmuebles-dinamicos`);
      await expect(page.locator('section.cta').getByRole('link')).toHaveAttribute('href', `${pre(lang)}/contact?service=inmuebles-dinamicos`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });

    test('axe sin violaciones AA', async ({ page }) => {
      await page.goto(`${path}?still=1`);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  });
}

test('el CTA lleva al formulario de contacto con el servicio precargado', async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  await page.goto('/es/services/inmuebles-dinamicos?still=1');
  await page.locator('section.cta').getByRole('link', { name: inmuebles.es.cta.button }).click();
  await expect(page).toHaveURL(/\/es\/contact\?service=inmuebles-dinamicos$/);
  await expect(page.locator('textarea[name="message"]')).toHaveValue(/inmuebles-dinamicos/);
});

test('/services y /es/services enlazan la ficha desde la tarjeta destacada', async ({ page }) => {
  for (const [base, lang] of [['/services', 'en'], ['/es/services', 'es']] as const) {
    await page.goto(`${base}?still=1`);
    const card = page.locator('[data-feature="inmuebles-dinamicos"]');
    await expect(card).toContainText(inmuebles[lang].card.body);
    await expect(card.getByRole('link', { name: 'Inmuebles dinámicos' })).toHaveAttribute('href', `${lang === 'en' ? '' : '/es'}/services/inmuebles-dinamicos`);
  }
});

// La tarjeta con render y botones a la demo y al servicio: inicio, /services y muestras, en los 5 idiomas.
const samplesUrl = (l: Lang) => (l === 'es' ? '/es/muestras' : l === 'en' ? '/samples' : `/${l}/samples`);
for (const lang of LANGS) {
  const pre = lang === 'en' ? '' : `/${lang}`;
  for (const url of [`${pre}/?still=1`, `${pre}/services?still=1`, samplesUrl(lang)]) {
    test(`tarjeta destacada en ${url}`, async ({ page }) => {
      await page.goto(url);
      const card = page.locator('[data-feature="inmuebles-dinamicos"]');
      await expect(card).toHaveCount(1);
      await card.scrollIntoViewIfNeeded();
      await expect(card.locator('img')).toBeVisible();
      await expect(card.getByRole('link', { name: inmuebles[lang].card.try })).toHaveAttribute('href', `${pre}/demos/inmuebles-dinamicos`);
      await expect(card.getByRole('link', { name: inmuebles[lang].card.more })).toHaveAttribute('href', `${pre}/services/inmuebles-dinamicos`);
    });
  }
}

// Las pruebas de gestos (W, dos dedos, botón de acción, exterior) esperan muchos cuadros del visor. En el runner de CI
// (4 núcleos, WebGL por software) cada cuadro tarda segundos y rozan el límite; se corren antes de cada
// publicación en la máquina local (suite completa) y en CI se omiten. La carga de la demo sí corre en CI.
const gestos = () => test.skip(!!process.env.CI, 'gestos del visor: solo en la suite local (WebGL por software en CI es demasiado lento)');

// ---------- demo ----------

/** Abre la demo y junta errores de consola y peticiones fuera del sitio. */
async function openDemo(page: Page, url: string) {
  const errors: string[] = [];
  const external: string[] = [];
  const assets: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    if (!['localhost', '127.0.0.1'].includes(u.hostname)) external.push(r.url());
    if (u.pathname.startsWith('/inmuebles/v2/')) assets.push(u.pathname);
  });
  // el visor carga 3 MB y compila con WebGL por software en CI: mucho más que los 30 s por defecto.
  // Según el runner tarda de 1.0 a 2.5 min (2026-12-27), así que 150 s se quedaban cortos.
  test.setTimeout(240_000);
  await page.goto(url);
  const root = page.locator('[data-visor]');
  await expect(root).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  return { root, errors, external, assets };
}
const cam = (root: ReturnType<Page['locator']>) =>
  root.evaluate((e: HTMLElement) => ({ x: Number(e.dataset.camX), z: Number(e.dataset.camZ), yaw: Number(e.dataset.yaw) }));

for (const lang of ['en', 'es'] as const) {
  test(`demo ${pre(lang)}/demos/inmuebles-dinamicos: recursos propios, canvas, sin errores ni terceros`, async ({ page }) => {
    const { root, errors, external, assets } = await openDemo(page, `${pre(lang)}/demos/inmuebles-dinamicos`);
    await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[lang]);
    await expect(root.locator('canvas')).toHaveCount(1);
    expect(await root.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width > 0 && c.height > 0)).toBe(true);
    await expect(page.locator('[data-v="loading"]')).toBeHidden();
    expect(new Set(assets)).toEqual(new Set([
      '/inmuebles/v2/recorrido.json', '/inmuebles/v2/modelo.glb', '/inmuebles/v2/cielo.jpg',
      ...Object.values(recorridoV2.lightmaps).map((f) => `/inmuebles/v2/${f}`),
    ]));
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
    // Menú con una entrada por habitación, en el idioma de la página, y atribución.
    await expect(root.locator('.vz-room summary')).toHaveCount(5);
    await expect(root.locator('.vz-room summary').nth(1)).toHaveText(new RegExp(`^${esc(inmuebles[lang].viewer.rooms_['Recámara']!)} 1`));
    await expect(root.locator('a[href="https://doi.org/10.5281/zenodo.7070952"]')).toHaveCount(1);
    await expect(page.locator('a.vz-back')).toHaveAttribute('href', `${pre(lang)}/services/inmuebles-dinamicos`);
  });
}

test('demo: exterior (caminar desde la reja, girar alrededor y vistas Fachada y Vista aérea)', async ({ page }) => {
  gestos();
  const { root, errors } = await openDemo(page, '/es/demos/inmuebles-dinamicos');
  const V = inmuebles.es.viewer;
  // En táctil el menú se pliega al elegir una vista: se vuelve a abrir antes de cada botón.
  const menu = async () => { if (await root.locator('[data-v="panel"]').getAttribute('data-open') !== '1') await root.locator('[data-v="menu"]').click(); };
  await menu();
  await expect(root.locator('[data-v="exterior"]')).toBeVisible();
  await expect(root.locator('[data-v="views"] button')).toHaveText([V.views_['Fachada']!, V.views_['Vista aérea']!]);
  // Caminar afuera: a pie, en la reja (fuera del departamento).
  await root.locator('[data-v="outside"]').click();
  await expect(root).toHaveAttribute('data-mode', 'caminar');
  const [ix, iy] = recorridoV2.exterior.inicio.posicion;
  await expect.poll(async () => { const c = await cam(root); return Math.hypot(c.x - ix, -c.z - iy); }, { timeout: 15_000 }).toBeLessThan(0.3);
  // Vista aérea: modo de giro alrededor de la casa.
  await menu();
  await root.locator('[data-v="views"] button').nth(1).click();
  await expect(root).toHaveAttribute('data-mode', 'exterior');
  await expect(root.locator('[data-v="orbit"]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('demo: si el modelo no llega, estado de error con Reintentar', async ({ page }) => {
  await page.route('**/inmuebles/v2/modelo.glb', (r) => r.fulfill({ status: 404, body: 'no' }));
  await page.goto('/es/demos/inmuebles-dinamicos');
  const root = page.locator('[data-visor]');
  await expect(root).toHaveAttribute('data-state', 'error', { timeout: 30_000 });
  await expect(page.getByRole('alert')).toContainText(inmuebles.es.viewer.errorNet);
  await expect(page.getByRole('button', { name: inmuebles.es.viewer.retry })).toBeVisible();
});


test.describe('demo en escritorio', () => {
  test.skip(({ isMobile }) => isMobile, 'solo escritorio');
  test('teclado: W camina, Shift cambia la velocidad x1 → x2 → x4 → x1; sin controles táctiles', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos');
    await expect(root).toHaveAttribute('data-touch', '0');
    await expect(page.locator('[data-v="stick"]')).toBeHidden();
    await expect(page.locator('[data-v="tspeed"]')).toBeHidden();
    const a = await cam(root);
    // con WebGL por software bajo carga hay pocos cuadros por segundo: se mantiene W hasta que avance
    await page.keyboard.down('KeyW');
    await expect.poll(async () => { const b = await cam(root); return Math.hypot(b.x - a.x, b.z - a.z); }, { timeout: 30_000 }).toBeGreaterThan(0.2);
    await page.keyboard.up('KeyW');
    for (const v of ['2', '4', '1']) {
      await page.keyboard.press('Shift');
      await expect(root).toHaveAttribute('data-speed', v);
    }
    await page.getByRole('button', { name: inmuebles.es.viewer.night }).click();
    await expect(root).toHaveAttribute('data-day', '0');
  });

  test('ratón: el cursor sobre la pantalla la resalta y el doble clic la enciende', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?vista=8.222,5.334,1.5708');
    const vp = page.viewportSize()!;
    await page.mouse.move(vp.width / 2 - 10, vp.height / 2);
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await expect(root).toHaveAttribute('data-highlight', inmuebles.es.viewer.act.tvOn, { timeout: 30_000 });
    expect(await page.locator('canvas').evaluate((c) => (c as HTMLElement).style.cursor)).toBe('pointer');
    await page.mouse.dblclick(vp.width / 2, vp.height / 2);
    await expect(root).toHaveAttribute('data-last-action', inmuebles.es.viewer.act.tvOn, { timeout: 30_000 });
  });

  test('ratón: doble clic en el piso camina hasta ahí', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos');
    const a = await cam(root);
    const vp = page.viewportSize()!;
    await page.mouse.dblclick(vp.width / 2, vp.height * 0.8);
    await expect.poll(async () => { const b = await cam(root); return Math.hypot(b.x - a.x, b.z - a.z); }, { timeout: 30_000 }).toBeGreaterThan(0.4);
  });
});

test.describe('demo táctil', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo con pantalla táctil emulada');

  test('doble toque por defecto: sin joystick, con indicación; el botón cambia a joystick y se recuerda', async ({ page }) => {
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos');
    await expect(root).toHaveAttribute('data-touch', '1');
    await expect(root).toHaveAttribute('data-control', 'toque');
    await expect(page.locator('[data-v="stick"]')).toBeHidden();
    await expect(page.locator('[data-v="tip"]')).toContainText(inmuebles.es.viewer.tapIntro);
    const boton = page.locator('[data-v="tcontrol"]');
    await expect(boton).toHaveText(inmuebles.es.viewer.controlTap);
    await boton.tap();
    await expect(root).toHaveAttribute('data-control', 'joystick');
    await expect(page.locator('[data-v="stick"]')).toBeVisible();
    // Dos cargas del modelo (6.7 MB) con WebGL por software en CI: más tiempo que el de openDemo.
    test.setTimeout(300_000);
    await page.reload();
    await expect(page.locator('[data-visor]')).toHaveAttribute('data-state', 'ready', { timeout: 120_000 });
    await expect(page.locator('[data-visor]')).toHaveAttribute('data-control', 'joystick');
  });

  test('controles táctiles visibles, menú plegado, caminando desde el inicio', async ({ page }) => {
    // Con el modelo v2 (exterior), en CI cada cuadro con WebGL por software tarda tanto que el hilo principal no
    // alcanza a responder un evaluate en 150 s. La carga en móvil ya la cubre la prueba de recursos de arriba.
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?control=joystick');
    await expect(root).toHaveAttribute('data-touch', '1');
    await expect(root).toHaveAttribute('data-mode', 'caminar');
    await expect(page.locator('[data-v="stick"]')).toBeVisible();
    await expect(page.locator('[data-v="tspeed"]')).toBeVisible();
    await expect(page.locator('[data-v="tday"]')).toBeVisible();
    await expect(page.locator('#vz-panel')).toBeHidden();
    await page.getByRole('button', { name: inmuebles.es.viewer.menu }).click();
    await expect(page.locator('#vz-panel')).toBeVisible();
    expect(await page.locator('.vz-touch').evaluate((e) => getComputedStyle(e).touchAction)).toBe('none');
  });

  test('dos dedos a la vez: joystick camina y el otro dedo gira la vista; velocidad y Día/Noche no cortan el gesto', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?control=joystick');
    const before = await cam(root);
    const stick = (await page.locator('[data-v="stick"]').boundingBox())!;
    const sx = stick.x + stick.width / 2;
    const sy = stick.y + stick.height / 2;
    const vp = page.viewportSize()!;
    const lx = vp.width * 0.55;
    const ly = vp.height * 0.5;
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });

    await touch('touchStart', [{ x: sx, y: sy, id: 1 }, { x: lx, y: ly, id: 2 }]);
    for (let i = 1; i <= 15; i++) {
      await touch('touchMove', [{ x: sx, y: sy - 60, id: 1 }, { x: lx + i * 5, y: ly, id: 2 }]);
      await page.waitForTimeout(40);
    }
    // Con los dos dedos abajo, un tercer dedo toca «x1»: cambia la velocidad y los otros dos siguen.
    // (touchEnd con un solo punto suelta solo ese dedo.)
    const sp = (await page.locator('[data-v="tspeed"]').boundingBox())!;
    const third = { x: sp.x + sp.width / 2, y: sp.y + sp.height / 2, id: 3 };
    await touch('touchStart', [{ x: sx, y: sy - 60, id: 1 }, { x: lx + 75, y: ly, id: 2 }, third]);
    await touch('touchEnd', [third]);
    await expect(root).toHaveAttribute('data-speed', '2');
    for (let i = 16; i <= 25; i++) {
      await touch('touchMove', [{ x: sx, y: sy - 60, id: 1 }, { x: lx + i * 5, y: ly, id: 2 }]);
      await page.waitForTimeout(40);
    }
    const during = await cam(root);
    await touch('touchEnd', []);

    expect(Math.hypot(during.x - before.x, during.z - before.z), 'el joystick movió la cámara').toBeGreaterThan(0.3);
    expect(Math.abs(during.yaw - before.yaw), 'el arrastre giró la vista').toBeGreaterThan(0.2);

    await page.locator('[data-v="tday"]').tap();
    await expect(root).toHaveAttribute('data-day', '0');
  });

  test('botón de acción: aparece frente a la pantalla y la enciende (equivale a E)', async ({ page }) => {
    gestos();
    // Frente a la TV de la sala (recorrido.json → pantallas[0].pos = 7.222, 5.334), a 1 m del lado de la sala,
    // mirando hacia −X de Blender (giro π/2).
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?vista=8.222,5.334,1.5708&control=joystick');
    const act = page.locator('[data-v="act"]');
    await expect(act).toBeVisible();
    await expect(root).toHaveAttribute('data-target', '1');
    await expect(act).toContainText(inmuebles.es.viewer.act.tvOn);
    await act.tap();
    // la etiqueta se actualiza en el siguiente cuadro, que bajo carga puede tardar
    await expect(act).toContainText(inmuebles.es.viewer.act.tvOff, { timeout: 30_000 });
  });

  /** Dos toques rápidos con el dedo en (x, y), como en un teléfono. */
  async function dobleToque(page: Page, x: number, y: number) {
    // Con marca de tiempo propia (s): el visor mide el toque con event.timeStamp, como en un teléfono real,
    // aunque el WebGL por software de la prueba atienda los eventos con segundos de retraso.
    const cdp = await page.context().newCDPSession(page);
    const t0 = Date.now() / 1000;
    for (const [i, dt] of [[0, 0], [1, 0.08], [2, 0.2], [3, 0.28]] as const) {
      await cdp.send('Input.dispatchTouchEvent', { type: i % 2 ? 'touchEnd' : 'touchStart', touchPoints: i % 2 ? [] : [{ x, y, id: 1 }], timestamp: t0 + dt });
    }
  }

  test('doble toque en el piso: la cámara camina hasta ahí', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos');
    const a = await cam(root);
    const vp = page.viewportSize()!;
    // Abajo al centro de la pantalla cae el piso, un par de metros adelante.
    await dobleToque(page, vp.width / 2, vp.height * 0.8);
    await expect.poll(async () => { const b = await cam(root); return Math.hypot(b.x - a.x, b.z - a.z); }, { timeout: 30_000 }).toBeGreaterThan(0.4);
  });

  test('un toque sobre la pantalla la resalta (sin accionarla)', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?vista=8.222,5.334,1.5708');
    const vp = page.viewportSize()!;
    const cdp = await page.context().newCDPSession(page);
    const t0 = Date.now() / 1000;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: vp.width / 2, y: vp.height / 2, id: 1 }], timestamp: t0 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.08 });
    await expect(root).toHaveAttribute('data-highlight', inmuebles.es.viewer.act.tvOn, { timeout: 30_000 });
    expect(await root.getAttribute('data-last-action')).toBeNull();
  });

  test('doble toque sobre la pantalla: la enciende', async ({ page }) => {
    gestos();
    const { root } = await openDemo(page, '/es/demos/inmuebles-dinamicos?vista=8.222,5.334,1.5708');
    const vp = page.viewportSize()!;
    await dobleToque(page, vp.width / 2, vp.height / 2);
    await expect(root).toHaveAttribute('data-last-action', inmuebles.es.viewer.act.tvOn, { timeout: 30_000 });
    await expect(page.locator('[data-v="tip"]')).toContainText(inmuebles.es.viewer.act.tvOn);
  });
});
