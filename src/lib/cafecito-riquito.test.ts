import { describe, expect, it } from 'vitest';
import { ALL, FILL_LIMIT, MAX_QTY, clamp01, clampQty, countText, fillLevel, isHot, matches, mxn, orderCount, orderTotal, pickupSlots, pinProgress, scrollProgress } from './cafecito-riquito-logic';
import { brandSvg, catIcon, heroSvg, summaryCupSvg } from './cafecito-riquito-art';
import { cats, faq, faqJsonLd, featured, itemById, items, llmsTxt, menuJsonLd, orgJsonLd, prices } from './cafecito-riquito';

describe('datos', () => {
  it('cada producto tiene categoría válida, precio entero positivo e id único', () => {
    for (const i of items) {
      expect(cats.some((c) => c.key === i.cat), i.id).toBe(true);
      expect(Number.isInteger(i.price) && i.price > 0, i.id).toBe(true);
    }
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const c of cats) expect(items.some((i) => i.cat === c.key), c.key).toBe(true);
    expect(featured).toHaveLength(4);
  });
  it('el nombre de la marca es exacto', async () => {
    const { SITE_NAME } = await import('./cafecito-riquito');
    expect(SITE_NAME).toBe('Un cafecito riquito riquito');
  });
  it('ningún texto afirma alérgenos ni beneficios de salud', () => {
    const all = JSON.stringify([faq, items]).toLowerCase();
    expect(all).not.toMatch(/sin gluten|apto para|saludable|cura|adelgaz|libre de alerg/);
  });
});

describe('precios', () => {
  it('siempre «$N MXN», con separador de miles y nunca «MX$»', () => {
    expect(mxn(45)).toBe('$45 MXN');
    expect(mxn(1250)).toBe('$1,250 MXN');
    expect(mxn(0)).toBe('$0 MXN');
    const text = JSON.stringify([faq]) + llmsTxt('https://x.test');
    expect(text).not.toMatch(/MX\$/);
    for (const m of text.matchAll(/\$[\d,]+/g)) expect(text.slice(m.index! + m[0].length, m.index! + m[0].length + 4)).toBe(' MXN');
  });
});

describe('filtro del menú', () => {
  it('todos deja pasar todo y una categoría solo la suya', () => {
    expect(matches(ALL, 'cafe')).toBe(true);
    expect(matches('cafe', 'cafe')).toBe(true);
    expect(matches('cafe', 'panaderia')).toBe(false);
    expect(items.filter((i) => matches(ALL, i.cat))).toHaveLength(items.length);
    expect(items.filter((i) => matches('metodos', i.cat))).toHaveLength(5);
    expect(items.filter((i) => matches('sin-cafe', i.cat))).toHaveLength(5);
    expect(items.filter((i) => matches('panaderia', i.cat))).toHaveLength(6);
    expect(items.filter((i) => matches('cafe', i.cat))).toHaveLength(7);
    expect(items.filter((i) => matches('nada', i.cat))).toHaveLength(0);
  });
  it('texto del conteo', () => {
    expect(countText(0)).toBe('Ningún producto con ese filtro.');
    expect(countText(1)).toBe('Mostrando 1 producto.');
    expect(countText(5)).toBe('Mostrando 5 productos.');
  });
});

describe('pedido', () => {
  it('total: cantidad × precio, ignora ids desconocidos y acota cantidades', () => {
    expect(orderTotal({}, prices)).toBe(0);
    expect(orderTotal({ espresso: 2, concha: 1 }, prices)).toBe(2 * 38 + 30);
    expect(orderTotal({ espresso: 1, fantasma: 5 }, prices)).toBe(38);
    expect(orderTotal({ espresso: -3 }, prices)).toBe(0);
    expect(orderTotal({ espresso: 99 }, prices)).toBe(MAX_QTY * 38);
    expect(orderCount({ espresso: 2, concha: 1, fantasma: 4 }, prices)).toBe(3);
    expect(mxn(orderTotal({ chemex: 2, brownie: 1 }, prices))).toBe('$295 MXN');
  });
  it('clampQty tolera basura', () => {
    expect(clampQty(NaN)).toBe(0);
    expect(clampQty(2.9)).toBe(2);
    expect(clampQty(-1)).toBe(0);
    expect(clampQty(Infinity)).toBe(0);
  });
  it('horas de recogida cada 30 minutos de 08:00 a 19:30', () => {
    const s = pickupSlots();
    expect(s[0]).toBe('08:00');
    expect(s.at(-1)).toBe('19:30');
    expect(s).toHaveLength(24);
    expect(pickupSlots('09:00', '10:00', 15)).toEqual(['09:00', '09:15', '09:30', '09:45', '10:00']);
  });
});

