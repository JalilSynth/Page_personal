/**
 * Íconos del sitio a partir del logo (src/lib/logo.ts): node scripts/iconos.mjs
 * favicon.svg (navegadores), favicon.ico de 16, 32 y 48 px (buscadores y navegadores viejos) y apple-touch-icon de 180 px.
 * Si cambian, sube el `?v=` de los enlaces en src/layouts/: los navegadores guardan el ícono por su dirección.
 */
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { homeSvg, tabSvg } from '../src/lib/logo.ts';

const png = (svg, size) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();
writeFileSync('public/favicon.svg', tabSvg() + '\n');
writeFileSync('public/apple-touch-icon.png', await png(homeSvg(), 180));
// Un .ico con un PNG por medida.
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((s) => png(tabSvg(), s)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12);
  at += pngs[i].length;
});
writeFileSync('public/favicon.ico', Buffer.concat([head, ...pngs]));
