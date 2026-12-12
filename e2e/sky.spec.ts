/**
 * Cielo real del hero (plan docs/plans/2026-12-10-cielo-real.md): carga perezosa,
 * presupuesto de texturas, vista fija sin KTX2, póster sin WebGL, contraste AA del
 * texto encima del cielo y página de créditos.
 *
 * 2026-12-12 (póster calculado, docs/features/2026-12-12-hero-poster-calculado.md): el póster ya no usa
 * poster-1920.webp; dibuja el cielo con el mismo equirectangular de la vista fija (still-eq-2048 en
 * pantallas < 640 px, still-eq-4096 en las demás), pedido al arrancar.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const MB = 1024 * 1024;

/**
 * Póster calculado (2026-12-12): en móvil la escena espera al primer gesto (o ~4 s). Las pruebas que
 * necesitan la escena mandan un gesto que no mueve nada (una tecla) en vez de esperar.
 */
const wake = (page: Page) => page.keyboard.press('Shift');

/** Cielo del póster calculado (src/scripts/hero-poster.ts: posterSkyFile). */
const posterSky = (isMobile: boolean) => (isMobile ? '/sky/v1/still-eq-2048.webp' : '/sky/v1/still-eq-4096.webp');

/** Peticiones del cielo y del lector KTX2 (también las del worker), con su hora. El póster va aparte. */
const watchSky = (page: Page) => {
  const reqs: { path: string; t: number }[] = [];
  const sizes = new Map<string, number>();
  const ctx = page.context();
  ctx.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    // solo el cielo y el lector (las texturas de los planetas se prueban en planets.spec.ts)
    if (!path.startsWith('/planets/') && /^\/sky\/|^\/vendor\/basis|ktx2/.test(path)) reqs.push({ path, t: Date.now() });
  });
  ctx.on('response', async (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith('/sky/') && path.endsWith('.ktx2')) sizes.set(path, (await r.body().catch(() => Buffer.alloc(0))).length);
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

// Holgado: en CI la GPU es SwiftShader (por software) y corren varios navegadores a la vez.
const skyReady = (page: Page) => expect(page.locator('[data-hero-canvas][data-sky="ready"]')).toHaveCount(1, { timeout: 60_000 });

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
  test.describe.configure({ timeout: 90_000 });
  test('el cubemap KTX2 llega después del primer cuadro y del LCP; 1K en móvil (≤ 3 MB), 2K en escritorio', async ({ page, isMobile }) => {
    const sky = watchSky(page);
    await markLive(page);
    await page.goto('/?still=1');
    // el LCP se lee antes del gesto de wake(): una entrada de usuario corta su registro
    const lcp = await page.evaluate(() => new Promise<number>((done) => {
      new PerformanceObserver((l) => { const e = l.getEntries().at(-1); done(e ? performance.timeOrigin + e.startTime : 0); }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    await wake(page);
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await skyReady(page);
    const live = await page.evaluate(() => (window as unknown as { __live: number }).__live);
    const ktx = sky.reqs.filter((r) => r.path.endsWith('.ktx2'));
    // 2K: una cara por archivo (el encoder WASM no pasa de 12.6 Mpix por archivo)
    expect(ktx.map((r) => r.path).sort()).toEqual(isMobile ? ['/sky/v1/sky-1k.ktx2'] : [0, 1, 2, 3, 4, 5].map((i) => `/sky/v1/sky-2k-${i}.ktx2`));
    // lo de la escena (cubo y lector) llega después del primer cuadro; el cielo del póster, antes
    const scene = sky.reqs.filter((r) => !r.path.includes('still-eq'));
    for (const r of scene) expect(r.t, r.path).toBeGreaterThanOrEqual(live - 5);
    // el LCP ya pasó cuando se pide el lector
    for (const r of scene) expect(r.t, r.path).toBeGreaterThanOrEqual(lcp - 5);
    // del equirectangular solo baja el del póster (antes: ninguno; cambio del 2026-12-12)
    expect([...new Set(sky.paths().filter((p) => p.includes('still-eq')))]).toEqual([posterSky(isMobile)]);
    const total = [...sky.sizes.values()].reduce((a, b) => a + b, 0);
    if (isMobile) expect(total).toBeLessThanOrEqual(3 * MB);
  });

  for (const c of [
    { name: 'pantalla de 1024 px con DPR 1', viewport: { width: 1024, height: 768 }, saveData: false },
    { name: 'Save-Data en pantalla grande', viewport: { width: 1440, height: 900 }, saveData: true },
  ]) {
    test(`escritorio con ${c.name}: cubo de 1K, no las caras de 2K`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'regla de escritorio');
      await page.setViewportSize(c.viewport);
      if (c.saveData) await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }));
      const sky = watchSky(page);
      await page.goto('/?still=1');
      await skyReady(page);
      expect(sky.reqs.filter((r) => r.path.endsWith('.ktx2')).map((r) => r.path)).toEqual(['/sky/v1/sky-1k.ktx2']);
    });
  }

  test('el texto del hero cumple AA sobre el cielo real', async ({ page }) => {
    await page.goto('/?still=1');
    await wake(page);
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
    // un solo pedido: el póster y la vista fija comparten el bitmap decodificado (src/lib/still-sky.ts)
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

test('sin WebGL: el póster trae el cielo real y no se baja nada de la escena', async ({ page, isMobile }) => {
  const sky = watchSky(page);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, ...a: unknown[]) {
      return id.startsWith('webgl') ? null : (get as (...x: unknown[]) => RenderingContext | null).call(this, id, ...a);
    } as typeof get;
  });
  await page.goto('/');
  // póster calculado (2026-12-12): canvas 2D con el cielo del equirectangular, sin la imagen del SVG
  await expect(page.locator('[data-poster][data-sky="ready"]')).toHaveCount(1, { timeout: 15_000 });
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-hero]')).not.toHaveClass(/is-live/);
  expect(sky.paths()).toEqual([posterSky(isMobile)]);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.endsWith('/sky/v1/poster-1920.webp')))).toBe(false);
});

