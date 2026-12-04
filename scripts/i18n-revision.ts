/**
 * Genera docs/i18n/revision.md: las 15 frases más visibles por idioma (original en/es + traducción)
 * para revisión humana. Uso: npx jiti scripts/i18n-revision.ts
 */
import { writeFileSync } from 'node:fs';
import { ui, type UIKey } from '../src/i18n/ui';

const KEYS: Array<[UIKey, string]> = [
  ['home.subtitle', 'Inicio · subtítulo'],
  ['home.lead', 'Inicio · descripción principal'],
  ['meta.title', 'Título del sitio (pestaña, buscadores)'],
  ['meta.description', 'Meta description'],
  ['home.open', 'Inicio · disponibilidad'],
  ['home.cta.projects', 'Inicio · botón 1'],
  ['home.cta.contact', 'Inicio · botón 2'],
  ['about.roles', 'Sobre mí · roles'],
  ['about.intro', 'Sobre mí · datos (quién, dónde, formación; lo leen buscadores y LLMs)'],
  ['about.lead', 'Sobre mí · entrada'],
  ['services.lead', 'Servicios · entrada'],
  ['services.vat', 'Servicios · nota de IVA'],
  ['services.cta.body', 'Servicios · llamada a la acción'],
  ['contact.lead', 'Contacto · entrada'],
  ['contact.privacy', 'Contacto · aviso de privacidad'],
  ['404.body', '404'],
];
const NAMES = { pt: 'Português (pt-BR)', fr: 'Français (fr-FR)', de: 'Deutsch (de-DE)' } as const;
const NAV: UIKey[] = ['nav.home', 'nav.about', 'nav.projects', 'nav.services', 'nav.samples', 'nav.now', 'nav.contact'];

let md = `# Revisión humana de las traducciones\n\nGenerado con \`npx jiti scripts/i18n-revision.ts\`. Son las 16 frases más visibles por idioma, con el original en inglés y en español. Glosario y tono: [glosario.md](glosario.md). Para corregir una frase, edita \`src/i18n/locales/<idioma>.ts\` y vuelve a generar este archivo.\n\n> **Pendiente (2026-12-04):** revisión nativa de **pt-BR** y **fr-FR** cuando se consiga quien la haga. El sitio ya está en línea con estas traducciones (aprobadas por Jalil en vista previa); el alemán lo revisa Jalil.\n`;
for (const lang of ['de', 'pt', 'fr'] as const) {
  md += `\n## ${NAMES[lang]}${lang === 'de' ? ' — revisa Jalil' : ''}\n\nMenú: ${NAV.map((k) => ui[lang][k]).join(' · ')}\n\n`;
  KEYS.forEach(([k, label], i) => {
    md += `${i + 1}. **${label}** (\`${k}\`)\n   - en: ${ui.en[k]}\n   - es: ${ui.es[k]}\n   - **${lang}: ${ui[lang][k]}**\n`;
  });
}
writeFileSync('docs/i18n/revision.md', md.replace(/ /g, ' '));
console.log('ok docs/i18n/revision.md');
