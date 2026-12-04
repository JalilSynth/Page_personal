import { describe, expect, it } from 'vitest';
import { clinicJsonLd, doctors, faqJsonLd, llmsTxt, specialties } from './clinica-alba';
import { avatarSvg, heroSvg, iconSvg } from './clinica-alba-art';
import { freeSlots, isoDate, nextDays } from './clinica-alba-slots';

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
    for (const s of [heroSvg(), ...specialties.map((x) => iconSvg(x.icon)), ...doctors.map(avatarSvg)]) expect(s).not.toMatch(/style=|href=|url\(/);
  });
  it('sin promesas medicas en el copy', () => {
    const txt = JSON.stringify([specialties, doctors, llmsTxt('')]).toLowerCase();
    for (const w of ['cura', 'garantiza', 'diagnóstico', 'tratamiento', '%']) expect(txt).not.toContain(w);
  });
});
