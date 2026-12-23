/** Los botones de /demos/inkeleon: provocar un choque de verdad entre Ana y Ben, y volver a empezar. */
import type { Editor } from '@tiptap/core';
import { open, reset } from '../lib/inkeleon/store';

const root = document.querySelector<HTMLElement>('[data-inkeleon]')!;
const says = JSON.parse(root.dataset.says!) as Record<'running' | 'conflict' | 'solve' | 'failed' | 'restarted' | 'noStore' | 'lineAna' | 'lineBen', string>;
const say = (text: string) => void (root.querySelector('[data-say]')!.textContent = text);
const frame = (who: string) => root.querySelector<HTMLIFrameElement>(`[data-pane="${who}"] iframe`)!;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const HOME = '#/document/1';

function show(who: string): void {
  root.dataset.shown = who;
  for (const b of root.querySelectorAll<HTMLElement>('[data-show]')) b.setAttribute('aria-pressed', String(b.dataset.show === who));
}
root.querySelector('.pick')!.addEventListener('click', (e) => {
  const who = (e.target as Element).closest<HTMLElement>('[data-show]')?.dataset.show;
  if (who) show(who);
});

async function until<T>(read: () => T | null | undefined | false, ms = 6000): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) {
    const value = read();
    if (value) return value;
  }
  throw new Error('timeout');
}

/** Tiptap deja su editor en el elemento donde se escribe. */
const editorOf = (who: string): Editor | null => {
  const doc = frame(who).contentDocument;
  if (!doc || doc.getElementById('view-document')?.hidden !== false) return null;
  const editor = doc.querySelector<HTMLElement & { editor?: Editor }>('#editor [contenteditable="true"]')?.editor;
  return editor && !editor.isDestroyed ? editor : null;
};
const hasConflict = (who: string) => frame(who).contentDocument?.getElementById('conflict')?.hidden === false;

async function clash(): Promise<void> {
  if (hasConflict('ana') || hasConflict('ben')) return say(says.solve);
  say(says.running);
  for (const who of ['ana', 'ben']) {
    const { location } = frame(who).contentWindow!;
    if (location.hash !== HOME) {
      location.hash = HOME;
      await wait(800);
    }
  }
  await Promise.all([until(() => editorOf('ana')), until(() => editorOf('ben'))]);
  // Los dos parten del mismo texto: al recibir el foco, cada marco pide la última versión.
  for (const who of ['ana', 'ben']) frame(who).contentWindow!.dispatchEvent(new Event('focus'));
  await wait(500);
  const ana = editorOf('ana')!;
  const first = ana.state.doc.firstChild!;
  if (!first.isTextblock || ana.state.doc.childCount < 2) throw new Error('document');
  ana.commands.insertContentAt(first.nodeSize - 1, { type: 'text', text: says.lineAna });
  await wait(250); // Ana guarda primero
  const ben = editorOf('ben')!;
  const { doc } = ben.state;
  const last = doc.lastChild!;
  if (last.type.name === 'paragraph') ben.commands.insertContentAt(doc.content.size - 1, { type: 'text', text: (last.childCount ? ' ' : '') + says.lineBen });
  else ben.commands.insertContentAt(doc.content.size, { type: 'paragraph', content: [{ type: 'text', text: says.lineBen }] });
  await until(() => hasConflict('ben'));
  show('ben');
  say(says.conflict);
}

async function restart(): Promise<void> {
  await reset();
  for (const who of ['ana', 'ben']) {
    const w = frame(who).contentWindow!;
    w.history.replaceState(null, '', HOME);
    w.location.reload();
  }
  show('ana');
  say(says.restarted);
}

let busy = false;
function on(name: string, action: () => Promise<void>): void {
  root.querySelector(`[data-${name}] button`)!.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    await action().catch(() => say(says.failed));
    busy = false;
  });
}
on('both', clash);
on('reset', restart);

open().then((db) => db.close(), () => say(says.noStore));
