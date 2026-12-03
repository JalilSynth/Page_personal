import { describe, expect, it } from 'vitest';
import { bandPath, esc, linePath, niceTicks, scaleLinear } from './chart';

describe('chart', () => {
  it('scaleLinear mapea los extremos y el centro', () => {
    const s = scaleLinear(0, 10, 100, 200);
    expect([s(0), s(5), s(10)]).toEqual([100, 150, 200]);
  });
  it('niceTicks cubre el rango con pasos 1-2-5', () => {
    expect(niceTicks(0, 87, 5)).toEqual([0, 50, 100]);
    const t = niceTicks(3, 47, 5);
    expect(t[0]).toBeLessThanOrEqual(3);
    expect(t.at(-1)!).toBeGreaterThanOrEqual(47);
  });
  it('linePath corta la línea en los null', () => {
    expect(linePath([[0, 0], [1, 1], null, [2, 2]])).toBe('M0 0L1 1M2 2');
  });
  it('bandPath cierra la figura', () => {
    expect(bandPath([[0, 0], [1, 0]], [[0, 5], [1, 5]])).toBe('M0 0L1 0L1 5L0 5Z');
  });
  it('esc escapa HTML', () => {
    expect(esc('<a href="x">&')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;');
  });
});
