import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/* Academia Polar dinámica (2026-12-11): ruta del temario que se dibuja con el scroll, lugares libres del calendario y mini quiz. */
const AP = '/es/muestras/academia-polar';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Primer grupo del calendario (g01): 3 lugares libres de 10, es decir scaleX(0.3).
const FINAL_G01 = 'matrix(0.3, 0, 0, 1, 0, 0)';

test.describe('Academia Polar: ruta, lugares libres y quiz', () => {
  test('ruta: el trazo existe y su desfase cambia al bajar; las estrellas se encienden', async ({ page }) => {
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'listo');
    const trazo = page.locator('.ruta [data-trazo]');
    await expect(trazo).toHaveCount(1);
    await expect(page.locator('.ruta__svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.ruta__parada')).toHaveCount(4);
    // Estado previo (la ruta estaba debajo del pliegue): oculta y apagada.
    await expect(trazo).toHaveAttribute('stroke-dashoffset', '1');
    await expect(page.locator('[data-estrella][data-lit="yes"]')).toHaveCount(0);

    await page.locator('.ruta__parada').nth(1).scrollIntoViewIfNeeded();
    await expect(trazo).not.toHaveAttribute('stroke-dashoffset', '1');
    await expect.poll(() => page.locator('[data-estrella][data-lit="yes"]').count()).toBeGreaterThan(0);

    // Al pasar la última estrella el trazo queda completo y todas encendidas.
    await page.evaluate(() => document.querySelector('#profesores')!.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(trazo).toHaveAttribute('stroke-dashoffset', '0');
    await expect(page.locator('[data-estrella][data-lit="yes"]')).toHaveCount(4);
    await expect(page.locator('.ruta__encendida').first()).toHaveCSS('opacity', '1');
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
    await page.goto(AP);
    await expect(page.locator('html')).toHaveAttribute('data-pl-motion', 'reducido');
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
