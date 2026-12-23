/**
 * Corre antes que app.js de Inkeleon y contesta sus llamadas a /api desde este navegador: la lógica está en
 * src/lib/inkeleon/server.ts y los datos en IndexedDB. Nada de lo que se escribe sale del dispositivo.
 * Con ?as=ana|ben la página ya entra como esa persona (los dos marcos de /demos/inkeleon).
 */
import { MAX_FILE_BYTES, Problem, cleanHtml, cleanTitle } from '../lib/inkeleon/clean';
import { USERS, handle, initialState, type Answer, type Here, type State } from '../lib/inkeleon/server';
import { done, open, result } from '../lib/inkeleon/store';

const MAX_SIDE = 1600;
const MAX_PIXELS = 40_000_000;

const as = new URLSearchParams(location.search).get('as');
const person = USERS.find((u) => u.name.split(' ')[0]!.toLowerCase() === as);
if (person) {
  // Los marcos de una misma página comparten sessionStorage; aquí cada uno necesita su propia persona.
  const kept = new Map([['token', `local-${person.id}`]]);
  const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
  Object.defineProperty(window, 'sessionStorage', { value: storage });
  // Dentro de la demo, «Empezar de nuevo» recarga los marcos sin que el navegador pregunte.
  window.addEventListener('beforeunload', (e) => e.stopImmediatePropagation());
}

/** Imagen chica y sin datos ocultos (lugar, cámara): solo sobreviven los píxeles. */
async function readPicture(file: File): Promise<Blob> {
  if (file.size > MAX_FILE_BYTES) throw new Problem(422, 'The image is larger than 2 MB');
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Problem(422, 'This is not a PNG, JPEG or WebP image, or it is damaged');
  if (bitmap.width * bitmap.height > MAX_PIXELS) throw new Problem(422, 'The image is too large');
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Problem(422, 'This image cannot be read'))), 'image/webp', 0.82));
}

async function readBody(path: string, init: RequestInit): Promise<{ body?: Record<string, unknown>; picture?: Blob }> {
  if (init.body instanceof FormData) {
    const file = init.body.get('file') as File;
    if (path.endsWith('/images')) return { picture: await readPicture(file) };
    const { fileToHtml } = await import('../lib/inkeleon/files');
    const content = cleanHtml(await fileToHtml(file));
    if (!content.replace(/<[^>]*>/g, '').trim()) throw new Problem(422, 'No text was found in this file');
    return { body: { title: cleanTitle(file.name.replace(/\.[^.]*$/, '')) || 'Imported document', content } };
  }
  if (typeof init.body !== 'string') return {};
  const body = JSON.parse(init.body) as Record<string, unknown>;
  if (typeof body.content === 'string') body.content = cleanHtml(body.content);
  return { body };
}

async function answer(path: string, init: RequestInit): Promise<Response> {
  const method = init.method ?? 'GET';
  const token = new Headers(init.headers).get('authorization')?.match(/^Bearer local-(\d)$/);
  const { body, picture } = await readBody(path, init);
  const db = await open();
  try {
    // Una sola transacción de lectura y escritura: IndexedDB las pone en fila entre marcos y pestañas.
    const tx = db.transaction(['data', 'images'], 'readwrite');
    const finished = done(tx);
    finished.catch(() => {}); // si algo falla antes, el error que cuenta es ese
    const data = tx.objectStore('data');
    const images = tx.objectStore('images');
    const [saved, here = {}] = await Promise.all([result<State | undefined>(data.get('state')), result<Here | undefined>(data.get('here'))]);
    const state = saved ?? initialState(Date.now());
    let reply: Answer;
    try {
      reply = handle(state, here, { method, path, user: token ? Number(token[1]) : null, body }, Date.now());
    } catch (error) {
      tx.abort();
      throw error;
    }
    if (!saved || method !== 'GET') data.put(state, 'state');
    if (/\/(now|leave)$/.test(path)) data.put(here, 'here');
    if (reply.store && picture) images.put(picture, reply.store);
    for (const id of reply.remove ?? []) images.delete(id);
    for (const [from, to] of reply.copies ?? []) {
      const copy = await result<Blob | undefined>(images.get(from));
      if (copy) images.put(copy, to);
    }
    const blob = reply.image ? await result<Blob | undefined>(images.get(reply.image)) : undefined;
    await finished;
    if (reply.image) {
      if (!blob) throw new Problem(404, 'Image not found');
      return new Response(blob, { headers: { 'Content-Type': blob.type } });
    }
    if (reply.text !== undefined) return new Response(reply.text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
    return reply.status === 204 ? new Response(null, { status: 204 }) : Response.json(reply.json, { status: reply.status });
  } finally {
    db.close();
  }
}

const network = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return network(input, init);
  try {
    return await answer(input.slice(4), init);
  } catch (error) {
    if (error instanceof Problem) return Response.json({ detail: error.message }, { status: error.status });
    console.error(error);
    const full = error instanceof DOMException && error.name === 'QuotaExceededError';
    return Response.json({ detail: full ? 'This browser has no space left for the demo' : 'This browser did not let the demo keep its data' }, { status: 500 });
  }
};
