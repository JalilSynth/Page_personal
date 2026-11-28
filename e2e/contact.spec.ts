import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Pruebas herméticas: sin red hacia Cloudflare.
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
});

for (const [path, lang] of [['/contact', 'en'], ['/es/contact', 'es']] as const) {
  test(`formulario accesible y listo en ${path}`, async ({ page }) => {
    await page.goto(path);
    const form = page.locator('form[data-contact]');
    await expect(form).toHaveAttribute('action', '/api/contact');
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form.locator('input[name="lang"]')).toHaveValue(lang);
    for (const n of ['name', 'email', 'message']) await expect(form.locator(`[name="${n}"]`)).toHaveAttribute('required', '');
    await expect(page.getByRole('button', { name: lang === 'es' ? 'Enviar' : 'Send' })).toBeVisible();
    await expect(form.locator('.cf-turnstile')).toHaveAttribute('data-sitekey', /.+/);
  });
}

test('con JS muestra el error del Worker en la región de estado', async ({ page }) => {
  await page.route('**/api/contact', (r) => r.fulfill({ status: 403, json: { ok: false, error: 'captcha' } }));
  await page.goto('/es/contact');
  await page.fill('#c-name', 'Ada');
  await page.fill('#c-email', 'ada@example.com');
  await page.fill('#c-message', 'Hola, esto es una prueba.');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByRole('status')).toHaveText('Falló la comprobación de humano. Inténtalo de nuevo.');
});

test('con JS, envío correcto limpia el formulario', async ({ page }) => {
  await page.route('**/api/contact', (r) => r.fulfill({ json: { ok: true, error: null } }));
  await page.goto('/contact');
  await page.fill('#c-name', 'Ada');
  await page.fill('#c-email', 'ada@example.com');
  await page.fill('#c-message', 'Hello, this is a test.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status')).toHaveText('Thanks. I will reply to the email you gave me.');
  await expect(page.locator('#c-name')).toHaveValue('');
});

test('página de error sin JS lista los motivos; con ?e= muestra solo uno', async ({ page }) => {
  await page.goto('/contact/error/?e=rate');
  await expect(page.locator('[data-reason]:visible')).toHaveCount(1);
  await expect(page.locator('[data-reason="rate"]')).toBeVisible();
});

test('Turnstile solo se carga en Contacto', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('script[src*="challenges.cloudflare.com"]').count()).toBe(0);
});
