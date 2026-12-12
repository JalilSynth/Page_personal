/**
 * Empaca un GLB de solo mallas (sin texturas) para la web: cuantización (KHR_mesh_quantization) y meshopt
 * (EXT_meshopt_compression). Lo lee src/lib/glb.ts. Para modelos con texturas, ver pack.mjs.
 * Con --meshopt no solo cuantiza (lo lee src/lib/glb-mini.ts sin decodificador de meshopt, para no crecer el chunk 3D).
 * Con --no-meshopt solo cuantiza: el GLB pesa más, pero la página se ahorra el decodificador (~7.5 KB gz de JS).
 *
 *   node tools/gltf/pack-mesh.mjs --in referencias/ultraviola/v1/model.glb --out public/models/ultraviola/v1/headphones.glb
 *   node tools/gltf/pack-mesh.mjs --in referencias/academia-polar/oso-v1/model.glb --out public/models/academia-polar/v1/oso.glb --meshopt no
 */
import { mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, weld } from '@gltf-transform/functions';

const fromCli = createRequire(new URL('../../node_modules/@gltf-transform/cli/', import.meta.url));
const { MeshoptEncoder } = await import(pathToFileURL(fromCli.resolve('meshoptimizer')).href);

const { values: a } = parseArgs({
  options: {
    in: { type: 'string' },
    out: { type: 'string' },
    qpos: { type: 'string', default: '14' },
    qnor: { type: 'string', default: '10' },
    quv: { type: 'string', default: '12' },
    meshopt: { type: 'string', default: 'si' },
    'no-meshopt': { type: 'boolean', default: false },
  },
});
if (!a.in || !a.out) throw new Error('uso: --in modelo.glb --out salida.glb');

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(a.in);
await doc.transform(
  weld(),
  dedup(),
  prune(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: Number(a.qpos), quantizeNormal: Number(a.qnor), quantizeTexcoord: Number(a.quv) }),
);
if (a.meshopt !== 'no' && !a['no-meshopt']) doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
mkdirSync(dirname(a.out), { recursive: true });
await io.write(a.out, doc);
console.log(`${a.out}: ${(statSync(a.out).size / 1024).toFixed(1)} KB`);
