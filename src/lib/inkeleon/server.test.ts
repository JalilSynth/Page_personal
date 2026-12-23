import { beforeEach, describe, expect, it } from 'vitest';
import { Problem, checkFormulas, checkTables, cleanTitle } from './clean';
import { markdownToHtml, textToHtml } from './files';
import { handle, initialState, type Answer, type Here, type State } from './server';

const [ANA, BEN, CHLOE] = [1, 2, 3];
let state: State;
let here: Here;
let now: number;
const call = (user: number | null, method: string, path: string, body?: Record<string, unknown>): Answer => handle(state, here, { method, path, user, body }, now);
const status = (...args: Parameters<typeof call>): number => {
  try {
    return call(...args).status;
  } catch (error) {
    if (error instanceof Problem) return error.status;
    throw error;
  }
};
const json = <T>(...args: Parameters<typeof call>) => call(...args).json as T;
const save = (user: number, content: string, version: number) => call(user, 'PUT', '/documents/1/content', { content, version });

beforeEach(() => {
  now = Date.UTC(2026, 11, 23);
  state = initialState(now);
  here = {};
});

describe('guardar sin pisar a nadie', () => {
  it('de dos guardados sobre la misma versión solo entra el primero', () => {
    expect(save(ANA, '<p>ana</p>', 1).json).toEqual({ version: 2 });
    expect(() => save(BEN, '<p>ben</p>', 1)).toThrow('Ana Torres saved a newer version');
    expect(state.documents[0]!.content).toBe('<p>ana</p>');
  });
  it('repetir un guardado cuya respuesta se perdió no es un conflicto', () => {
    save(ANA, '<p>ana</p>', 1);
    expect(save(ANA, '<p>ana</p>', 1).json).toEqual({ version: 2 });
  });
});

describe('acceso', () => {
  it('sin persona es 401 y un extraño recibe 404 en todo', () => {
    expect(status(null, 'GET', '/documents')).toBe(401);
    for (const [m, p] of [['GET', ''], ['GET', '/now'], ['GET', '/history'], ['GET', '/comments'], ['GET', '/markdown'], ['PUT', '/content'], ['DELETE', ''], ['PATCH', ''], ['POST', '/shares']] as const) {
      expect(status(CHLOE, m, `/documents/1${p}`, { content: '', version: 1, title: 'x' })).toBe(404);
    }
  });
  it('un invitado edita, pero no renombra, comparte ni borra', () => {
    expect(status(BEN, 'PUT', '/documents/1/content', { content: '<p>x</p>', version: 1 })).toBe(200);
    expect(status(BEN, 'PATCH', '/documents/1', { title: 'x' })).toBe(403);
    expect(status(BEN, 'POST', '/documents/1/shares', { user_id: CHLOE })).toBe(403);
    expect(status(BEN, 'DELETE', '/documents/1')).toBe(403);
  });
  it('quien solo puede ver no cambia nada, y pierde el acceso al quitárselo', () => {
    call(ANA, 'POST', '/documents/1/shares', { user_id: BEN, can_edit: false });
    expect(status(BEN, 'GET', '/documents/1')).toBe(200);
    expect(status(BEN, 'PUT', '/documents/1/content', { content: '', version: 1 })).toBe(403);
    expect(status(BEN, 'POST', '/documents/1/comments', { text: 'x' })).toBe(403);
    call(ANA, 'DELETE', '/documents/1/shares/2');
    expect(status(BEN, 'GET', '/documents/1')).toBe(404);
  });
});

