/**
 * Archivos .txt, .md y .docx a HTML, en el navegador. Se carga solo al importar (mammoth pesa).
 * El resultado siempre pasa después por cleanHtml.
 */
import MarkdownIt from 'markdown-it';
import { MAX_FILE_BYTES, Problem } from './clean';
import { inflatesWithin } from './zip';

/** Un .docx es un ZIP: 150 KB pueden inflarse a 100 MB y tumbar la pestaña. */
const MAX_DOCX_BYTES = 8 * 1024 * 1024;
const MAX_MARKDOWN_CHARS = 200_000;
const refuse = (message: string) => new Problem(422, message);

const markdown = new MarkdownIt('commonmark', { html: false }).enable(['table', 'strikethrough']);
markdown.renderer.rules.softbreak = () => ' ';
markdown.renderer.rules.image = () => '';

function decode(data: ArrayBuffer): string {
  const [a, b] = new Uint8Array(data);
  const utf16 = a === 0xff && b === 0xfe ? 'utf-16le' : a === 0xfe && b === 0xff ? 'utf-16be' : null;
  let text: string;
  try {
    text = new TextDecoder(utf16 ?? 'utf-8', { fatal: !utf16 }).decode(data);
  } catch {
    text = new TextDecoder('windows-1252').decode(data); // editores viejos de Windows
  }
  if (text.includes('\0')) throw refuse('This does not look like a text file');
  return text.replace(/\r\n?/g, '\n');
}

export function markdownToHtml(text: string): string {
  if (text.length > MAX_MARKDOWN_CHARS) throw refuse('This Markdown file is too long to import, the limit is 200,000 characters');
  return markdown.render(text).replace(/\n(?=<\/?(?:ul|ol|li|p|h[1-6]|blockquote|table|thead|tbody|tr|t[hd]|hr|pre)\b)/g, '').trim();
}

export function textToHtml(text: string): string {
  const escape = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text.replace(/^\n+|\n+$/g, '').split(/\n\s*\n/).map((p) => `<p>${escape(p).replaceAll('\n', '<br>')}</p>`).join('');
}

export async function fileToHtml(file: File): Promise<string> {
  const extension = file.name.toLowerCase().match(/\.[^.]*$/)?.[0];
  if (extension !== '.txt' && extension !== '.md' && extension !== '.docx') throw refuse('Unsupported file type. Use .txt, .md or .docx');
  if (file.size > MAX_FILE_BYTES) throw refuse('The file is larger than 2 MB');
  if (!file.size) throw refuse('The file is empty');
  const data = await file.arrayBuffer();
  if (extension !== '.docx') return extension === '.md' ? markdownToHtml(decode(data)) : textToHtml(decode(data));
  const fits = await inflatesWithin(data, MAX_DOCX_BYTES).catch(() => {
    throw refuse('This .docx file is damaged or is not a Word document');
  });
  if (!fits) throw refuse('This .docx file is too large once unpacked, the limit is 8 MB');
  const { default: mammoth } = await import('mammoth/mammoth.browser.min.js');
  try {
    const options = { styleMap: ['u => u'], convertImage: mammoth.images.imgElement(async () => ({ src: '' })) };
    return (await mammoth.convertToHtml({ arrayBuffer: data }, options)).value;
  } catch {
    throw refuse('This .docx file is damaged or is not a Word document');
  }
}
