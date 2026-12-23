/**
 * Exporta un documento de Inkeleon a Markdown (port de app/export.py del repo inkeleon). Recibe el HTML ya limpio
 * de clean.ts. src/lib/inkeleon/markdown.test.ts lo compara con la salida del original en Python.
 */
import { unescapeHtml } from './clean';

const MARKS: Record<string, string> = { strong: '**', em: '*', s: '~~' };
const MAX_LEVELS = 5;
const trimLines = (v: string) => v.replace(/^\n+|\n+$/g, '');
const words = (v: string) => v.split(/\s+/).filter(Boolean).join(' ');

const escape = (text: string) =>
  text.replace(/([\\`*_[\]<>|~])/g, '\\$1').replace(/^(\s*)([#+-]|\d+[.)])(?=\s)/, (_, a: string, b: string) => `${a}${b.slice(0, -1)}\\${b.at(-1)}`);

/** La misma ecuación, sin nada que la cierre antes de tiempo ni que un lector sin LaTeX tome por enlace. */
function formula(latex: string, sign: string, isCell: boolean): string {
  let v = words(latex).replaceAll('<', '\\lt ').replaceAll('>', '\\gt ').replace(/\\+$/, '');
  v = v.replace(/\\.|\$/g, (m) => (m.length > 1 ? m : '\\$')).replace(/\](?=[([:])/g, '] ').replaceAll('`', "'");
  if (isCell) v = v.replaceAll('\\|', '\\Vert ').replaceAll('|', '\\vert ');
  return v.trim() ? sign + v.trim() + sign : '';
}
const fence = (text: string, least: number) => '`'.repeat(Math.max(least, 1 + Math.max(0, ...[...text.matchAll(/`+/g)].map((m) => m[0].length))));
const quoteChar = (c: string) => encodeURIComponent(c).replace(/[!'()*]/g, (x) => '%' + x.charCodeAt(0).toString(16).toUpperCase());

class Writer {
  lines: string[] = [];
  items = new Set<number>();
  text = '';
  lists: (number | null)[] = [];
  marker = '';
  quotes = 0;
  links: string[] = [];
  table: string[][] = [];
  row: string[] | null = null;
  innerTables = 0;
  code: string | null = null;
  beforeCode = '';
  heading = '';

  start(tag: string, values: Record<string, string>): void {
    if (this.code) this.text += tag === 'br' ? '\n' : '';
    else if (tag === 'code' || (tag === 'pre' && !this.row)) {
      if (tag === 'pre') this.endBlock();
      [this.code, this.beforeCode, this.text] = [tag, this.text, ''];
    } else if (values['data-formula']) this.text += formula(values['data-formula'], values['data-display'] ? '$$' : '$', !!this.row);
    else if (MARKS[tag]) this.text += MARKS[tag];
    else if (tag === 'br') this.text += this.row ? ' ' : '\\\n';
    else if (tag === 'a') {
      if (this.text.endsWith('!')) this.text = this.text.slice(0, -1) + '\\!'; // haría del enlace una imagen
      this.links.push(values.href ?? '');
      this.text += '[';
    } else if (tag === 'img') {
      this.text += `*(image: ${escape(words(values.alt || 'no description'))})*`;
      this.endBlock();
    } else if (this.row) this.innerTables += tag === 'table' ? 1 : 0;
    else if (/^h[123]$/.test(tag)) this.heading = '#'.repeat(+tag[1]!) + ' ';
    else if (tag === 'ul' || tag === 'ol') {
      this.endBlock();
      this.lists.push(tag === 'ul' ? null : /^\d{1,9}$/.test(values.start ?? '') ? +values.start! : 1);
    } else if (tag === 'li' && this.lists.length) {
      const number = this.lists.at(-1)!;
      this.marker = number === null ? '- ' : `${number}. `;
      if (number !== null) this.lists[this.lists.length - 1] = number + 1;
    } else if (tag === 'blockquote') {
      this.endBlock();
      this.quotes += 1;
    } else if (tag === 'hr') {
      this.endBlock();
      this.lines.push(this.prefix() + '---');
    } else if (tag === 'table') {
      this.endBlock();
      this.table = [];
    } else if (tag === 'tr') this.row = [];
  }

  end(tag: string): void {
    if (this.code) {
      if (tag === this.code) this.endCode();
    } else if (MARKS[tag]) this.text += MARKS[tag];
    else if (tag === 'a' && this.links.length) this.text += `](${this.links.pop()!.replace(/[^!#-&*-;=?-Z_a-z~%]/gu, quoteChar)})`;
    else if (this.innerTables) {
      this.innerTables -= tag === 'table' ? 1 : 0;
      this.text += ' ';
    } else if (/^(p|h[123]|li)$/.test(tag)) this.endBlock();
    else if ((tag === 'ul' || tag === 'ol') && this.lists.length && !this.row) this.lists.pop();
    else if (tag === 'blockquote' && !this.row) {
      this.endBlock();
      this.quotes = Math.max(0, this.quotes - 1);
    } else if ((tag === 'td' || tag === 'th') && this.row) {
      this.row.push(words(this.text));
      this.text = this.heading = '';
    } else if (tag === 'tr' && this.row) {
      this.table.push(this.row);
      this.row = null;
    } else if (tag === 'table') this.endTable();
  }

  endCode(): void {
    const tag = this.code;
    let code = this.text;
    [this.text, this.code] = [this.beforeCode, null];
    if (tag === 'pre') {
      const f = fence(code, 3);
      this.text = `${f}\n${trimLines(code)}\n${f}`;
      this.endBlock();
    } else if (code.trim()) {
      code = words(code);
      if (this.row) code = code.replaceAll('|', '\\|');
      const space = code.includes('`') ? ' ' : '';
      const f = fence(code, 1);
      this.text += `${f}${space}${code}${space}${f}`;
    }
  }

  data(data: string): void {
    this.text += this.code ? data : !this.text ? escape(data) : escape('x' + data).slice(1);
  }

  prefix = () => '> '.repeat(Math.min(this.quotes, MAX_LEVELS));

  endBlock(): void {
    if (this.row) {
      this.text += ' '; // una celda es una sola línea
      return;
    }
    const text = this.text.trim() ? trimLines(this.text) : '';
    this.text = '';
    if (!text) return;
    const indent = '    '.repeat(Math.min(Math.max(0, this.lists.length - 1), MAX_LEVELS));
    const rest = indent + (this.lists.length ? '    ' : '');
    const first = this.marker || !this.lists.length ? indent + (this.lists.length ? this.marker : '') : rest;
    if (this.marker) this.items.add(this.lines.length);
    this.lines.push((this.heading + text).split('\n').map((line, i) => (this.prefix() + (i ? rest : first) + line).trimEnd()).join('\n'));
    this.marker = this.heading = '';
  }

  endTable(): void {
    const width = Math.max(0, ...this.table.map((row) => row.length));
    if (width) {
      const rows = this.table.map((row) => `| ${[...row, ...Array<string>(width - row.length).fill('')].join(' | ')} |`);
      rows.splice(1, 0, '|' + ' --- |'.repeat(width));
      this.lines.push(rows.map((row) => this.prefix() + row).join('\n'));
    }
    this.table = [];
  }
}

export function toMarkdown(content: string): string {
  const w = new Writer();
  for (const [, closing, tag, attributes, text] of content.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/g)) {
    if (text !== undefined) w.data(unescapeHtml(text));
    else if (closing) w.end(tag!);
    else w.start(tag!, Object.fromEntries([...attributes!.matchAll(/ ([a-z-]+)="([^"]*)"/g)].map((m) => [m[1]!, unescapeHtml(m[2]!)])));
  }
  w.row = null;
  if (w.code) w.endCode();
  w.endBlock();
  return w.lines.reduce((out, block, i) => out + (!i ? '' : w.items.has(i) && w.items.has(i - 1) ? '\n' : '\n\n') + block, '') + '\n';
}
