/**
 * Íconos del sitio a partir del logo (src/lib/logo.ts): node scripts/iconos.mjs
 * favicon.svg (navegadores), favicon.ico de 48 px (buscadores y navegadores viejos) y apple-touch-icon de 180 px.
 */
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { iconSvg } from '../src/lib/logo.ts';

const png = (size, radius) => sharp(Buffer.from(iconSvg(radius)), { density: 600 }).resize(size, size).png({ palette: true }).toBuffer();
writeFileSync('public/favicon.svg', iconSvg() + '\n');
// iOS redondea solo: la placa va cuadrada.
writeFileSync('public/apple-touch-icon.png', await png(180, 0));
// Un .ico con un solo PNG adentro.
const p = await png(48);
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(p.length, 14); head.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([head, p]));
