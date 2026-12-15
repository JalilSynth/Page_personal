/**
 * Recursos de «Inmuebles dinámicos» (ficha /services/inmuebles-dinamicos y demo /demos/inmuebles-dinamicos)
 * a partir de la salida del prototipo (carpeta `salida_swiss`, que no se modifica):
 * La carpeta lleva versión (caché inmutable en public/_headers): si el modelo cambia, se sube la versión
 * (VERSION abajo, INMUEBLES_ASSETS en src/i18n/inmuebles.ts y public/_headers) y se borra la anterior.
 *
 *   - public/inmuebles/v2/modelo.glb       el GLB de Blender, con geometría comprimida (meshopt) y texturas WebP;
 *   - public/inmuebles/v2/recorrido.json   habitaciones, luces, puertas, pantallas y exterior (copia tal cual);
 *   - public/inmuebles/v2/cielo.jpg        cielo de día (Poly Haven, CC0), de prototipo/assets/cielo/;
 *   - public/inmuebles/v2/lightmaps/*.jpg  luz horneada (recomprimida con mozjpeg, mismas dimensiones);
 *   - src/assets/inmuebles/sala-comedor.png  render para el póster (Astro saca AVIF/WebP en el build);
 *   - public/og/inmuebles-dinamicos.png    tarjeta para redes 1200×630 (render de la fachada).
 *
 *   node scripts/inmuebles-assets.mjs --src "D:/Inmuebles dinamicos/prototipo/salida_swiss"
 *
 * Qué se comprime y qué no (para no tocar el comportamiento del visor):
 *   - Sin cuantizar posiciones ni UV: cuantizar posiciones mueve el origen de los nodos (las puertas giran en
 *     su bisagra) y cuantizar UV fuera de [0, 1] mete KHR_texture_transform, que el lightmap (UV propia) no lleva.
 *   - Normales cuantizadas a enteros con signo (KHR_mesh_quantization): no cambia nodos ni UV.
 *   - Sin dedup/prune/weld: los nombres de nodos y mallas que lee el visor (Puerta_N, Muros, Lampara_mesa_N…)
 *     quedan idénticos.
 *   - Texturas JPEG → WebP calidad 90, mismas dimensiones (1024 px).
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder, textureCompress } from '@gltf-transform/functions';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fromCli = createRequire(new URL('../node_modules/@gltf-transform/cli/', import.meta.url));
const { MeshoptEncoder } = await import(pathToFileURL(fromCli.resolve('meshoptimizer')).href);

const { values: a } = parseArgs({ options: { src: { type: 'string', default: 'D:/Inmuebles dinamicos/prototipo/salida_swiss' } } });
const src = a.src;
const VERSION = 'v2';
const out = join(root, 'public/inmuebles', VERSION);
mkdirSync(join(out, 'lightmaps'), { recursive: true });
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const report = [];

// --- GLB ---
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const glbIn = join(src, 'modelo.glb');
const doc = await io.read(glbIn);
await doc.transform(
  reorder({ encoder: MeshoptEncoder }),
  quantize({ pattern: /^NORMAL$/, quantizeNormal: 10 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 90 }),
);
// Normales enteras normalizadas: el GLB debe declarar KHR_mesh_quantization.
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const glb = await io.writeBinary(doc);
writeFileSync(join(out, 'modelo.glb'), glb);
report.push(['modelo.glb', statSync(glbIn).size, glb.length]);

// --- recorrido.json ---
copyFileSync(join(src, 'recorrido.json'), join(out, 'recorrido.json'));
report.push(['recorrido.json', statSync(join(src, 'recorrido.json')).size, statSync(join(out, 'recorrido.json')).size]);

// --- cielo (fondo de día del exterior): mozjpeg, mismas dimensiones ---
const cielo = join(src, '../assets/cielo/cielo.jpg');
{
  const inBuf = readFileSync(cielo);
  const re = await sharp(inBuf).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const best = re.length < inBuf.length * 0.95 ? re : inBuf;
  writeFileSync(join(out, 'cielo.jpg'), best);
  report.push(['cielo.jpg', inBuf.length, best.length]);
}

// --- lightmaps: mozjpeg; si no gana al menos 5 %, se copia el original ---
for (const f of readdirSync(join(src, 'lightmaps')).filter((f) => f.endsWith('.jpg'))) {
  const inBuf = readFileSync(join(src, 'lightmaps', f));
  const re = await sharp(inBuf).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
  const best = re.length < inBuf.length * 0.95 ? re : inBuf;
  writeFileSync(join(out, 'lightmaps', f), best);
  report.push([`lightmaps/${f}`, inBuf.length, best.length]);
}

// --- póster (PNG original; Astro genera AVIF/WebP) ---
const render = readdirSync(src).find((f) => /^render_01_.*\.png$/.test(f));
if (!render) throw new Error('falta render_01_*.png');
mkdirSync(join(root, 'src/assets/inmuebles'), { recursive: true });
copyFileSync(join(src, render), join(root, 'src/assets/inmuebles/sala-comedor.png'));

// --- tarjeta para redes: el render recortado a 1200×630 con una franja y el nombre del sitio ---
const band = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#070b12" stop-opacity="0"/><stop offset="1" stop-color="#070b12" stop-opacity="0.85"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <text x="64" y="560" font-family="Segoe UI, Arial, sans-serif" font-size="64" font-weight="700" fill="#ffffff">Inmuebles dinámicos</text>
  <text x="64" y="600" font-family="Consolas, monospace" font-size="24" fill="#d7dee8" letter-spacing="2">DXF → BLENDER → 3D · mrjalil.com</text>
</svg>`);
mkdirSync(join(root, 'public/og'), { recursive: true });
// La fachada (si existe) vende mejor el exterior; si no, la sala. PNG con paleta: ~5 veces más ligero.
const fachada = readdirSync(src).find((f) => /^render_00_Fachada\.png$/.test(f)) ?? render;
await sharp(join(src, fachada)).resize(1200, 630, { fit: 'cover', position: 'centre' }).composite([{ input: band }]).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(join(root, 'public/og/inmuebles-dinamicos.png'));

let tin = 0, tout = 0;
for (const [name, i, o] of report) {
  tin += i; tout += o;
  console.log(`${name.padEnd(28)} ${kb(i).padStart(10)} → ${kb(o).padStart(10)}`);
}
console.log(`${'total'.padEnd(28)} ${kb(tin).padStart(10)} → ${kb(tout).padStart(10)}`);
