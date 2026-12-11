import { describe, it, expect } from 'vitest';
import { dishSvg, expectedAssetNames, type AssetManifest } from './umbral-nori-art';
import { dishes } from './umbral-nori';

const roll = dishes.find((d) => d.cat === 'rollos')!;
const base = '/samples/umbral-nori/v1';

describe('Umbral Nori: recortes reales', () => {
  it('sin manifiesto (o vacío) todo sigue vectorial', () => {
    const empty: AssetManifest = { base, dishes: {} };
    expect(dishSvg(roll)).not.toContain('<image');
    expect(dishSvg(roll, { assets: empty })).toBe(dishSvg(roll));
    expect(dishSvg(roll, { layers: true, assets: empty })).toBe(dishSvg(roll, { layers: true }));
  });
  it('nombres esperados: full y una capa por recorte, de arriba abajo', () => {
    const names = expectedAssetNames(roll);
    expect(names[0]).toBe('full');
    expect(names.length).toBe(roll.layers.length + 1);
    expect(names[1]).toBe(`0-${roll.layers[0]!.kind}`);
    for (const d of dishes) expect(new Set(expectedAssetNames(d)).size).toBe(d.layers.length + 1);
  });
  it('con «full» el carrusel y el hero usan la foto; la vista explosionada no', () => {
    const m: AssetManifest = { base, dishes: { [roll.id]: { full: true } } };
    expect(dishSvg(roll, { assets: m })).toContain(`href="${base}/${roll.id}/full.webp"`);
    expect(dishSvg(roll, { layers: true, assets: m })).not.toContain('<image');
  });
  it('capas parciales: el recorte reemplaza solo su capa y conserva el data-dy', () => {
    const k0 = expectedAssetNames(roll)[1]!;
    const m: AssetManifest = { base, dishes: { [roll.id]: { layers: [k0] } } };
    const svg = dishSvg(roll, { layers: true, assets: m });
    expect(svg.match(/<image /g)?.length).toBe(1);
    expect(svg).toContain(`${base}/${roll.id}/${k0}.webp`);
    expect(svg.match(/class="un-ly"/g)?.length).toBe(roll.layers.length);
    // las demás capas no cambian de forma
    const vec = dishSvg(roll, { layers: true });
    const groups = (s: string) => s.split('<g class="un-ly"').slice(1);
    const a = groups(svg), b = groups(vec);
    expect(a.slice(0, -1)).toEqual(b.slice(0, -1)); // la capa 0 (arriba) se dibuja al final
  });
});