describe('arte, JSON-LD y llms.txt', () => {
  it('SVG sin atributo style (CSP) y decorativos', () => {
    for (const svg of [heroSvg(), summaryCupSvg(), brandSvg(), ...cats.map((c) => catIcon(c.key))]) {
      expect(svg).not.toMatch(/\sstyle=/);
      expect(svg).toContain('aria-hidden="true"');
    }
  });
  it('CafeOrCoffeeShop con hasMenu, Menu con todos los productos y FAQPage', () => {
    const org = orgJsonLd('https://x.test');
    expect(org['@type']).toBe('CafeOrCoffeeShop');
    expect(org.hasMenu['@id']).toContain('#menu');
    const g = menuJsonLd('https://x.test')['@graph'];
    const menu = g.find((n) => n['@type'] === 'Menu') as { hasMenuSection: { hasMenuItem: { offers: { priceCurrency: string } }[] }[] };
    expect(menu.hasMenuSection).toHaveLength(cats.length);
    expect(menu.hasMenuSection.flatMap((s) => s.hasMenuItem)).toHaveLength(items.length);
    expect(menu.hasMenuSection[0]!.hasMenuItem[0]!.offers.priceCurrency).toBe('MXN');
    expect(faqJsonLd().mainEntity).toHaveLength(faq.length);
    expect(itemById('moka')?.name).toBe('Moka de la casa');
  });
  it('llms.txt dice que es un ejemplo', () => {
    expect(llmsTxt('https://x.test')).toMatch(/^# Un cafecito riquito riquito\n> EJEMPLO/);
  });
});

describe('movimiento', () => {
  it('clamp01 acota y trata lo no finito como 0', () => {
    expect([clamp01(-1), clamp01(0.4), clamp01(3), clamp01(NaN)]).toEqual([0, 0.4, 1, 0]);
  });
  it('scrollProgress: 0 arriba, crece al bajar, 1 al pasar el tramo y 0 sin altura', () => {
    expect(scrollProgress(0, 800)).toBe(0);
    expect(scrollProgress(120, 800)).toBe(0);
    expect(scrollProgress(-240, 800)).toBe(0.5);
    expect(scrollProgress(-2000, 800)).toBe(1);
    expect(scrollProgress(-100, 0)).toBe(0);
  });
  it('pinProgress: 0 hasta que el arte se fija, 1 antes de soltarse, y arranca en 0 si ya carga fijo', () => {
    // celular: la celda empieza abajo (600 px), se fija a 52 px; recorrido 1000 px, 15 % de espera al final
    expect(pinProgress(600, 0, 1000, 52)).toBe(0);
    expect(pinProgress(52, 548, 1000, 52)).toBe(0);
    expect(pinProgress(52 - 425, 973, 1000, 52)).toBe(0.5);
    expect(pinProgress(52 - 850, 1398, 1000, 52)).toBe(1);
    expect(pinProgress(52 - 2000, 2548, 1000, 52)).toBe(1);
    // escritorio: la celda está a 170 px y el sticky a 192: ya fija al cargar, pero el avance empieza en 0
    expect(pinProgress(170, 0, 1000, 192)).toBe(0);
    expect(pinProgress(170 - 100, 100, 1000, 192)).toBeGreaterThan(0);
    expect(pinProgress(170 - 1000, 1000, 1000, 192)).toBe(1);
    expect(pinProgress(0, 0, 0, 52)).toBe(0);
  });
  it('fillLevel: productos / tope, entre 0 y 1', () => {
    expect(fillLevel(0)).toBe(0);
    expect(fillLevel(FILL_LIMIT / 2)).toBe(0.5);
    expect(fillLevel(FILL_LIMIT)).toBe(1);
    expect(fillLevel(99)).toBe(1);
    expect(fillLevel(3, 12)).toBe(0.25);
    expect(fillLevel(-2)).toBe(0); expect(fillLevel(2, 0)).toBe(0); expect(fillLevel(NaN)).toBe(0);
  });
  it('isHot: bebidas calientes sí; frías y pan no; todos los ids existen', () => {
    expect(isHot('espresso') && isHot('chai') && isHot('v60')).toBe(true);
    expect(isHot('cold-brew') || isHot('limonada') || isHot('concha')).toBe(false);
    for (const id of ['espresso', 'chai', 'cold-brew', 'limonada', 'concha']) expect(itemById(id), id).toBeTruthy();
  });
  it('portada: el póster es el estado final del 3D (platón, cuernito, corazón con canela; sin jarra ni chorro)', () => {
    const svg = heroSvg();
    expect(svg).toContain('data-cup=""'); // el grupo que se desvanece cuando el canvas ya dibujó
    expect(svg).toContain('cr-steam');
    expect(svg).not.toContain('data-pr=');
    expect(svg).not.toContain('stroke-dashoffset');
    expect(svg).toContain('data-dust=""'); // canela sobre el corazón
    expect((svg.match(/<circle /g) ?? []).length).toBeGreaterThan(100); // granos de canela
    expect(svg).not.toContain('r="225"'); // ya no hay disco naranja de fondo
    expect(svg).toBe(heroSvg()); // misma semilla: idéntico en cada build
    expect(summaryCupSvg()).toContain('cr-liquid');
  });
});
