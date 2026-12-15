/**
 * Arranque de la demo de «Inmuebles dinámicos»: comprueba WebGL, descarga recorrido.json, el GLB y los
 * lightmaps (y el cielo, si el recorrido tiene exterior) desde /inmuebles/v2/ con barra de avance (bytes reales; el total lo calcula la página en el
 * build) y carga el visor (chunk perezoso con three.js). Si algo falla, muestra el estado de error con
 * «Reintentar». Todo sale del mismo sitio: nada de CDN.
 */
import type { InmueblesCopy } from '../i18n/inmuebles';
import { fill, megabytes, percent } from '../lib/inmuebles-visor';
import type { Recorrido } from '../scene/inmuebles-visor';

const root = document.querySelector<HTMLElement>('[data-visor]');
if (root) void main(root);

class NetError extends Error {}

async function main(root: HTMLElement) {
  const L = JSON.parse(root.dataset.labels!) as InmueblesCopy['viewer'];
  const base = root.dataset.assets!;
  const total = Number(root.dataset.total) || 0;
  const locale = root.dataset.locale || 'es-MX';
  const $ = <T extends HTMLElement>(v: string) => root.querySelector<T>(`[data-v="${v}"]`)!;
  const bar = $<HTMLProgressElement>('progress');
  const bytes = $('bytes');
  const touch = matchMedia('(pointer: coarse)').matches;
  root.dataset.touch = touch ? '1' : '0';

  const fail = (kind: 'webgl' | 'net' | 'generic', err?: unknown) => {
    if (err) console.warn('[inmuebles] ', err);
    root.dataset.state = 'error';
    $('errmsg').textContent = kind === 'webgl' ? L.errorWebgl : kind === 'net' ? L.errorNet : L.errorGeneric;
    $('retry').hidden = kind === 'webgl';
    $('error').hidden = false;
    $('loading').hidden = true;
    $('retry').focus();
  };
  $('retry').addEventListener('click', () => location.reload());

  if (!webgl()) return fail('webgl');

  let loaded = 0;
  const tick = (n: number) => {
    loaded += n;
    const p = percent(loaded, total);
    bar.value = p;
    bar.textContent = `${p} %`;
    bytes.textContent = fill(L.loadingBytes, { a: megabytes(Math.min(loaded, total || loaded), locale), b: megabytes(total || loaded, locale) });
  };
  tick(0);

  let recorrido: Recorrido;
  let glb: ArrayBuffer;
  const lightmaps: Record<string, ImageBitmap> = {};
  let cielo: ImageBitmap | undefined;
  try {
    recorrido = JSON.parse(new TextDecoder().decode(await download(`${base}recorrido.json`, tick))) as Recorrido;
    const entries = Object.entries(recorrido.lightmaps ?? {});
    const [model, , viewer] = await Promise.all([
      download(`${base}modelo.glb`, tick),
      Promise.all(entries.map(async ([name, path]) => {
        const buf = await download(base + path, tick);
        lightmaps[name] = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' }));
      })),
      import('../scene/inmuebles-visor'),
      recorrido.exterior
        ? download(`${base}cielo.jpg`, tick).then(async (buf) => {
          // Equirectangular: se voltea al decodificar (un ImageBitmap no se voltea al subirlo a WebGL).
          cielo = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' }), { imageOrientation: 'flipY' });
        })
        : null,
    ]);
    glb = model;
    bar.value = 100;
    const visor = await viewer.startVisor({ root, recorrido, glb, lightmaps, cielo, labels: L, touch, onLost: () => fail('generic') });
    root.dataset.state = 'ready';
    $('loading').hidden = true;
    addEventListener('pagehide', () => visor.dispose(), { once: true });
  } catch (err) {
    fail(err instanceof NetError || err instanceof TypeError ? 'net' : 'generic', err);
  }
}

function webgl(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** fetch con avance por bytes (el cuerpo se lee en trozos). */
async function download(url: string, onBytes: (n: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new NetError(`${url}: ${res.status}`);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    onBytes(value.byteLength);
  }
  const out = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.byteLength; }
  return out.buffer;
}
