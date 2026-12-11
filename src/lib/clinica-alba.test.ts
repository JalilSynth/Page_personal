import { describe, expect, it } from 'vitest';
import { clinicJsonLd, doctors, faqJsonLd, llmsTxt, spaces, specialties } from './clinica-alba';
import { avatarSvg, heroSvg, iconSvg, spaceSvg } from './clinica-alba-art';
import { availabilityRatio, daySlotCount, freeSlots, isoDate, nextDays } from './clinica-alba-slots';

describe('clinica-alba', () => {
  it('cada medico tiene especialidad existente, slug unico y cedula de ejemplo', () => {
    expect(new Set(doctors.map((d) => d.slug)).size).toBe(doctors.length);
    for (const d of doctors) { expect(specialties.some((s) => s.slug === d.specialty)).toBe(true); expect(d.cedula).toMatch(/^0{6}\d$/); }
    for (const s of specialties) expect(doctors.some((d) => d.specialty === s.slug)).toBe(true);
  });
  it('JSON-LD: MedicalClinic y Physician serializables; FAQPage', () => {
    const g = JSON.parse(JSON.stringify(clinicJsonLd('https://x.test')))['@graph'];
    expect(g[0]['@type']).toBe('MedicalClinic');
    expect(g.filter((n: { '@type': string }) => n['@type'] === 'Physician')).toHaveLength(doctors.length);
    expect(JSON.parse(JSON.stringify(faqJsonLd())).mainEntity.length).toBeGreaterThan(5);
    expect(llmsTxt('https://x.test')).toContain('EJEMPLO');
  });
  it('nextDays salta domingos y freeSlots es determinista, con minimo 2 y dentro de horario', () => {
    const days = nextDays(new Date(2026, 11, 5), 8);
    expect(days.some((d) => d.getDay() === 0)).toBe(false);
    for (const d of days) {
      const a = freeSlots('elodia-marbella', isoDate(d));
      expect(a).toEqual(freeSlots('elodia-marbella', isoDate(d)));
      expect(a.length).toBeGreaterThanOrEqual(2);
      if (d.getDay() === 6) expect(a.every((t) => t < '14:00')).toBe(true);
    }
    expect(freeSlots('x', '2026-12-06')).toEqual([]);
  });
  it('SVG sin style (CSP) ni recursos externos', () => {
    for (const s of [heroSvg(), ...specialties.map((x) => iconSvg(x.icon)), ...doctors.map(avatarSvg), ...spaces.map((x) => spaceSvg(x.slug))]) expect(s).not.toMatch(/style=|href=|url\(/);
  });
  it('sin promesas medicas en el copy', () => {
    const txt = JSON.stringify([specialties, doctors, llmsTxt('')]).toLowerCase();
    for (const w of ['cura', 'garantiza', 'diagnóstico', 'tratamiento', '%']) expect(txt).not.toContain(w);
  });
  it('availabilityRatio: entre 0 y 1, determinista, coherente con freeSlots y 0 en domingo', () => {
    expect(daySlotCount('2026-12-07')).toBe(8); // lunes
    expect(daySlotCount('2026-12-12')).toBe(5); // sábado
    expect(daySlotCount('2026-12-13')).toBe(0); // domingo
    expect(availabilityRatio('x', '2026-12-13')).toBe(0);
    for (const d of nextDays(new Date(2026, 11, 5), 12)) {
      const iso = isoDate(d);
      const r = availabilityRatio('renata-cumbres', iso);
      expect(r).toBe(availabilityRatio('renata-cumbres', iso));
      expect(r).toBeGreaterThan(0);
      expect(r).toBeLessThanOrEqual(1);
      expect(r).toBeCloseTo(freeSlots('renata-cumbres', iso).length / daySlotCount(iso), 10);
      expect(r * daySlotCount(iso)).toBeGreaterThanOrEqual(2); // siempre quedan al menos 2 libres
    }
  });
  it('espacios: slugs unicos, captions sin promesas y foto opcional', () => {
    expect(new Set(spaces.map((s) => s.slug)).size).toBe(spaces.length);
    expect(spaces.map((s) => s.slug)).toEqual(['recepcion', 'consultorio', 'sala-de-espera']);
    for (const s of spaces) { expect(s.caption.length).toBeGreaterThan(20); expect(s.photo === undefined || s.photo.startsWith('/')).toBe(true); }
    const txt = JSON.stringify(spaces).toLowerCase();
    for (const w of ['cura', 'garantiza', 'diagnóstico', 'tratamiento', '%']) expect(txt).not.toContain(w);
  });
  it('iconos: los trazos llevan pathLength y data-draw para el dibujo; nada de style', () => {
    for (const s of specialties) {
      const svg = iconSvg(s.icon);
      expect(svg).toMatch(/data-draw/);
      expect(svg).toMatch(/pathLength="1"/);
    }
  });
});
