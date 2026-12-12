/**
 * Empaque web del osito de Academia Polar (después de tools/blender/academia-polar-oso.py):
 * - texturas de pelo PNG → WebP (albedo y mapa de normales, 512 px, repetibles);
 * - póster PNG (fondo transparente) → AVIF y WebP de 400 y 600 px de ancho (5:6), con la sombra de contacto debajo:
 *   la misma elipse difusa que pinta la escena 3D (polar-comun.ts), proyectada con la misma cámara.
 *
 *   node tools/blender/academia-polar-oso.mjs --in referencias/academia-polar/oso-v1
 */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({ options: { in: { type: 'string', default: 'referencias/academia-polar/oso-v1' } } });
const MODELOS = 'public/models/academia-polar/v1';
const POSTERS = 'public/samples/academia-polar/v1';
mkdirSync(MODELOS, { recursive: true });
mkdirSync(POSTERS, { recursive: true });
const kb = (f) => `${(statSync(f).size / 1024).toFixed(1)} KB`;

await sharp(join(a.in, 'pelo.png')).webp({ quality: 80, effort: 6 }).toFile(join(MODELOS, 'pelo.webp'));
await sharp(join(a.in, 'pelo-n.png')).webp({ quality: 88, effort: 6 }).toFile(join(MODELOS, 'pelo-n.webp'));
console.log(`pelo.webp ${kb(join(MODELOS, 'pelo.webp'))}, pelo-n.webp ${kb(join(MODELOS, 'pelo-n.webp'))}`);

// Cámara = CAMARA de src/lib/academia-polar-oso.ts; sombra = sombraContacto(2.5, 1.7, 0.38) en y = 0.
const CAM = { pos: [0, 1.38, 6.4], target: [0, 1.22, 0], fov: 28 };
const proyectar = (p, w, h) => {
  const sub = (u, v) => u.map((x, i) => x - v[i]);
  const norm = (u) => { const l = Math.hypot(...u); return u.map((x) => x / l); };
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
  const f = norm(sub(CAM.target, CAM.pos)), r = norm(cross(f, [0, 1, 0])), up = cross(r, f), v = sub(p, CAM.pos);
  const z = dot(v, f), t = Math.tan((CAM.fov * Math.PI) / 360);
  return [((dot(v, r) / (z * t * (w / h)) + 1) / 2) * w, ((1 - dot(v, up) / (z * t)) / 2) * h];
};

const fuente = sharp(join(a.in, 'poster.png'));
const { width: W, height: H } = await fuente.metadata();
const [cx, cy] = proyectar([0, 0, 0], W, H);
const [x1] = proyectar([1.25, 0, 0], W, H);
const [, yf] = proyectar([0, 0, 0.85], W, H);
const [, yb] = proyectar([0, 0, -0.85], W, H);
const rx = x1 - cx, ry = (yf - yb) / 2;
const sombra = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="g"><stop offset="0" stop-color="#1a1446" stop-opacity="0.38"/><stop offset="0.4" stop-color="#1a1446" stop-opacity="0.23"/><stop offset="1" stop-color="#1a1446" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${(yf + yb) / 2}" rx="${rx}" ry="${ry}" fill="url(#g)"/></svg>`);
const compuesto = await sharp(sombra).composite([{ input: await fuente.png().toBuffer() }]).png().toBuffer();

for (const w of [400, 600]) {
  const img = sharp(compuesto).resize(w, Math.round(w * 1.2));
  const avif = join(POSTERS, `oso-${w}.avif`), webp = join(POSTERS, `oso-${w}.webp`);
  await img.clone().avif({ quality: 52, effort: 6 }).toFile(avif);
  await img.clone().webp({ quality: 78, alphaQuality: 85, effort: 6 }).toFile(webp);
  console.log(`oso-${w}: avif ${kb(avif)}, webp ${kb(webp)}`);
}
