/**
 * /llms.txt y /llms-full.txt (https://llmstxt.org): quién es Jalil y dónde está cada cosa,
 * en texto plano para modelos de lenguaje. Se arma en el build con los mismos textos del
 * sitio (en/es), así que no se desfasa de las páginas. Plan: docs/plans/2026-12-04-seo-persona.md.
 */
import { ui } from '../i18n/ui';
import { href } from '../i18n/utils';
import { links } from './site';
import { ORIGIN } from './jsonld';

type L = 'en' | 'es';
const LS: L[] = ['en', 'es'];
const url = (lang: L, path: string) => `${ORIGIN}${href(lang, path)}`;

export interface LlmsProject { title: string | Record<L, string>; tagline: Record<L, string>; results?: Record<L, string> | undefined; stack: string[]; links: { kind: string; url: string }[] }
export interface LlmsService { slug: string; title: Record<L, string>; tagline: Record<L, string> }

const profiles = () =>
  [
    links.linkedin && `- [LinkedIn](${links.linkedin})`,
    `- [GitHub](${links.github})`,
    links.youtube && `- [YouTube · @MRJalilSynth](${links.youtube})`,
    links.instagram && `- [Instagram · @mrjalilsynth](${links.instagram})`,
    links.tiktok && `- [TikTok · @mrjalilsynth](${links.tiktok})`,
    links.jaltus && `- [YouTube · Jaltus](${links.jaltus})`,
    links.workana && `- [Workana](${links.workana})`,
  ].filter(Boolean) as string[];

const pages = (lang: L) => {
  const t = ui[lang];
  const head = lang === 'en' ? '## Pages (English)' : '## Páginas (español)';
  return [
    head,
    `- [${t['about.title']}](${url(lang, '/about')}): ${t['about.roles']}`,
    `- [${t['quantum.title']}](${url(lang, '/quantum-ai')}): ${t['quantum.lead']}`,
    `- [${t['activities.title']}](${url(lang, '/activities')}): ${t['activities.lead']}`,
    `- [${t['projects.title']}](${url(lang, '/projects')}): ${t['projects.lead']}`,
    `- [${t['services.title']}](${url(lang, '/services')}): ${t['services.lead']}`,
    `- [${t['contact.title']}](${url(lang, '/contact')}): ${t['contact.lead']}`,
  ];
};

const header = () => [
  '# Jalil Muñoz Robles (mrjalil)',
  '',
  `> ${ui.en['meta.description']}`,
  '',
  ui.en['about.intro'],
  '',
  ui.es['about.intro'],
  '',
  `Also known as: Jalil, mrjalil, Jalil Muñoz, Mr Jalil. Website: ${ORIGIN}/ (English, Español, Português, Français, Deutsch, 中文, 日本語, العربية, हिन्दी, Indonesia, Русский).`,
];

/** /llms.txt: breve. */
export function llmsTxt(): string {
  return [
    ...header(),
    '',
    ...pages('en'),
    '',
    ...pages('es'),
    '',
    '## Profiles',
    ...profiles(),
    '',
    '## Optional',
    `- [Full text for LLMs](${ORIGIN}/llms-full.txt): experience, education, languages, projects and services in English and Spanish.`,
    '',
  ].join('\n');
}

/** /llms-full.txt: el contenido de Sobre mí, proyectos y servicios en en/es. */
export function llmsFullTxt(projects: LlmsProject[], services: LlmsService[]): string {
  const out = [...header(), ''];
  for (const lang of LS) {
    const t = ui[lang];
    out.push(
      lang === 'en' ? '## English' : '## Español',
      '',
      `### ${t['about.title']} (${url(lang, '/about')})`,
      t['about.roles'],
      '',
      t['about.lead'],
      '',
      `${t['about.experience']}: ${t['about.experience.body']}`,
      '',
      `${t['about.education']}: ${t['about.education.body']}`,
      '',
      `${t['about.languages']}: ${t['about.languages.body']}`,
      '',
      `### ${t['projects.title']} (${url(lang, '/projects')})`,
      ...projects.map((p) => {
        const more = p.links.map((l) => l.url).join(', ');
        return `- ${typeof p.title === 'string' ? p.title : p.title[lang]}: ${p.tagline[lang]}${p.results ? ` ${p.results[lang]}` : ''} Stack: ${p.stack.join(', ')}.${more ? ` Links: ${more}` : ''}`;
      }),
      '',
      `### ${t['services.title']} (${url(lang, '/services')})`,
      ...services.map((s) => `- [${s.title[lang]}](${url(lang, `/services/${s.slug}`)}): ${s.tagline[lang]}`),
      '',
      `### ${t['contact.title']}`,
      `${t['contact.lead']} ${url(lang, '/contact')}`,
      '',
    );
  }
  out.push('## Profiles', ...profiles(), '');
  return out.join('\n');
}
