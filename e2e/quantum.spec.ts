/** Quantum + AI (plan docs/plans/2026-12-24-quantum-ai.md): la sección, el orden del inicio y los enlaces viejos. */
import { expect, test } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);

for (const lang of LANGS) {
  test(`${lang}: Quantum + AI, seguridad post-cuántica primero y sin grupos vacíos`, async ({ page }) => {
    await page.goto(`${pre(lang)}/quantum-ai`);
    await expect(page.locator('h1')).toHaveText(ui[lang]['quantum.title']);
    await expect(page.locator('[data-group] h2')).toHaveText([ui[lang]['quantum.group.pqc'], ui[lang]['quantum.group.qml']]);
    const cards = page.locator('.qcard');
    expect(await cards.evaluateAll((c) => c.map((e) => e.id))).toEqual(['proofgap-mlkem', 'rekey', 'quantum-canary', 'vouchsafe', 'qml-preflight', 'iqp-spoof-audit', 'qml-bench']);
    // cada tarjeta trae su línea de límites y su repo
    await expect(cards.locator('.qcard__limits')).toHaveCount(7);
    await expect(cards.locator('.qcard__links a[href^="https://github.com/JalilSynth/"]')).toHaveCount(7);
    await expect(page.locator('header nav a[aria-current="page"]')).toHaveText(ui[lang]['nav.quantum']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('Quantum Canary no muestra cifra: sus datos son sintéticos', async ({ page }) => {
  await page.goto('/es/quantum-ai');
  const card = page.locator('#quantum-canary');
  await expect(card.locator('.qcard__num')).toHaveCount(0);
  await expect(card.locator('.qcard__limits')).toContainText('datos sintéticos');
});

test('inicio: recorrido, Quantum + AI, ingeniería de IA y luego datos y riesgo', async ({ page }) => {
  await page.goto('/es/');
  const h = await page.locator('main h2').allTextContents();
  expect(h.slice(0, 4)).toEqual([ui.es['home.tour'], ui.es['quantum.title'], ui.es['home.ai'], ui.es['home.data']]);
});

test('Proyectos no duplica las tarjetas y conserva las anclas viejas', async ({ page }) => {
  await page.goto('/es/projects#rekey');
  await expect(page.locator('#rekey')).toHaveCount(1);
  await page.locator('#rekey a').click();
  await expect(page).toHaveURL(/\/es\/quantum-ai\/?#rekey$/);
});

/** Indicador post-cuántico: la respuesta de Cloudflare se simula, porque en local no existe /cdn-cgi/trace. */
for (const [state, kex] of [['pq', 'X25519MLKEM768'], ['classic', 'X25519'], ['unknown', '']] as const) {
  test(`indicador post-cuántico: ${state}`, async ({ page }) => {
    await page.route('**/cdn-cgi/trace', (r) => (kex ? r.fulfill({ contentType: 'text/plain', body: `ip=203.0.113.7\ntls=TLSv1.3\nkex=${kex}\n` }) : r.fulfill({ status: 404, body: '' })));
    await page.goto('/es/quantum-ai');
    const box = page.locator('[data-pqc]');
    await expect(box).toHaveAttribute('data-state', state);
    const shown = box.locator('[data-when]:visible');
    await expect(shown).toHaveCount(1);
    await expect(shown).toContainText(ui.es[`pqc.${state}.title`]);
    if (kex) await expect(shown.locator('[data-pqc-kex]')).toHaveText(`${kex} · TLS 1.3`);
    await expect(box).not.toContainText('203.0.113.7');
  });
}
