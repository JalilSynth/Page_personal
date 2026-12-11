/**
 * Empaca las rocas de tools/blender/asteroids.py en un GLB para la web:
 *   - un material con el atlas de albedo (KTX2 ETC1S, sRGB) y el de normales (KTX2 ETC1S con el preset de normales, lineal; UASTC pesaba 440–515 KB);
 *   - geometría cuantizada (KHR_mesh_quantization) y comprimida con meshopt (EXT_meshopt_compression).
 *
 *   node tools/gltf/pack.mjs --in referencias/asteroides-bake --out public/models/v1/asteroids.glb
 *
 * No usa los comandos etc1s/uastc de gltf-transform (necesitan `toktx` de KTX-Software): codifica
 * con tools/lib/ktx2-encode.mjs, el mismo encoder del cielo.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder } from '@gltf-transform/functions';
import { encodeKtx2 } from '../lib/ktx2-encode.mjs';

// meshoptimizer llega con @gltf-transform/cli: se resuelve desde ahí para no depender del hoisting.
const fromCli = createRequire(new URL('../../node_modules/@gltf-transform/cli/', import.meta.url));
const { MeshoptEncoder } = await import(pathToFileURL(fromCli.resolve('meshoptimizer')).href);

const { values: a } = parseArgs({
  options: {
    in: { type: 'string', default: 'referencias/asteroides-bake' },
    out: { type: 'string', default: 'public/models/v1/asteroids.glb' },
    'albedo-quality': { type: 'string', default: '160' },
    'normal-mode': { type: 'string', default: 'etc1s' },
    'normal-quality': { type: 'string', default: '255' },
    qpos: { type: 'string', default: '12' },
    qnor: { type: 'string', default: '8' },
    quv: { type: 'string', default: '12' },
  },
});

const meta = JSON.parse(readFileSync(join(a.in, 'meta.json'), 'utf8'));
const [W, H] = meta.atlas;
const raw = (name) => new Uint8Array(readFileSync(join(a.in, `${name}.rgba`)));

const albedo = await encodeKtx2({ slices: [raw('albedo')], width: W, height: H, mode: 'etc1s', quality: Number(a['albedo-quality']), srgb: true });
const normal = await encodeKtx2({
  slices: [raw('normal')], width: W, height: H, mode: a['normal-mode'], quality: Number(a['normal-quality']), srgb: false, normalMap: true,
});

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization, KHRTextureBasisu])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(join(a.in, 'rocks.glb'));

doc.createExtension(KHRTextureBasisu).setRequired(true);
const tex = (name, img) => doc.createTexture(name).setImage(img).setMimeType('image/ktx2');
const mat = doc
  .createMaterial('rock')
  .setBaseColorTexture(tex('albedo', albedo))
  .setNormalTexture(tex('normal', normal))
  .setRoughnessFactor(1)
  .setMetallicFactor(0);
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) prim.setMaterial(mat);

await doc.transform(dedup(), prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: Number(a.qpos), quantizeNormal: Number(a.qnor), quantizeTexcoord: Number(a.quv) }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });

const glb = await io.writeBinary(doc);
writeFileSync(a.out, glb);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`${a.out}: ${kb(glb.length)} (albedo ${kb(albedo.length)}, normales ${kb(normal.length)}, ${meta.rocks.length} rocas, ${meta.rocks.reduce((s, r) => s + r.tris, 0)} triángulos)`);
