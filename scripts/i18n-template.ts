/**
 * Genera src/i18n/locales/<lang>.ts con el texto en inglés como plantilla para traducir.
 * Uso: npx jiti scripts/i18n-template.ts pt   (solo si el archivo es el provisional; no pisa traducciones)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { ui } from '../src/i18n/ui';
import { shell, kpi, fc } from '../src/i18n/demos';
import { anatomy, geo, samplesIndex, sampleBar } from '../src/i18n/components';
import { samples } from '../src/lib/samples';

const lang = process.argv[2] ?? '';
if (!['pt', 'fr', 'de'].includes(lang)) throw new Error('idioma: pt | fr | de');
const file = `src/i18n/locales/${lang}.ts`;
if (!readFileSync(file, 'utf8').includes('Provisional')) throw new Error(`${file} ya tiene traducción; no se pisa`);

const FN = '__FN__';
const { alt: _alt, ...si } = samplesIndex.en;
const bundle = {
  ui: ui.en,
  shell: shell.en,
  kpi: kpi.en,
  fc: fc.en,
  anatomy: anatomy.en,
  geo: geo.en,
  samplesIndex: { ...si, alt: FN },
  sampleBar: sampleBar.en,
  pricing: { per: { month: '/mo', appointment: ' per attended appointment' }, or: 'or', quote: 'Quote', quoteFrom: 'Quote · from' },
  samples: Object.fromEntries(samples.map((s) => [s.slug, { sector: s.sector.en, blurb: s.blurb.en, tags: s.tags.en }])),
};
const body = JSON.stringify(bundle, null, 2).replace(`"${FN}"`, '(n: string) => `Screenshot of the ${n} home page`');
writeFileSync(
  file,
  `/**\n * Textos en ${lang}. Plantilla generada desde el inglés: traducir cada valor siguiendo docs/i18n/glosario.md.\n * Las claves no se tocan. El tipo LocaleBundle hace fallar el build si falta alguna.\n */\nimport type { LocaleBundle } from '../bundle';\n\nexport const ${lang}: LocaleBundle = ${body};\n`,
);
console.log('ok', file);
