/**
 * El servidor de Inkeleon dentro del navegador: las mismas rutas y reglas que app/routes.py, app/access.py y
 * app/history.py del repo inkeleon, sobre un estado en memoria. `handle` es síncrona y no toca nada fuera del
 * estado que recibe: src/scripts/inkeleon-local.ts la corre dentro de una transacción de IndexedDB, así que de dos
 * guardados simultáneos (dos marcos o dos pestañas) solo gana uno, igual que con el UPDATE … WHERE version del original.
 */
import { Problem, cleanTitle, preview } from './clean';
import { toMarkdown } from './markdown';
import seed from './seed.json';

export interface Doc { id: number; owner_id: number; title: string; content: string; version: number; updated_at: string; updated_by: number }
interface Share { document_id: number; user_id: number; can_edit: boolean; since: number }
interface Version { id: number; document_id: number; version: number; content: string; saved_by: number; saved_at: string; open_until: number }
interface Comment { id: number; document_id: number; user_id: number; version: number; quote: string; text: string; created_at: string; resolved_by: number | null }
interface Template { id: number; owner_id: number; title: string; content: string }
interface Image { id: number; document_id: number; added_by: number }
export interface State { next: number; documents: Doc[]; shares: Share[]; versions: Version[]; comments: Comment[]; templates: Template[]; images: Image[] }
/** Quién tiene abierto cada documento: «documento:persona» → última vez que preguntó. Va aparte porque cambia cada 5 s. */
export type Here = Record<string, number>;

export interface Call {
  method: string;
  path: string;
  user: number | null;
  /** Con `content` ya limpio (cleanHtml) y los archivos ya convertidos a { title, content }. */
  body?: Record<string, unknown> | undefined;
}
export interface Answer {
  status: number;
  json?: unknown;
  text?: string;
  /** Imagen que hay que leer del almacén de imágenes. */
  image?: number;
  /** Cambios en el almacén de imágenes; van en la misma transacción. */
  store?: number;
  copies?: [from: number, to: number][];
  remove?: number[];
}

export const USERS = [{ id: 1, name: 'Ana Torres' }, { id: 2, name: 'Ben Carter' }, { id: 3, name: 'Chloe Park' }];
const SAMPLES: Record<string, { title: string; about: string; content: string }> = seed.samples;
const MAX_DOCUMENTS = 200;
const MAX_COMMENTS = 200;
const MAX_TEMPLATES = 20;
const MAX_IMAGES = 20;
const KEEP_NEWEST = 5;
const MAX_ALL_IMAGES = 100;
const MAX_VERSIONS = 30;
const MAX_VERSION_CHARS = 1_000_000;
const HERE_MS = 15_000;
const JOIN_MS = 5 * 60_000;

export function initialState(now: number): State {
  const document = { id: 1, owner_id: 1, title: 'Welcome to Inkeleon', content: seed.welcome, version: 1, updated_at: new Date(now).toISOString(), updated_by: 1 };
  return { next: 2, documents: [document], shares: [{ document_id: 1, user_id: 2, can_edit: true, since: 1 }], versions: [], comments: [], templates: [], images: [] };
}

const nameOf = (id: number) => USERS.find((u) => u.id === id)!.name;
type Opened = { doc: Doc; role: 'owner' | 'editor' | 'viewer'; since: number };

function validTitle(value: unknown): string {
  const title = typeof value === 'string' && value.length <= 200 ? cleanTitle(value) : '';
  if (!title) throw new Problem(422, 'The title cannot be empty');
  return title;
}

