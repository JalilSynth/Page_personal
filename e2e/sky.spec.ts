/**
 * Cielo real del hero (plan docs/plans/2026-12-10-cielo-real.md): carga perezosa,
 * presupuesto de texturas, vista fija sin KTX2, póster sin WebGL, contraste AA del
 * texto encima del cielo y página de créditos.
 */
import { expect, test, type Page } from '@playwright/test';

const MB = 1024 * 1024;

const POSTER = '/sky/v1/poster-1920.webp';

/** Peticiones del cielo y del lector KTX2 (también las del worker), con su hora. El póster va aparte. */
const watchSky = (page: Page) => {
  const reqs: { path: string; t: number }[] = [];
  const sizes = new Map<string, number>();
  const ctx = page.context();
  ctx.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path !== POSTER && /^\/sky\/|^\/vendor\/basis|ktx2/.test(path)) reqs.push({ path, t: Date.now() });
  });
  ctx.on('response', async (r) => {
    const path = new URL(r.url()).pathname;
    if (path.endsWith('.ktx2')) sizes.set(path, (await r.body()).length);
  });
  return { reqs, sizes, paths: () => reqs.map((r) => r.path) };
};

/** Hora (epoch ms) en que el hero se vuelve visible (primer cuadro de la escena). */
const markLive = (page: Page) =>
  page.addInitScript(() => {
    new MutationObserver((_, mo) => {
      const h = document.querySelector('[data-hero]');
      if (h?.classList.contains('is-live')) {
        (window as unknown as { __live: number }).__live = performance.timeOrigin + performance.now();
        mo.disconnect();
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });

const skyReady = (page: Page) => expect(page.locator('[data-hero-canvas][data-sky="ready"]')).toHaveCount(1, { timeout: 20_000 });

/**
 * Contraste del texto del hero contra el fondo real que tiene detrás: se oculta el texto
 * (color transparente), se toma la captura y en cada caja se mide el percentil 0.5 y 99.5
 * de luminancia. Devuelve el peor caso, con su umbral (4.5:1, o 3:1 si el texto es grande).
 */
async function worstContrast(page: Page) {
  const boxes = await page.evaluate(() => {
    const out: { sel: string; x: number; y: number; w: number; h: number; color: string; large: boolean }[] = [];
    const scope = document.querySelectorAll<HTMLElement>('.hero__inner *');
    for (const el of scope) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      // Los botones 3D tienen cara opaca con borde del color del texto: los revisa axe, no esta medición.
      if (!own || el.closest('.b3d, button')) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || r.bottom < 0 || r.top > innerHeight) continue;
      const px = parseFloat(cs.fontSize);
      const bold = parseInt(cs.fontWeight, 10) >= 700;
      out.push({ sel: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`, x: r.x, y: r.y, w: r.width, h: r.height, color: cs.color, large: px >= 24 || (bold && px >= 18.66) });
    }
    return out;
  });
  expect(boxes.length).toBeGreaterThanOrEqual(2);
  // Por CSSOM: la CSP no deja inyectar <style> en línea.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>('.hero__inner, .hero__inner *')) {
      for (const p of ['color', '-webkit-text-fill-color']) el.style.setProperty(p, 'transparent', 'important');
      el.style.setProperty('text-shadow', 'none', 'important');
    }
  });
  await page.waitForTimeout(100);
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(
    async ({ shot, boxes }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${shot}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0);
      const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const lum = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
      const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      let worst = { sel: '', ratio: Infinity, need: 4.5 };
      for (const b of boxes) {
        const m = b.color.match(/[\d.]+/g)!.map(Number);
        const tl = lum(m[0]!, m[1]!, m[2]!);
        const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y));
        const w = Math.min(c.width - x, Math.ceil(b.w)), h = Math.min(c.height - y, Math.ceil(b.h));
        if (w < 1 || h < 1) continue;
        const d = g.getImageData(x, y, w, h).data;
        const ls: number[] = [];
        for (let i = 0; i < d.length; i += 4) ls.push(lum(d[i]!, d[i + 1]!, d[i + 2]!));
        ls.sort((p, q) => p - q);
        const lo = ls[Math.floor(ls.length * 0.005)]!, hi = ls[Math.min(ls.length - 1, Math.floor(ls.length * 0.995))]!;
        const r = Math.min(ratio(tl, lo), ratio(tl, hi));
        const need = b.large ? 3 : 4.5;
        if (r / need < worst.ratio / worst.need) worst = { sel: b.sel, ratio: r, need };
      }
      return worst;
    },
    { shot, boxes },
  );
}

test.describe('escena animada', () => {
  test('el cubemap KTX2 llega después del primer cuadro y del LCP; 1K en móvil (≤ 3 MB), 2K en escritorio', async ({ page, isMobile }) => {
    const sky = watchSky(page);
    await markLive(page);
    await page.goto('/?still=1');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await skyReady(page);
    const live = await page.evaluate(() => (window as unknown as { __live: number }).__live);
    const ktx = sky.reqs.filter((r) => r.path.endsWith('.ktx2'));
    expect(ktx.map((r) => r.path)).toEqual([isMobile ? '/sky/v1/sky-1k.ktx2' : '/sky/v1/sky-2k.ktx2']);
    for (const r of sky.reqs) expect(r.t, r.path).toBeGreaterThanOrEqual(live - 5);
    // el LCP ya pasó cuando se pide el lector
    const lcp = await page.evaluate(() => new Promise<number>((done) => {
      new PerformanceObserver((l) => { const e = l.getEntries().at(-1); done(e ? performance.timeOrigin + e.startTime : 0); }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    for (const r of sky.reqs) expect(r.t, r.path).toBeGreaterThanOrEqual(lcp - 5);
    // ni la vista fija ni el póster bajan aquí
    expect(sky.paths().some((p) => p.includes('still-eq'))).toBe(false);
    const total = [...sky.sizes.values()].reduce((a, b) => a + b, 0);
    if (isMobile) expect(total).toBeLessThanOrEqual(3 * MB);
  });

  test('el texto del hero cumple AA sobre el cielo real', async ({ page }) => {
    await page.goto('/?still=1');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await skyReady(page);
    await page.waitForTimeout(800); // fundido de 600 ms
    const w = await worstContrast(page);
    expect(w.ratio, `${w.sel}: ${w.ratio.toFixed(2)}:1 (mínimo ${w.need}:1)`).toBeGreaterThanOrEqual(w.need);
  });
});

test.describe('con prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('vista fija: el mismo cielo en WebP, sin lector KTX2 ni WASM', async ({ page, isMobile }) => {
    const sky = watchSky(page);
    await page.goto('/');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-frozen/, { timeout: 15_000 });
    await skyReady(page);
    expect(sky.paths()).toEqual([isMobile ? '/sky/v1/still-eq-2048.webp' : '/sky/v1/still-eq-4096.webp']);
  });

  test('el texto del hero cumple AA sobre el cielo fijo', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-frozen/, { timeout: 15_000 });
    await skyReady(page);
    const w = await worstContrast(page);
    expect(w.ratio, `${w.sel}: ${w.ratio.toFixed(2)}:1 (mínimo ${w.need}:1)`).toBeGreaterThanOrEqual(w.need);
  });
});

test('sin WebGL: el póster trae el cielo real y no se baja nada de la escena', async ({ page }) => {
  const sky = watchSky(page);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, ...a: unknown[]) {
      return id.startsWith('webgl') ? null : (get as (...x: unknown[]) => RenderingContext | null).call(this, id, ...a);
    } as typeof get;
  });
  await page.goto('/');
  await expect(page.locator('[data-poster] image')).toHaveAttribute('href', POSTER);
  await expect.poll(() => page.evaluate((u) => performance.getEntriesByType('resource').some((e) => e.name.endsWith(u)), POSTER)).toBe(true);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-hero]')).not.toHaveClass(/is-live/);
  expect(sky.paths()).toEqual([]);
});

for (const path of ['/credits', '/es/credits', '/pt/credits', '/fr/credits', '/de/credits']) {
  test(`créditos en ${path}: NASA SVS literal, ESA/Gaia/DPAC, sin logo ni respaldo, enlazados desde el pie`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('blockquote[lang="en"]').first()).toContainText('NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC.');
    await expect(page.locator('a[href="https://svs.gsfc.nasa.gov/4851"]')).toHaveCount(1);
    await expect(page.locator('img')).toHaveCount(0); // ningún logo
    await expect(page.locator(`footer a[href="${path}"]`)).toHaveCount(1);
  });
}
