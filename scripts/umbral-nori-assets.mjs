// Recortes reales de Umbral Nori → WebP del sitio + manifiesto. 0 créditos: solo procesa lo que ya existe.
//
// Uso (desde la raíz): node scripts/umbral-nori-assets.mjs [--dry-run]
//
// Entrada: referencias/umbral-nori/recortes/<id-del-platillo>/<nombre>.png (git-ignorado)
//   <nombre> = «full» (el platillo armado, para hero y carrusel) o «<k>-<tipo>» por capa, de arriba abajo
//   (p. ej. 0-topping-fish, 1-sauce, …). La lista exacta por platillo: expectedAssetNames() en
//   src/lib/umbral-nori-art.ts, o este script con --dry-run.
//   Cada recorte: cuadrado, con alfa, alineado al viewBox 400×400 en su posición ARMADA.
// Salida: public/samples/umbral-nori/v1/<id>/<nombre>.webp (800 px, q80) y src/data/umbral-nori-assets.json.
// Lo que falte sigue dibujándose por código. Si se rehace un recorte, sube la carpeta a v2 (caché inmutable).
import { readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const SRC = 'referencias/umbral-nori/recortes';
const VER = 'v1';
const OUT = `public/samples/umbral-nori/${VER}`;
const MANIFEST = 'src/data/umbral-nori-assets.json';
const dry = process.argv.includes('--dry-run');
const NAME = /^(full|\d+-[a-z]+(?:-[a-z]+)*)$/;

const manifest = { base: `/samples/umbral-nori/${VER}`, dishes: {} };
const problems = [];
if (!existsSync(SRC)) {
  console.log(`No hay recortes en ${SRC}: el manifiesto queda vacío (ilustraciones por código).`);
} else {
  for (const id of readdirSync(SRC).filter((f) => statSync(join(SRC, f)).isDirectory()).sort()) {
    const entry = {};
    for (const file of readdirSync(join(SRC, id)).filter((f) => f.endsWith('.png')).sort()) {
      const name = file.slice(0, -4);
      if (!NAME.test(name)) { problems.push(`${id}/${file}: nombre no válido`); continue; }
      const meta = await sharp(join(SRC, id, file)).metadata();
      if (meta.width !== meta.height) { problems.push(`${id}/${file}: no es cuadrado (${meta.width}×${meta.height})`); continue; }
      if (!meta.hasAlpha) { problems.push(`${id}/${file}: sin alfa`); continue; }
      // caché inmutable: un WebP ya publicado no se reescribe (para rehacerlo, sube VER a v2)
      if (!dry && !existsSync(join(OUT, id, `${name}.webp`))) {
        mkdirSync(join(OUT, id), { recursive: true });
        await sharp(join(SRC, id, file)).resize(800, 800).webp({ quality: 80, alphaQuality: 90 }).toFile(join(OUT, id, `${name}.webp`));
      }
      if (name === 'full') entry.full = true;
      else (entry.layers ??= []).push(name);
    }
    if (entry.full || entry.layers) manifest.dishes[id] = entry;
  }
}
for (const p of problems) console.warn('  ✗', p);
console.log(JSON.stringify(manifest, null, 2));
if (!dry) writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
if (problems.length) process.exitCode = 1;