export function handle(state: State, here: Here, call: Call, now: number): Answer {
  const { method, body = {} } = call;
  const time = new Date(now).toISOString();
  const newId = () => state.next++;
  const path = call.path.split('/').filter(Boolean);
  const route = `${method} /${path.map((p) => (/^\d+$/.test(p) ? '#' : p)).join('/')}`;
  const [documentId = 0, itemId = 0] = path.filter((p) => /^\d+$/.test(p)).map(Number);

  if (route === 'GET /users') return { status: 200, json: USERS };
  if (route === 'POST /session') {
    if (!USERS.some((u) => u.id === body.user_id)) throw new Problem(404, 'Unknown user');
    return { status: 200, json: { token: `local-${body.user_id as number}` } };
  }
  const user = USERS.find((u) => u.id === call.user);
  if (!user) throw new Problem(401, 'Choose a user first');

  /** El documento con el papel de esta persona, o el error. Todas las rutas de un documento pasan por aquí. */
  const load = (to: 'read' | 'edit' | 'manage' = 'read', id = documentId): Opened => {
    const doc = state.documents.find((d) => d.id === id);
    if (doc?.owner_id === user.id) return { doc, role: 'owner', since: 0 };
    const share = doc && state.shares.find((s) => s.document_id === id && s.user_id === user.id);
    if (!share) throw new Problem(404, 'Document not found, or you do not have access to it');
    if (to === 'manage') throw new Problem(403, 'Only the owner can do this');
    if (to === 'edit' && !share.can_edit) throw new Problem(403, 'You can only view this document');
    return { doc, role: share.can_edit ? 'editor' : 'viewer', since: share.since };
  };
  const guestsOf = (id: number) => state.shares.filter((s) => s.document_id === id).sort((a, b) => a.user_id - b.user_id);
  const versionsOf = ({ doc, since }: Opened) => state.versions.filter((v) => v.document_id === doc.id && v.version >= since);
  const commentsOf = ({ doc, since }: Opened) => state.comments.filter((c) => c.document_id === doc.id && c.version >= since);
  /** Un invitado ve una imagen solo si está en un texto que puede abrir, o si la agregó. */
  const seesImage = (opened: Opened, id: number) => {
    const image = state.images.find((i) => i.id === id && i.document_id === opened.doc.id);
    const shown = `data-image="${id}"`;
    return !!image && (opened.role === 'owner' || image.added_by === user.id || opened.doc.content.includes(shown) || versionsOf(opened).some((v) => v.content.includes(shown)));
  };
  const create = (title: string, content: string): Doc => {
    if (state.documents.length >= MAX_DOCUMENTS) throw new Problem(409, 'This demo is full, no more documents can be created');
    const doc = { id: newId(), owner_id: user.id, title, content, version: 1, updated_at: time, updated_by: user.id };
    state.documents.push(doc);
    return doc;
  };

  const remember = (before: Doc, content: string, version: number, restored: boolean) => {
    const own = () => state.versions.filter((v) => v.document_id === before.id);
    const last = own().at(-1);
    // El texto como estaba antes del primer cambio, por ejemplo un archivo importado.
    if (!last && before.content) {
      state.versions.push({ id: newId(), document_id: before.id, version: before.version, content: before.content, saved_by: before.updated_by, saved_at: before.updated_at, open_until: now });
    }
    // Borrar una parte grande empieza otra entrada, para poder recuperarla.
    if (last && !restored && content.length * 2 >= last.content.length && last.saved_by === user.id && last.open_until > now) {
      Object.assign(last, { version, content, saved_at: time });
    } else {
      state.versions.push({ id: newId(), document_id: before.id, version, content, saved_by: user.id, saved_at: time, open_until: now + JOIN_MS });
    }
    let kept = 0;
    for (const [i, v] of own().reverse().entries()) {
      kept += v.content.length;
      if (i && (i >= MAX_VERSIONS || kept > MAX_VERSION_CHARS)) {
        state.versions = state.versions.filter((x) => x.document_id !== before.id || x.id > v.id);
        break;
      }
    }
  };
  /** Guarda solo encima de la versión que la persona estaba viendo. */
  const write = (doc: Doc, content: string, version: unknown, restored = false): Answer => {
    if (doc.version === version) {
      const before = { ...doc };
      Object.assign(doc, { content, version: doc.version + 1, updated_at: time, updated_by: user.id });
      remember(before, content, doc.version, restored);
    } else if (doc.content !== content) {
      throw new Problem(409, `${nameOf(doc.updated_by)} saved a newer version`);
    }
    return { status: 200, json: { version: doc.version } };
  };

  switch (route) {
    case 'GET /session':
      return { status: 200, json: user };

    case 'GET /documents': {
      const rows = state.documents
        .filter((d) => d.owner_id === user.id || state.shares.some((s) => s.document_id === d.id && s.user_id === user.id))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .map((d) => ({
          id: d.id, title: d.title, owner_id: d.owner_id, updated_at: d.updated_at, owner_name: nameOf(d.owner_id), updated_by_name: nameOf(d.updated_by),
          guests: guestsOf(d.id).length, can_edit: guestsOf(d.id).find((s) => s.user_id === user.id)?.can_edit ?? null,
        }));
      return { status: 200, json: { owned: rows.filter((r) => r.owner_id === user.id), shared: rows.filter((r) => r.owner_id !== user.id) } };
    }
    case 'POST /documents': {
      let title = validTitle(body.title ?? 'Untitled document');
      let content = (body.content as string | undefined) ?? '';
      if (body.template !== undefined) {
        const key = body.template as number | string;
        const found = typeof key === 'string' ? (Object.hasOwn(SAMPLES, key) ? SAMPLES[key] : undefined) : state.templates.find((t) => t.id === key && t.owner_id === user.id);
        if (!found) throw new Problem(404, 'Template not found');
        ({ title, content } = found);
      }
      const doc = create(title, content);
      const copies: [number, number][] = [];
      if (body.copy_of) {
        // El documento copiado lleva sus propias imágenes, solo de un texto que esta persona aún puede abrir.
        let source: Opened | null = null;
        try { source = load('read', body.copy_of as number); } catch { /* el texto se guarda de todos modos */ }
        if (source) {
          for (const old of new Set([...content.matchAll(/<img [^>]*?data-image="(\d+)"/g)].map((m) => Number(m[1])))) {
            if (copies.length >= MAX_IMAGES || state.images.length >= MAX_ALL_IMAGES) break;
            if (!seesImage(source, old)) continue;
            const id = newId();
            state.images.push({ id, document_id: doc.id, added_by: user.id });
            copies.push([old, id]);
          }
          const map = new Map(copies);
          doc.content = content.replace(/(<img [^>]*?data-image=")(\d+)"/g, (_, a: string, id: string) => `${a}${map.get(Number(id)) ?? 0}"`);
        }
      }
      return { status: 201, json: { id: doc.id }, copies };
    }
    case 'POST /documents/import':
      return { status: 201, json: { id: create(validTitle(body.title), body.content as string).id } };

    case 'GET /documents/#': {
      const { doc, role, since } = load();
      const guests = guestsOf(doc.id).map((s) => ({ id: s.user_id, name: nameOf(s.user_id), can_edit: s.can_edit }));
      return { status: 200, json: { ...doc, role, since, owner_name: nameOf(doc.owner_id), updated_by_name: nameOf(doc.updated_by), guests } };
    }
    case 'GET /documents/#/now': {
      const opened = load();
      here[`${documentId}:${user.id}`] = now;
      const allowed = [opened.doc.owner_id, ...guestsOf(documentId).map((s) => s.user_id)];
      const comments = commentsOf(opened);
      return {
        status: 200,
        json: {
          version: opened.doc.version, role: opened.role, comments: [comments.length, comments.filter((c) => c.resolved_by).length],
          here: allowed.filter((id) => now - (here[`${documentId}:${id}`] ?? -Infinity) < HERE_MS),
        },
      };
    }
    case 'POST /documents/#/leave':
      delete here[`${documentId}:${user.id}`];
      return { status: 204 };
    case 'GET /documents/#/markdown':
      return { status: 200, text: toMarkdown(load().doc.content) };
    case 'DELETE /documents/#': {
      load('manage');
      const remove = state.images.filter((i) => i.document_id === documentId).map((i) => i.id);
      const others = <T extends { document_id: number }>(rows: T[]) => rows.filter((r) => r.document_id !== documentId);
      state.documents = state.documents.filter((d) => d.id !== documentId);
      state.shares = others(state.shares);
      state.versions = others(state.versions);
      state.comments = others(state.comments);
      state.images = others(state.images);
      return { status: 204, remove };
    }
    case 'PATCH /documents/#': {
      const { doc } = load('manage');
      doc.title = validTitle(body.title);
      return { status: 200, json: { title: doc.title } };
    }
    case 'PUT /documents/#/content':
      return write(load('edit').doc, body.content as string, body.version);

    case 'POST /documents/#/images': {
      const { doc } = load('edit');
      const own = () => state.images.filter((i) => i.document_id === documentId);
      let remove: number[] = [];
      if (own().length >= MAX_IMAGES) {
        const texts = [doc.content, ...state.versions.filter((v) => v.document_id === documentId).map((v) => v.content)];
        remove = own().slice(0, -KEEP_NEWEST).map((i) => i.id).filter((id) => !texts.some((t) => t.includes(`data-image="${id}"`)));
        state.images = state.images.filter((i) => !remove.includes(i.id));
      }
      if (own().length >= MAX_IMAGES) throw new Problem(409, `A document can hold ${MAX_IMAGES} images`);
      if (state.images.length >= MAX_ALL_IMAGES) throw new Problem(409, 'This demo is full, no more images can be added');
      const id = newId();
      state.images.push({ id, document_id: documentId, added_by: user.id });
      return { status: 201, json: { id }, store: id, remove };
    }
    case 'GET /documents/#/images/#':
      if (!seesImage(load(), itemId)) throw new Problem(404, 'Image not found');
      return { status: 200, image: itemId };

    case 'GET /documents/#/history': {
      const opened = load();
      const rows = versionsOf(opened).reverse().map((v) => ({ id: v.id, version: v.version, saved_at: v.saved_at, saved_by_name: nameOf(v.saved_by), current: v.version === opened.doc.version }));
      return { status: 200, json: rows };
    }
    case 'GET /documents/#/history/#':
    case 'POST /documents/#/history/#/restore': {
      const opened = load(method === 'POST' ? 'edit' : 'read');
      const found = versionsOf(opened).find((v) => v.id === itemId);
      if (!found) throw new Problem(404, 'This version is no longer available');
      return method === 'GET' ? { status: 200, json: { content: found.content } } : write(opened.doc, found.content, body.version, true);
    }

    case 'GET /documents/#/comments':
      return { status: 200, json: commentsOf(load()).map(({ id, text, quote, created_at, user_id, resolved_by }) => ({ id, text, quote, created_at, user_id, name: nameOf(user_id), resolved_by })) };
    case 'POST /documents/#/comments': {
      const { doc } = load('edit');
      const text = String(body.text ?? '').replace(/[^\P{Cc}\n\t]/gu, ' ').trim();
      if (!text) throw new Problem(422, 'Write a comment first');
      if (text.length > 2000) throw new Problem(422, 'A comment can have up to 2,000 characters');
      if (state.comments.filter((c) => c.document_id === documentId).length >= MAX_COMMENTS) throw new Problem(409, `A document can hold ${MAX_COMMENTS} comments`);
      const id = newId();
      state.comments.push({ id, document_id: documentId, user_id: user.id, version: doc.version, quote: cleanTitle(String(body.quote ?? '')), text, created_at: time, resolved_by: null });
      return { status: 201, json: { id } };
    }
    case 'POST /documents/#/comments/#/resolve': {
      const comment = commentsOf(load('edit')).find((c) => c.id === itemId);
      if (!comment) throw new Problem(404, 'Comment not found');
      comment.resolved_by = user.id;
      return { status: 204 };
    }

    case 'GET /templates':
      return {
        status: 200,
        json: {
          included: Object.entries(SAMPLES).map(([id, { title, about }]) => ({ id, title, about })),
          mine: state.templates.filter((t) => t.owner_id === user.id).map((t) => ({ id: t.id, title: t.title, about: preview(t.content) })),
        },
      };
    case 'POST /templates/import': {
      if (state.templates.filter((t) => t.owner_id === user.id).length >= MAX_TEMPLATES) throw new Problem(409, `You already have ${MAX_TEMPLATES} templates, remove one first`);
      const id = newId();
      state.templates.push({ id, owner_id: user.id, title: validTitle(body.title), content: body.content as string });
      return { status: 201, json: { id } };
    }
    case 'DELETE /templates/#': {
      const index = state.templates.findIndex((t) => t.id === documentId && t.owner_id === user.id);
      if (index < 0) throw new Problem(404, 'Template not found');
      state.templates.splice(index, 1);
      return { status: 204 };
    }

    case 'POST /documents/#/shares': {
      const { doc } = load('manage');
      if (body.user_id === user.id) throw new Problem(422, 'You already own this document');
      if (!USERS.some((u) => u.id === body.user_id)) throw new Problem(404, 'Unknown user');
      const can_edit = body.can_edit !== false;
      const share = guestsOf(documentId).find((s) => s.user_id === body.user_id);
      if (share) share.can_edit = can_edit;
      else state.shares.push({ document_id: documentId, user_id: body.user_id as number, can_edit, since: doc.version });
      return { status: 204 };
    }
    case 'DELETE /documents/#/shares/#':
      load('manage');
      state.shares = state.shares.filter((s) => s.document_id !== documentId || s.user_id !== itemId);
      return { status: 204 };
  }
  throw new Problem(404, 'Not Found');
}
