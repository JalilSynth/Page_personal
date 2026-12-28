import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { newest } from './recent';

const item = (id: string, added: string, order: number) => ({ id, data: { added: new Date(added), order } });

describe('lo más reciente', () => {
  it('va del más nuevo al más viejo, y el mismo día gana el order más alto', () => {
    const items = [item('viejo', '2026-11-28', 90), item('a', '2026-12-27', 2), item('b', '2026-12-27', 32), item('ayer', '2026-12-26', 1)];
    expect(newest(items).map((i) => i.id)).toEqual(['b', 'a', 'ayer', 'viejo']);
    expect(items[0]!.id).toBe('viejo'); // no reordena la lista de la página
  });
  it('algo nuevo entra primero y saca al más viejo', () => {
    const items = Array.from({ length: 6 }, (_, i) => item(`p${i}`, `2026-12-0${i + 1}`, i));
    const ids = newest([...items, item('nuevo', '2027-01-05', 1)]).map((i) => i.id);
    expect(ids).toEqual(['nuevo', 'p5', 'p4', 'p3', 'p2', 'p1']);
  });
  it.each(['projects', 'activities'])('cada archivo de %s dice cuándo se sumó', (dir) => {
    const files = readdirSync(`src/content/${dir}`).filter((f) => f.endsWith('.yaml'));
    const bad = files.filter((f) => !/^added: \d{4}-\d{2}-\d{2}$/m.test(readFileSync(`src/content/${dir}/${f}`, 'utf8')));
    expect(bad).toEqual([]);
    for (const f of files) expect(Number.isNaN(new Date((parse(readFileSync(`src/content/${dir}/${f}`, 'utf8')) as { added: string }).added).getTime())).toBe(false);
  });
});
