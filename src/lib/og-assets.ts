/**
 * Fuentes y colores de las tarjetas OG, leídos en el build desde el proyecto (las mismas
 * Saira de @fontsource y los tokens de src/styles/tokens.css). Solo corre en Node.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { create, type Font } from 'fontkitten';
import type { OgColors, OgFonts } from './og-render';

const root = process.cwd();
const font = (pkg: string, subset: string, weight: number): Font =>
  create(readFileSync(join(root, 'node_modules/@fontsource', pkg, 'files', `${pkg}-${subset}-${weight}-normal.woff2`))) as Font;

let cache: { fonts: OgFonts; colors: OgColors; scene: string } | null = null;

export function ogAssets(): { fonts: OgFonts; colors: OgColors; scene: string } {
  if (cache) return cache;
  const fonts: OgFonts = {
    display: [font('saira-condensed', 'latin', 700), font('saira-condensed', 'latin-ext', 700)],
    body: [font('saira', 'latin', 500), font('saira', 'latin-ext', 500)],
  };
  const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
  const tok = (name: string) => tokens.match(new RegExp(`--${name}:\\s*([^;]+);`))![1]!.trim();
  const colors: OgColors = { bg: tok('color-bg'), text: tok('color-text'), text2: tok('color-text-2'), line: tok('color-line'), primary: tok('color-primary'), accent: tok('color-accent'), sun: tok('scene-sun') };
  // Foto de la escena del hero (scripts/hero-still.mjs), fondo de todas las tarjetas.
  const scene = `data:image/jpeg;base64,${readFileSync(join(root, 'src/assets/og-scene.jpg')).toString('base64')}`;
  cache = { fonts, colors, scene };
  return cache;
}
