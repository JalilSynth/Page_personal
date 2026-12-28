/**
 * Fuentes y colores de las tarjetas OG, leídos en el build desde el proyecto (las mismas
 * Saira de @fontsource y los tokens de src/styles/tokens.css). Solo corre en Node.
 * Otras escrituras: ruso, Sofia Sans; chino y japonés, Noto Sans por tramos de Unicode (se abren solo los
 * que hacen falta); árabe e hindi, IBM Plex Sans con composición de HarfBuzz (og-shape.ts).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { create, type Font } from 'fontkitten';
import type { Lang } from '../i18n/ui';
import type { FontChain, OgColors, OgFonts } from './og-render';
import { shaper } from './og-shape';

const root = process.cwd();
const open = (path: string): Font => create(readFileSync(path)) as Font;
const font = (pkg: string, subset: string, weight: number): Font => open(join(root, 'node_modules/@fontsource', pkg, 'files', `${pkg}-${subset}-${weight}-normal.woff2`));

const FFFD = 0xfffd;
/** Tramos «U+4E00-4E8C, U+4E8F» de una regla @font-face. */
const ranges = (s: string): [number, number][] =>
  [...s.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].map((m) => [parseInt(m[1]!, 16), parseInt(m[2] ?? m[1]!, 16)]);

/** Familia de Fontsource partida en ~100 archivos por tramo de Unicode: abre cada uno solo cuando se pide una de sus letras. */
function sliced(pkg: string, weight: number): Font[] {
  const dir = join(root, 'node_modules/@fontsource', pkg);
  const css = readFileSync(join(dir, `${weight}.css`), 'utf8');
  const faces = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map((m) => ({ file: m[1]!.match(/url\(\.\/(files\/[^)]+\.woff2)\)/)![1]!, in: ranges(m[1]!.match(/unicode-range:\s*([^;]+);/)![1]!) }));
  const opened = new Map<string, Font>();
  const get = (file: string) => opened.get(file) ?? opened.set(file, open(join(dir, file))).get(file)!;
  const first = get(faces[0]!.file);
  // Una sola «fuente» que delega en el archivo del tramo: og-render.ts no se entera de la partición.
  const proxy = {
    unitsPerEm: first.unitsPerEm,
    glyphForCodePoint(cp: number) {
      const face = faces.find((f) => f.in.some(([a, b]) => cp >= a && cp <= b));
      return face ? get(face.file).glyphForCodePoint(cp) : first.glyphForCodePoint(FFFD);
    },
  };
  return [proxy as unknown as Font];
}

/**
 * Sofia Sans trae por defecto las formas búlgaras del cirílico; las rusas van en su función «locl».
 * El navegador la aplica solo con lang="ru"; aquí, sin composición, se cambia letra por letra.
 */
function russian(f: Font): Font {
  interface Gsub {
    scriptList: { tag: string; script: { langSysRecords: { tag: string; langSys: { featureIndexes: number[] } }[] } }[];
    featureList: { tag: string; feature: { lookupListIndexes: number[] } }[];
    lookupList: { get(i: number): { subTables: { coverage: { glyphs: number[] }; substitute: { get(i: number): number } }[] } };
  }
  const { GSUB, unitsPerEm } = f as unknown as { GSUB: Gsub; unitsPerEm: number };
  const map = new Map<number, number>();
  const sys = GSUB.scriptList.find((s) => s.tag === 'cyrl')!.script.langSysRecords.find((l) => l.tag === 'RUS ')!.langSys;
  for (const i of sys.featureIndexes.filter((n) => GSUB.featureList[n]!.tag === 'locl')) {
    for (const n of GSUB.featureList[i]!.feature.lookupListIndexes) {
      for (const st of GSUB.lookupList.get(n).subTables) st.coverage.glyphs.forEach((g, k) => map.set(g, st.substitute.get(k)));
    }
  }
  const raw = f as unknown as { getGlyph(id: number): ReturnType<Font['glyphForCodePoint']> };
  return {
    unitsPerEm,
    glyphForCodePoint(cp: number) {
      const g = f.glyphForCodePoint(cp);
      return map.has(g.id) ? raw.getGlyph(map.get(g.id)!) : g;
    },
  } as unknown as Font;
}

const plex = (name: 'arabic' | 'devanagari', weight: '500Medium' | '700Bold', rtl: boolean): FontChain =>
  shaper(join(root, `node_modules/@expo-google-fonts/ibm-plex-sans-${name}/${weight}/IBMPlexSans${name === 'arabic' ? 'Arabic' : 'Devanagari'}_${weight}.ttf`), rtl);

function load(lang: Lang): OgFonts {
  if (lang === 'ar') return { display: plex('arabic', '700Bold', true), body: plex('arabic', '500Medium', true) };
  if (lang === 'hi') return { display: plex('devanagari', '700Bold', false), body: plex('devanagari', '500Medium', false) };
  const display = [font('saira-condensed', 'latin', 700), font('saira-condensed', 'latin-ext', 700)];
  const body = [font('saira', 'latin', 500), font('saira', 'latin-ext', 500)];
  if (lang === 'ru') return { display: [font('sofia-sans-condensed', 'latin', 700), russian(font('sofia-sans-condensed', 'cyrillic', 700)), ...display], body: [font('sofia-sans', 'latin', 500), russian(font('sofia-sans', 'cyrillic', 500)), ...body] };
  if (lang === 'zh' || lang === 'ja') {
    const pkg = lang === 'zh' ? 'noto-sans-sc' : 'noto-sans-jp';
    return { display: [...display, ...sliced(pkg, 700)], body: [...body, ...sliced(pkg, 500)] };
  }
  return { display, body };
}

const fonts: Partial<Record<Lang, OgFonts>> = {};
let base: { colors: OgColors; scene: string } | null = null;

export function ogAssets(lang: Lang = 'en'): { fonts: OgFonts; colors: OgColors; scene: string } {
  if (!base) {
    const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
    const tok = (name: string) => tokens.match(new RegExp(`--${name}:\\s*([^;]+);`))![1]!.trim();
    base = {
      colors: { bg: tok('color-bg'), text: tok('color-text'), text2: tok('color-text-2'), line: tok('color-line'), primary: tok('color-primary'), accent: tok('color-accent'), sun: tok('scene-sun') },
      // Foto de la escena del hero (scripts/hero-still.mjs), fondo de todas las tarjetas.
      scene: `data:image/jpeg;base64,${readFileSync(join(root, 'src/assets/og-scene.jpg')).toString('base64')}`,
    };
  }
  return { fonts: (fonts[lang] ??= load(lang)), ...base };
}
