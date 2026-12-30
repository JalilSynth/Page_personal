// Solo mira: no envía el formulario.
import { chromium, devices } from '@playwright/test';
const b = await chromium.launch();
for (const [n, o] of [['pc', { viewport: { width: 1440, height: 810 } }], ['cel', { ...devices['iPhone 13'], defaultBrowserType: undefined }]]) {
  for (const p of ['/es', '/es/about', '/ar/projects', '/es/contact', '/es/activities', '/demos/inkeleon/']) {
    const c = await b.newContext(o); const g = await c.newPage(); const mal = [];
    await g.addInitScript(() => { window.csp = []; document.addEventListener('securitypolicyviolation', (e) => window.csp.push(e.effectiveDirective + ' ' + e.blockedURI)); });
    g.on('console', (m) => { if (m.type() === 'error') mal.push(m.text().slice(0, 200)); });
    g.on('requestfailed', (r) => mal.push('falló ' + r.url().slice(0, 120)));
    await g.goto('http://mrjalil.com' + p); await g.waitForTimeout(3000);
    const h = g.locator('[data-helyx]'); let gata = 'no lleva';
    if (await h.count()) {
      await g.evaluate(() => window.scrollTo(0, 1e6)); await g.waitForTimeout(6000);
      const poses = new Set(); await g.locator('[data-cuerpo]').click({ timeout: 8000 }).catch((e) => mal.push('clic: ' + e.message.slice(0, 80)));
      for (let i = 0; i < 40; i++) { poses.add((await h.getAttribute('data-pose'))?.split(':')[0]); await g.waitForTimeout(100); }
      gata = `${await h.getAttribute('data-vista')} [${[...poses]}]`;
    }
    const redes = await g.locator('footer.foot a[href*="mrjalilsynth" i]').count();
    const turn = p.includes('contact') ? await g.locator('.cf-turnstile iframe, .cf-turnstile input').count() : '-';
    console.log(`${n} ${p} → ${g.url()} | gata ${gata} | redes ${redes} | logo ${await g.locator('header.top svg').count()} | turnstile ${turn} | csp ${JSON.stringify(await g.evaluate(() => window.csp))} | errores ${JSON.stringify(mal)}`);
    await c.close();
  }
}
await b.close();
