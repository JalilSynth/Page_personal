/**
 * Límites y lista de HTML permitido de Inkeleon (port de app/content.py del repo inkeleon, para el navegador).
 * El texto limpio siempre sale de `serialize`, con <, >, & y " escapados: por eso los demás módulos lo pueden
 * leer con expresiones regulares sin un parser.
 */
export class Problem extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}
const refuse = (message: string) => new Problem(422, message);

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_CONTENT_CHARS = 500_000;
const MAX_DEPTH = 100;
const MAX_TAGS = 30_000;
const MAX_ALT_CHARS = 500;
const MAX_CELL_SPAN = 20;
const MAX_FORMULA_CHARS = 1000;
const MAX_ALL_FORMULAS_CHARS = 20_000;
const MAX_COLUMNS = 60;
const MAX_TABLE_AREA = 20_000;

const ALLOWED_TAGS = new Set('p br strong em u s span h1 h2 h3 ul ol li blockquote code pre hr sup sub a img table thead tbody tr th td'.split(' '));
/** Su contenido tampoco es texto del documento. */
const DROPPED = new Set(['script', 'style', 'template', 'noscript', 'iframe', 'object', 'svg', 'math', 'title', 'head']);
const VOID_TAGS = new Set(['br', 'hr', 'img']);
const oneOf = (values: string) => {
  const set = new Set(values.split(' '));
  return (v: string) => (set.has(v) ? v : null);
};
type Rule = (value: string) => string | null;
const span: Rule = (v) => (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= MAX_CELL_SPAN ? v : null);
const cell: Record<string, Rule> = { colspan: span, rowspan: span };
const block: Record<string, Rule> = { 'data-align': oneOf('center right justify'), 'data-indent': oneOf('1 2 3 4 5 6'), 'data-line': oneOf('1 1.5 2') };
const sizes = ['small', 'large', 'huge', ...Array.from({ length: 65 }, (_, i) => String(i + 8))].join(' ');
/** Un enlace con esquema solo puede ser http, https o mailto (el navegador ignora espacios y controles ahí). */
const href: Rule = (v) => {
  // eslint-disable-next-line no-control-regex
  const scheme = v.replace(/[\u0000-\u0020]/g, '').match(/^([a-z][a-z0-9+.-]*):/i);
  return !scheme || /^(https?|mailto)$/i.test(scheme[1]!) ? v : null;
};
const ATTRIBUTES: Record<string, Record<string, Rule>> = {
  span: {
    'data-formula': (v) => v, 'data-font': oneOf('sans serif legible'), 'data-size': oneOf(sizes),
    'data-color': oneOf('red orange gold brown green teal sky blue indigo purple pink gray'), 'data-display': oneOf('block'),
    'data-highlight': oneOf('yellow orange pink purple blue turquoise green gray'),
  },
  a: { href }, ol: { start: (v) => v }, td: cell, th: cell, hr: { 'data-break': oneOf('page') },
  img: { 'data-image': (v) => (/^\d{1,9}$/.test(v) ? v : null), alt: (v) => v.slice(0, MAX_ALT_CHARS), 'data-width': oneOf('small medium') },
  p: block, h1: block, h2: block, h3: block,
};

const escapeText = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (v: string) => escapeText(v).replace(/"/g, '&quot;');
export const unescapeHtml = (v: string) => v.replace(/&(lt|gt|quot|amp);/g, (_, n: string) => ({ lt: '<', gt: '>', quot: '"', amp: '&' })[n]!);

function serialize(parent: Node, depth: number): string {
  if (depth > MAX_DEPTH) throw refuse('The structure of this text is too complex to save');
  let out = '';
  for (const node of parent.childNodes) {
    if (node.nodeType === 3) out += escapeText(node.nodeValue ?? '');
    if (node.nodeType !== 1) continue;
    const el = node as Element;
    let tag = el.localName;
    if (DROPPED.has(tag)) continue;
    if (/^h[456]$/.test(tag)) tag = 'h3';
    if (!ALLOWED_TAGS.has(tag)) {
      out += serialize(el, depth + 1);
      continue;
    }
    let attributes = '';
    for (const [name, rule] of Object.entries(ATTRIBUTES[tag] ?? {})) {
      const raw = el.getAttribute(name);
      const value = raw === null ? null : rule(raw);
      if (value !== null) attributes += ` ${name}="${escapeAttribute(value)}"`;
    }
    // Una imagen sin su número vino de otro lado: no habría nada que mostrar.
    if (tag === 'img' && !attributes.includes(' data-image=')) continue;
    out += `<${tag}${attributes}>`;
    if (!VOID_TAGS.has(tag)) out += `${serialize(el, depth + 1)}</${tag}>`;
  }
  return out;
}

/** Pocas celdas anchas y muchas filas cortas son poco texto, pero una tabla enorme en pantalla. */
export function checkTables(value: string): void {
  let area = 0;
  const open: { rows: number; columns: number; places: number; largest: number }[] = [];
  for (const [, closing, name, rest] of value.matchAll(/<(\/?)(table|tr|td|th)\b([^>]*)/g)) {
    if (name === 'table' && !closing) open.push({ rows: 0, columns: 0, places: 0, largest: 0 });
    const table = open.at(-1);
    if (!table || (name === 'table' && !closing)) continue;
    if (name === 'table') {
      open.pop();
      area += table.rows * table.largest;
    } else if (!closing && name === 'tr') {
      table.rows += 1;
      table.columns = table.places = 0;
    } else if (!closing) {
      const read = (key: string) => Number(rest!.match(new RegExp(`${key}="(\\d+)"`))?.[1] ?? 1);
      table.columns += read('colspan');
      table.places += read('colspan') * read('rowspan');
      table.largest = Math.max(table.largest, table.places);
      if (table.columns > MAX_COLUMNS) throw refuse(`A table can have up to ${MAX_COLUMNS} columns`);
    }
  }
  if (area > MAX_TABLE_AREA) throw refuse('The tables of this text are too large to edit here');
}

export function checkFormulas(value: string): void {
  const sizes = [...value.matchAll(/<span\b[^>]*? data-formula="([^"]*)"/g)].map((m) => unescapeHtml(m[1]!).length);
  if (sizes.some((n) => n > MAX_FORMULA_CHARS)) throw refuse('An equation can have up to 1,000 characters');
  if (sizes.reduce((a, b) => a + b, 0) > MAX_ALL_FORMULAS_CHARS) throw refuse('The equations of this document are too long together, the limit is 20,000 characters');
}

/** Solo en el navegador: usa DOMParser, que no ejecuta ni carga nada. */
export function cleanHtml(value: string): string {
  if (value.length > 2 * MAX_CONTENT_CHARS) throw refuse('The document is too long to edit here, the limit is 500,000 characters');
  if (value.split('<').length - 1 > MAX_TAGS) throw refuse('The structure of this text is too complex to save');
  const result = serialize(new DOMParser().parseFromString(value.replaceAll('\0', ''), 'text/html').body, 0);
  checkTables(result);
  checkFormulas(result);
  if (result.length > MAX_CONTENT_CHARS) throw refuse('The document is too long to edit here, the limit is 500,000 characters');
  return result;
}

export const preview = (value: string) => unescapeHtml(value.slice(0, 2000).replace(/<[^>]*>/g, ' ')).split(/\s+/).filter(Boolean).join(' ').slice(0, 120);
export const cleanTitle = (value: string) => value.replace(/[\p{Cc}\p{Zl}\p{Zp}\p{Cn}\p{Cs}\p{Co}]/gu, ' ').split(/\s+/).filter(Boolean).join(' ').slice(0, 200).trim();