describe('historial', () => {
  type Row = { id: number; version: number; current: boolean };
  it('une los guardados seguidos de una persona y conserva el texto original', () => {
    save(ANA, `${state.documents[0]!.content}<p>1</p>`, 1);
    save(ANA, `${state.documents[0]!.content}<p>2</p>`, 2);
    expect(json<Row[]>(ANA, 'GET', '/documents/1/history').map((r) => r.version)).toEqual([3, 1]);
    now += 6 * 60_000;
    save(ANA, `${state.documents[0]!.content}<p>3</p>`, 3);
    expect(json<Row[]>(ANA, 'GET', '/documents/1/history').map((r) => r.version)).toEqual([4, 3, 1]);
  });
  it('restaurar crea una versión nueva', () => {
    const original = state.documents[0]!.content;
    save(ANA, '<p>corto</p>', 1);
    const first = json<Row[]>(ANA, 'GET', '/documents/1/history').at(-1)!;
    expect(call(ANA, 'POST', `/documents/1/history/${first.id}/restore`, { version: 2 }).json).toEqual({ version: 3 });
    expect(state.documents[0]!.content).toBe(original);
  });
  it('un invitado no ve lo de antes de que le compartieran', () => {
    save(ANA, '<p>secreto</p>', 1);
    call(ANA, 'POST', '/documents/1/comments', { text: 'privado' });
    save(ANA, '<p>público</p>', 2);
    call(ANA, 'POST', '/documents/1/shares', { user_id: CHLOE });
    expect(json<Row[]>(CHLOE, 'GET', '/documents/1/history').every((r) => r.version >= 3)).toBe(true);
    expect(json<unknown[]>(CHLOE, 'GET', '/documents/1/comments')).toEqual([]);
  });
  it('guarda 30 versiones como máximo', () => {
    for (let v = 1; v < 50; v++) {
      now += 6 * 60_000;
      save(ANA, `<p>${v}</p>`, v);
    }
    expect(state.versions).toHaveLength(30);
    expect(state.versions.at(-1)!.version).toBe(50);
  });
});

describe('presencia, comentarios, plantillas e imágenes', () => {
  it('dice quién está y lo olvida a los 15 segundos', () => {
    call(BEN, 'GET', '/documents/1/now');
    expect(json<{ here: number[] }>(ANA, 'GET', '/documents/1/now').here).toEqual([ANA, BEN]);
    now += 16_000;
    expect(json<{ here: number[] }>(ANA, 'GET', '/documents/1/now').here).toEqual([ANA]);
  });
  it('un comentario se resuelve y uno vacío se rechaza', () => {
    expect(status(BEN, 'POST', '/documents/1/comments', { text: '  ' })).toBe(422);
    const { id } = json<{ id: number }>(BEN, 'POST', '/documents/1/comments', { text: 'hola\nmundo', quote: 'x' });
    call(ANA, 'POST', `/documents/1/comments/${id}/resolve`);
    expect(json<{ comments: number[] }>(ANA, 'GET', '/documents/1/now').comments).toEqual([1, 1]);
  });
  it('las plantillas propias no las ve otra persona', () => {
    const { id } = json<{ id: number }>(ANA, 'POST', '/templates/import', { title: 'Mía', content: '<p>t</p>' });
    expect(status(BEN, 'POST', '/documents', { template: id })).toBe(404);
    expect(status(BEN, 'DELETE', `/templates/${id}`)).toBe(404);
    expect(status(BEN, 'POST', '/documents', { template: 'weekly-report' })).toBe(201);
    expect(status(BEN, 'POST', '/documents', { template: 'constructor' })).toBe(404);
  });
  it('una copia lleva sus propias imágenes y borrar el documento las quita', () => {
    const { id } = json<{ id: number }>(ANA, 'POST', '/documents/1/images');
    save(ANA, `<p>a</p><img data-image="${id}">`, 1);
    const copy = call(BEN, 'POST', '/documents', { title: 'copia', content: `<img data-image="${id}">`, copy_of: 1 });
    const [[from, to]] = copy.copies as [[number, number]];
    expect(from).toBe(id);
    expect(state.documents.at(-1)!.content).toBe(`<img data-image="${to}">`);
    expect(call(ANA, 'DELETE', '/documents/1').remove).toEqual([id]);
    expect(status(BEN, 'GET', `/documents/${(copy.json as { id: number }).id}/images/${to}`)).toBe(200);
  });
});

describe('límites y archivos', () => {
  it('rechaza tablas y ecuaciones enormes', () => {
    expect(() => checkTables(`<table>${'<tr><td colspan="20" rowspan="20"></td></tr>'.repeat(60)}</table>`)).toThrow('too large');
    expect(() => checkFormulas(`<span data-formula="${'x'.repeat(1001)}"></span>`)).toThrow('1,000');
    expect(() => checkFormulas(`<span data-formula="${'x'.repeat(1000)}"></span>`)).not.toThrow();
  });
  it('Markdown y texto entran sin HTML propio', () => {
    expect(markdownToHtml('# A\n\n- x\n- y\n\n<b>z</b> ![i](u)')).toBe('<h1>A</h1><ul><li>x</li><li>y</li></ul><p>&lt;b&gt;z&lt;/b&gt; </p>');
    expect(textToHtml('a <b>\nc\n\nd')).toBe('<p>a &lt;b&gt;<br>c</p><p>d</p>');
  });
  it('un título queda en una línea', () => expect(cleanTitle('  a\n\tb\u0007c ')).toBe('a b c'));
});
