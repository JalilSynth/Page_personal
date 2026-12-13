import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Academia Polar dinámica (2026-12-11): lugares libres del calendario y mini quiz. Iceberg 3D de la ruta del temario
   (2026-12-12): canvas sobre el póster, avance con el scroll y respaldo fijo. Osito 3D del hero (2026-12-12): saluda al
   arrancar el 3D (primer gesto o 4 s) y queda su póster de Cycles en los respaldos. */
const AP = '/es/muestras/academia-polar';
const CHUNK = /polar-(iceberg|oso)-scene\.[\w-]+\.js|\/models\/academia-polar\//;
const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
/** Va juntando las peticiones de los chunks 3D y del modelo del osito (debe quedar vacío en los respaldos fijos). */
const watchChunk = (page: Page) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (CHUNK.test(r.url())) asked.push(r.url()); });
  return asked;
};
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Primer grupo del calendario (g01): 3 lugares libres de 10, es decir scaleX(0.3).
const FINAL_G01 = 'matrix(0.3, 0, 0, 1, 0, 0)';

test.describe('Academia Polar: ruta, lugares libres y quiz', () => {
  test('osito 3D del hero: el póster se ve de inmediato, el canvas se funde encima con el primer gesto y saluda', async ({ page }) => {
    const asked = watchChunk(page);
    await page.goto(AP);
    const oso = page.locator('[data-oso]');
    const poster = oso.getByRole('img', { name: /Osito polar/ });
    await expect(poster).toBeVisible();
    await expect(poster).toHaveAttribute('width', '600');
    await expect(poster).toHaveAttribute('height', '720');
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    test.skip(!(await hasWebGL2(page)), 'Este navegador no tiene WebGL2: queda el póster (correcto).');
    // Nada 3D durante la carga: ni chunk ni modelo hasta el primer gesto (o 4 s).
    expect(asked).toEqual([]);
    await page.mouse.move(200, 200);
    await page.mouse.down();
    await page.mouse.up();
    await expect(oso.locator('canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(oso).toHaveClass(/is-3d/);
    await expect(oso.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
    // El hero está a la vista al arrancar: saluda una vez y termina.
    await expect(oso).toHaveAttribute('data-saludo', /saludando|hecho/);
    await expect(oso).toHaveAttribute('data-saludo', 'hecho', { timeout: 8_000 });
    expect(asked.some((u) => /polar-oso-scene/.test(u))).toBe(true);
    expect(asked.some((u) => /\/models\/academia-polar\//.test(u))).toBe(false); // el modelo se hace por código
  });

  test('osito 3D: sin gesto arranca solo a los ~4 s', async ({ page }) => {
    await page.goto(AP);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster.');
    await expect(page.locator('[data-oso] canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(page.locator('[data-oso]')).toHaveClass(/is-3d/);
  });

  test('ruta 3D: el canvas se funde sobre el póster y el avance cambia al bajar; las estrellas se encienden', async ({ page }) => {
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    const stage = page.locator('[data-ruta3d]');
    await expect(stage.getByRole('img', { name: /iceberg/ })).toBeVisible();
    test.skip(!(await hasWebGL2(page)), 'Este navegador no tiene WebGL2: queda el póster (correcto).');
    await expect(stage.locator('canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(stage).toHaveClass(/is-3d/);
    await expect(stage.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
    // La ruta empieza debajo del pliegue: avance 0, solo la primera estrella encendida y el trazo SVG retirado.
    await expect(stage).toHaveAttribute('data-progress', '0.000');
    await expect(page.locator('[data-estrella][data-lit="yes"]')).toHaveCount(1);
    await expect(page.locator('.ruta__svg')).toHaveCSS('opacity', '0');

    await page.locator('.ruta__parada').nth(1).scrollIntoViewIfNeeded();
    await expect(stage).not.toHaveAttribute('data-progress', '0.000');
    await expect.poll(() => page.locator('[data-estrella][data-lit="yes"]').count()).toBeGreaterThan(1);

    // Al pasar la última estrella: avance 1 y las cuatro encendidas.
    await page.evaluate(() => document.querySelector('#profesores')!.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(stage).toHaveAttribute('data-progress', '1.000');
    await expect(page.locator('[data-estrella][data-lit="yes"]')).toHaveCount(4);
  });

  test('ruta 3D: también monta con deviceMemory 4 y 4 núcleos (gama media)', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
    });
    const asked = watchChunk(page);
    await page.goto(AP);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster.');
    await expect(page.locator('[data-ruta3d] canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(page.locator('[data-ruta3d]')).toHaveClass(/is-3d/);
    expect(asked.length).toBeGreaterThan(0);
  });

  test('3D: con deviceMemory 2 quedan los pósters fijos (osito e iceberg) y no se pide ningún chunk', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); });
    const asked = watchChunk(page);
    await page.goto(AP, { waitUntil: 'load' });
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    await expect(page.locator('[data-ruta3d]')).toHaveAttribute('data-modo', 'fijo');
    await expect(page.locator('[data-oso]')).toHaveAttribute('data-modo', 'fijo');
    await page.mouse.click(200, 200); // aunque haya gesto, no arranca nada 3D
    await page.waitForTimeout(5_000);
    await expect(page.locator('[data-oso] canvas')).toHaveCount(0);
    await expect(page.locator('[data-oso]')).not.toHaveClass(/is-3d/);
    await expect(page.locator('[data-oso]').getByRole('img', { name: /Osito polar/ })).toBeVisible();
    await expect(page.locator('[data-ruta3d] canvas')).toHaveCount(0);
    await expect(page.locator('[data-ruta3d]')).not.toHaveClass(/is-3d/);
    await expect(page.locator('[data-ruta3d]').getByRole('img', { name: /iceberg/ })).toBeVisible();
    await expect(page.locator('[data-ruta3d]')).toHaveAttribute('data-progress', '1');
    // El trazo SVG de la lista sigue como respaldo, completo y con las estrellas encendidas.
    await expect(page.locator('.ruta__svg')).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-estrella][data-lit]')).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('calendario: la barra de lugares libres se llena al entrar en pantalla', async ({ page }) => {
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    const relleno = page.locator('.cal__relleno').first();
    await expect(relleno).toHaveAttribute('style', /scaleX\(0\)/);
    await page.locator('.cal li').first().scrollIntoViewIfNeeded();
    await expect(relleno).toHaveCSS('transform', FINAL_G01);
    await expect(relleno).not.toHaveAttribute('style', /scaleX/); // al terminar manda el CSS
    await expect(page.locator('.cal__cupo-t').first()).toHaveText('3 lugares libres de 10');
  });

  test('quiz: la respuesta se anuncia en una región viva, con ratón y con teclado, y no guarda nada', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    const mate = page.locator('[data-q="mate"]');
    const fisica = page.locator('[data-q="fisica"]');
    const ingles = page.locator('[data-q="ingles"]');
    await expect(mate.locator('[data-fb]')).toHaveAttribute('role', 'status');
    await expect(page.locator('[data-sum]')).toHaveAttribute('role', 'status');

    // Sin elegir nada: pide elegir.
    await mate.getByRole('button', { name: 'Comprobar' }).click();
    await expect(mate.locator('[data-fb]')).toHaveText(/Elige una respuesta/);
    // Respuesta incorrecta: pista, sin revelar la respuesta.
    await mate.getByRole('radio', { name: '12', exact: true }).check({ force: true });
    await mate.getByRole('button', { name: 'Comprobar' }).click();
    await expect(mate).toHaveAttribute('data-state', 'incorrecta');
    await expect(mate.locator('[data-fb]')).toHaveText(/^Todavía no\./);
    await expect(mate.locator('[data-fb]')).not.toContainText('15');
    await expect(page.locator('[data-sum]')).toHaveText('Llevas 0 correctas de 1 comprobada.');
    // Cambiar la elección borra el veredicto; la correcta da el estado «correcta».
    await mate.getByRole('radio', { name: '15', exact: true }).check({ force: true });
    await expect(mate).not.toHaveAttribute('data-state', /./);
    await expect(mate.locator('[data-fb]')).toHaveText('');
    await mate.getByRole('button', { name: 'Comprobar' }).click();
    await expect(mate).toHaveAttribute('data-state', 'correcta');
    await expect(mate.locator('[data-fb]')).toHaveText(/^Correcto\. /);

    // Teclado: flechas para elegir, Tab hasta «Comprobar» y Enter.
    await fisica.getByRole('radio').first().focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(fisica.getByRole('radio', { name: '120 km' })).toBeChecked();
    await expect(fisica.locator('input:focus-visible + span')).toHaveCount(1); // foco visible
    await page.keyboard.press('Tab');
    await expect(fisica.getByRole('button', { name: 'Comprobar' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(fisica).toHaveAttribute('data-state', 'correcta');
    await expect(fisica.locator('[data-fb]')).toContainText('60 × 2 = 120 km');

    await ingles.getByRole('radio', { name: /doesn/ }).check({ force: true });
    await ingles.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.locator('[data-sum]')).toHaveText(/^Las 3 correctas\./);
    await expect(page.locator('[data-sum]')).toContainText('no se guarda nada');

    // Reiniciar: todo vuelve a empezar.
    await page.getByRole('button', { name: 'Reiniciar' }).click();
    await expect(page.locator('.quiz input:checked')).toHaveCount(0);
    await expect(page.locator('.quiz [data-state]')).toHaveCount(0);
    await expect(page.locator('[data-sum]')).toContainText('Quiz reiniciado');
    await expect(page.getByRole('button', { name: 'Reiniciar' })).toBeHidden();

    expect(posts).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });

  test('axe con el quiz respondido (correcto e incorrecto)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // axe no debe medir contraste a media animación
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'reducido');
    await page.locator('[data-q="mate"]').getByRole('radio', { name: '5', exact: true }).check({ force: true });
    await page.locator('[data-q="mate"]').getByRole('button', { name: 'Comprobar' }).click();
    await page.locator('[data-q="fisica"]').getByRole('radio', { name: '120 km' }).check({ force: true });
    await page.locator('[data-q="fisica"]').getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.locator('[data-q="fisica"]')).toHaveAttribute('data-state', 'correcta');
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('reduced-motion: todo en su estado final y sin animación', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const asked = watchChunk(page);
    await page.goto(AP, { waitUntil: 'load' });
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'reducido');
    // Osito e iceberg: los pósters fijos, sin canvas y sin pedir los chunks 3D ni el modelo, aun con gesto.
    await page.mouse.click(200, 200);
    await page.waitForTimeout(5_000);
    await expect(page.locator('[data-oso] canvas')).toHaveCount(0);
    await expect(page.locator('[data-oso]').getByRole('img', { name: /Osito polar/ })).toBeVisible();
    await expect(page.locator('[data-ruta3d] canvas')).toHaveCount(0);
    await expect(page.locator('[data-ruta3d]').getByRole('img', { name: /iceberg/ })).toBeVisible();
    await expect(page.locator('[data-ruta3d]')).toHaveAttribute('data-progress', '1');
    expect(asked).toEqual([]);
    const trazo = page.locator('.ruta [data-trazo]');
    await expect(trazo).toHaveCount(1);
    await expect(trazo).not.toHaveAttribute('stroke-dasharray', /./);
    await expect(trazo).not.toHaveAttribute('stroke-dashoffset', '1');
    await expect(page.locator('[data-estrella][data-lit="no"]')).toHaveCount(0);
    await page.locator('.ruta__parada').first().scrollIntoViewIfNeeded();
    for (let i = 0; i < 4; i++) {
      await expect(page.locator('.ruta__encendida').nth(i)).toHaveCSS('opacity', '1');
      await expect(page.locator('.ruta__encendida').nth(i)).toHaveCSS('transition-duration', '0s');
    }
    // Barras llenas desde el principio, sin estado previo.
    const relleno = page.locator('.cal__relleno').first();
    await expect(relleno).not.toHaveAttribute('style', /./);
    await expect(relleno).toHaveCSS('transform', FINAL_G01);
    // El quiz funciona igual, sin sacudida.
    const mate = page.locator('[data-q="mate"]');
    await mate.getByRole('radio', { name: '16', exact: true }).check({ force: true });
    await mate.getByRole('button', { name: 'Comprobar' }).click();
    await expect(mate).toHaveAttribute('data-state', 'incorrecta');
    await expect(mate.locator('.quiz__fbcaja')).toHaveCSS('opacity', '1');
    await expect(mate.locator('.quiz__fbcaja')).toHaveCSS('transition-duration', '0s');
  });

  test('ruta y quiz en 320 px: sin desbordamiento horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(AP);
    await page.locator('#quiz').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

/* Sin JS (`scripting: none`): el contenido está completo en su estado final; solo locators, nada de page.evaluate. */
test.describe('Academia Polar sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('la ruta se ve completa, las barras llenas y el quiz con sus respuestas escritas', async ({ page }) => {
    await page.goto(AP);
    // Osito: su póster (render de Cycles) con tamaño explícito, sin canvas.
    await expect(page.locator('[data-oso]').getByRole('img', { name: /Osito polar/ })).toBeVisible();
    await expect(page.locator('[data-oso] canvas')).toHaveCount(0);
    await expect(page.locator('[data-oso]')).not.toHaveClass(/is-3d/);
    // Iceberg: el póster del estado final, sin canvas.
    await expect(page.locator('[data-ruta3d]').getByRole('img', { name: /iceberg/ })).toBeVisible();
    await expect(page.locator('[data-ruta3d] canvas')).toHaveCount(0);
    await expect(page.locator('[data-ruta3d]')).toHaveAttribute('data-progress', '1');
    await expect(page.locator('[data-ruta3d]')).not.toHaveClass(/is-3d/);
    // Ruta: trazo completo (sin dasharray) y estrellas encendidas.
    const trazo = page.locator('.ruta [data-trazo]');
    await expect(trazo).toHaveCount(1);
    await expect(trazo).not.toHaveAttribute('stroke-dasharray', /./);
    await expect(page.locator('[data-estrella][data-lit]')).toHaveCount(0);
    await expect(page.locator('.ruta__parada')).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(page.locator('.ruta__parada').nth(i).getByRole('heading', { level: 3 })).toBeVisible();
      await expect(page.locator('.ruta__encendida').nth(i)).toHaveCSS('opacity', '1');
    }
    await expect(page.locator('.ruta__parada').last()).toContainText('Hacia la universidad');
    // Calendario: lugares libres con texto y barra en su valor final.
    await expect(page.locator('.cal__cupo-t').first()).toHaveText('3 lugares libres de 10');
    await expect(page.locator('.cal__relleno').first()).toHaveCSS('transform', FINAL_G01);
    await expect(page.locator('.cal__relleno').first()).not.toHaveAttribute('style', /./);
    // Quiz: preguntas, opciones y respuesta de ejemplo escritas; nada interactivo que no funcione.
    await expect(page.locator('.quiz__q')).toHaveCount(3);
    await expect(page.locator('.quiz__q legend').first()).toContainText('¿Cuánto es 3/4 de 20?');
    await expect(page.locator('.quiz__fija')).toHaveCount(3);
    await expect(page.locator('.quiz__fija').first()).toBeVisible();
    await expect(page.locator('.quiz__fija').first()).toContainText('Respuesta de ejemplo: 15.');
    await expect(page.locator('.quiz__fija').last()).toContainText('doesn’t like');
    await expect(page.locator('[data-comprobar]').first()).toBeHidden();
    await expect(page.locator('.quiz__opt').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: '¿Calentamos con 3 preguntas?' })).toBeVisible();
  });
});
