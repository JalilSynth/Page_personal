import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { parseGlb, readGlb } from './glb';

const file = readFileSync('public/models/v1/asteroids.glb');
const buf = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);

describe('GLB de los asteroides (tools/blender/asteroids.py + tools/gltf/pack.mjs)', () => {
  it('pesa ≤ 300 KB y usa solo meshopt, cuantización y Basis', () => {
    expect(file.byteLength).toBeLessThanOrEqual(300 * 1024);
    const { json } = parseGlb(buf);
    expect(new Set(json.extensionsRequired)).toEqual(new Set(['EXT_meshopt_compression', 'KHR_mesh_quantization', 'KHR_texture_basisu']));
  });

  it('8 rocas de 300 a 800 triángulos, con normales unitarias y UV en [0, 1]', async () => {
    const m = await readGlb(buf, MeshoptDecoder);
    expect(m.meshes).toHaveLength(8);
    for (const r of m.meshes) {
      const tris = r.index.length / 3;
      expect(tris, r.name).toBeGreaterThanOrEqual(300);
      expect(tris, r.name).toBeLessThanOrEqual(800);
      const verts = r.position.length / 3;
      expect(Math.max(...r.index)).toBeLessThan(verts);
      expect(r.normal.array.length / 3).toBe(verts);
      expect(r.uv.array.length / 2).toBe(verts);
      for (let v = 0; v < verts; v++) {
        const s = 1 / 127;
        const len = Math.hypot(r.normal.array[v * 3]! * s, r.normal.array[v * 3 + 1]! * s, r.normal.array[v * 3 + 2]! * s);
        expect(len, `${r.name} normal ${v}`).toBeGreaterThan(0.95);
        expect(len).toBeLessThan(1.05);
      }
      for (const u of r.uv.array) expect(u / 65535).toBeLessThanOrEqual(1);
    }
  });

  it('las posiciones se descuantizan con la transformación del nodo (caja de la escena como en Blender)', async () => {
    const { meshes } = await readGlb(buf, MeshoptDecoder);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const { position: p } of meshes)
      for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c]!, p[i + c]!); hi[c] = Math.max(hi[c]!, p[i + c]!); }
    // gltf-transform inspect del GLB de Blender sin cuantizar (las 8 rocas): min (-1.0497, -1.31192, -0.93079), max (1.10395, 1.27086, 1.06296)
    [-1.0497, -1.31192, -0.93079].forEach((v, c) => expect(lo[c]).toBeCloseTo(v, 2));
    [1.10395, 1.27086, 1.06296].forEach((v, c) => expect(hi[c]).toBeCloseTo(v, 2));
  });

  it('trae el albedo y el normal map como KTX2', async () => {
    const m = await readGlb(buf, MeshoptDecoder);
    const magic = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb];
    for (const t of [m.baseColor, m.normalMap]) expect([...t!.subarray(0, 8)]).toEqual(magic);
  });
});