test('CSP: solo se abre WebAssembly (wasm-unsafe-eval), nunca unsafe-eval', async ({ page }) => {
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
  const script = csp!.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src'))!;
  expect(script.split(/\s+/)).toContain("'wasm-unsafe-eval'");
  expect(script.split(/\s+/)).not.toContain("'unsafe-eval'");
  expect(script.split(/\s+/)).not.toContain("'unsafe-inline'");
  // el único origen externo permitido es el beacon de Cloudflare Web Analytics
  const hosts = script.split(/\s+/).filter((t) => t.startsWith('http'));
  expect(hosts).toEqual(['https://static.cloudflareinsights.com']);
});

test('el encoder de KTX2 (ktx2-encoder, solo del bake) no entra al sitio publicado', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const hits = walk('dist').filter((f) => /\.(js|mjs|wasm|html)$/.test(f) && /BasisEncoder|basis_encoder|ktx2-encoder/.test(readFileSync(f, 'latin1')));
  expect(hits).toEqual([]);
});

test('lector KTX2 propio: transcodifica la textura de referencia con las caras en orden y la fila 0 arriba', async ({ page }) => {
  // e2e/fixtures/ktx2-ref-cube.ktx2: cubo ETC1S de 64 px hecho con scripts/sky/encode.mjs. Cada cara
  // tiene su color (+X rojo, −X verde, +Y azul, −Y amarillo, +Z magenta, −Z cian) y un cuadro
  // blanco de 16 px arriba a la izquierda. Se pide RGBA sin comprimir para leer los píxeles.
  const worker = readdirSync('dist/_astro').find((f) => /^ktx2\.worker-.*\.js$/.test(f));
  expect(worker, 'falta el worker en dist/_astro (corre npm run build)').toBeTruthy();
  const ref = `data:application/octet-stream;base64,${readFileSync('e2e/fixtures/ktx2-ref-cube.ktx2').toString('base64')}`;
  await page.goto('/credits');
  const out = await page.evaluate(
    ({ worker, ref }) =>
      new Promise<{ ok: boolean; error?: string; width?: number; engine?: number; faces?: { mips: number; c: number[]; tl: number[] }[] }>((done) => {
        const w = new Worker(`/_astro/${worker}`);
        w.onmessage = (e) => {
          const r = e.data;
          if (!r.ok) return done({ ok: false, error: r.error });
          const px = (d: Uint8Array, x: number, y: number) => [d[(y * 64 + x) * 4]!, d[(y * 64 + x) * 4 + 1]!, d[(y * 64 + x) * 4 + 2]!];
          done({ ok: true, width: r.width, engine: r.engine, faces: r.faces.map((m: { data: Uint8Array }[]) => ({ mips: m.length, c: px(m[0]!.data, 48, 48), tl: px(m[0]!.data, 4, 4) })) });
          w.terminate();
        };
        w.postMessage({ id: 1, url: ref, base: new URL('/vendor/basis-r187/', location.href).href, caps: { astc: false, bptc: false, dxt: false, etc2: false, etc1: false } });
      }),
    { worker: worker!, ref },
  );
  expect(out.error).toBeUndefined();
  expect(out.width).toBe(64);
  expect(out.engine).toBe(1023); // RGBAFormat
  const want = [[220, 40, 40], [40, 200, 60], [40, 80, 220], [220, 200, 40], [200, 40, 200], [40, 200, 200]];
  expect(out.faces).toHaveLength(6);
  out.faces!.forEach((f, i) => {
    expect(f.mips, `cara ${i}: mipmaps`).toBe(7); // 64 → 1
    f.c.forEach((v, k) => expect(Math.abs(v - want[i]![k]!), `cara ${i} canal ${k}: ${f.c}`).toBeLessThanOrEqual(24));
    f.tl.forEach((v) => expect(v, `cara ${i}: marcador arriba a la izquierda`).toBeGreaterThan(225));
  });
});

for (const path of ['/credits', '/es/credits', '/pt/credits', '/fr/credits', '/de/credits']) {
  test(`créditos en ${path}: NASA SVS literal, ESA/Gaia/DPAC, sin logo ni respaldo, enlazados desde el pie`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('blockquote[lang="en"]').first()).toContainText('NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC.');
    await expect(page.locator('a[href="https://svs.gsfc.nasa.gov/4851"]')).toHaveCount(1);
    await expect(page.locator('img')).toHaveCount(0); // ningún logo
    await expect(page.locator('[data-sun-note]')).toHaveCount(1); // color del Sol: licencia artística
    await expect(page.locator(`footer a[href="${path}"]`)).toHaveCount(1);
  });
}
