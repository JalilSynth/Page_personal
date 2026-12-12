import { describe, expect, it } from 'vitest';
import { ALL, countText, matches } from './academia-polar-logic';
import { avatarSvg, brandSvg, heroFondoSvg, subjectIcon } from './academia-polar-art';
import { courseBySlug, courseJsonLd, courses, coursesJsonLd, daysText, dateEs, faq, faqJsonLd, groupLabel, groups, groupsOf, levels, llmsTxt, orgJsonLd, subjects, teacherBySlug, teachers } from './academia-polar';

describe('datos', () => {
  it('cada curso tiene profesor, nivel y materia válidos y al menos un grupo', () => {
    for (const c of courses) {
      expect(teacherBySlug(c.teacher), c.slug).toBeTruthy();
      expect(levels.some((l) => l.key === c.level)).toBe(true);
      expect(subjects.some((s) => s.key === c.subject)).toBe(true);
      expect(groupsOf(c.slug).length, c.slug).toBeGreaterThan(0);
    }
    expect(new Set(courses.map((c) => c.slug)).size).toBe(courses.length);
  });
  it('cada nivel y cada materia tienen cursos', () => {
    for (const l of levels) expect(courses.some((c) => c.level === l.key)).toBe(true);
    for (const s of subjects) expect(courses.some((c) => c.subject === s.key)).toBe(true);
  });
  it('la fecha de inicio de cada grupo cae en uno de sus días', () => {
    for (const g of groups) {
      const [y, m, d] = g.start.split('-').map(Number);
      expect(g.days, g.id).toContain(new Date(y!, m! - 1, d).getDay());
      expect(courseBySlug(g.course)).toBeTruthy();
    }
    expect(new Set(groups.map((g) => g.id)).size).toBe(groups.length);
  });
  it('textos de fecha y horario', () => {
    expect(dateEs('2027-01-11')).toBe('11 de enero de 2027');
    expect(daysText([1, 3])).toBe('lunes y miércoles');
    expect(daysText([1, 3, 5])).toBe('lunes, miércoles y viernes');
    expect(daysText([6])).toBe('sábados');
    expect(groupLabel(groups[0]!)).toBe('lunes y miércoles · 16:00 a 17:00 h · Presencial');
  });
  it('no promete resultados ni afirma validez oficial', () => {
    const all = JSON.stringify([faq, courses, teachers]).toLowerCase();
    expect(all).not.toMatch(/garantiza(mos)? (que|el|tu)|100 ?%|aprobaci[oó]n asegurada/);
    expect(faq.some((f) => /no se afirma incorporaci[oó]n a la sep/i.test(f.a))).toBe(true);
  });
});

describe('filtro', () => {
  it('todos deja pasar todo y combina nivel y materia', () => {
    expect(matches(ALL, ALL, 'primaria', 'ingles')).toBe(true);
    expect(matches('primaria', ALL, 'primaria', 'ingles')).toBe(true);
    expect(matches('primaria', 'fisica', 'primaria', 'ingles')).toBe(false);
    expect(matches('secundaria', 'ingles', 'primaria', 'ingles')).toBe(false);
    expect(courses.filter((c) => matches('primaria', ALL, c.level, c.subject))).toHaveLength(2);
    expect(courses.filter((c) => matches('preparatoria', 'quimica', c.level, c.subject))).toHaveLength(1);
    expect(courses.filter((c) => matches('primaria', 'quimica', c.level, c.subject))).toHaveLength(0);
  });
  it('texto del conteo', () => {
    expect(countText(0)).toContain('Ningún');
    expect(countText(1)).toBe('Mostrando 1 curso.');
    expect(countText(5)).toBe('Mostrando 5 cursos.');
  });
});

describe('JSON-LD y llms.txt', () => {
  const site = 'https://example.com';
  it('organización, cursos y FAQ son JSON serializable con los tipos esperados', () => {
    expect(orgJsonLd(site)['@type']).toBe('EducationalOrganization');
    const g = JSON.parse(JSON.stringify(coursesJsonLd(site)))['@graph'];
    expect(g.filter((x: { '@type': string }) => x['@type'] === 'Course')).toHaveLength(courses.length);
    const c = courseJsonLd(courses[0]!, site);
    expect(c.provider['@id']).toBe(`${site}/es/muestras/academia-polar#org`);
    expect(c.hasCourseInstance[0]!.startDate).toBe(groupsOf(courses[0]!.slug)[0]!.start);
    expect(faqJsonLd().mainEntity).toHaveLength(faq.length);
  });
  it('llms.txt es de ejemplo y nombra las páginas', () => {
    const t = llmsTxt(site);
    expect(t).toContain('EJEMPLO');
    expect(t).toContain(`${site}/es/muestras/academia-polar/cursos`);
  });
});

describe('ilustraciones', () => {
  it('SVG sin style, sin ids repetidos y decorativos', () => {
    const all = [heroFondoSvg(), brandSvg(), ...subjects.map((s) => subjectIcon(s.key)), ...teachers.map(avatarSvg)];
    for (const s of all) { expect(s).not.toContain('style='); expect(s).toContain('aria-hidden="true"'); expect(s.startsWith('<svg')).toBe(true); }
    expect(heroFondoSvg()).toContain('pl-float');
    expect(heroFondoSvg()).toContain('viewBox="0 0 600 720"'); // misma proporción que el osito 3D
  });
});
