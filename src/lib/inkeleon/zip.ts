/**
 * Tope de lo que ocupa un ZIP ya descomprimido, para rechazar «bombas» antes de dárselo a mammoth (JSZip).
 * No confía en los tamaños declarados: infla cada entrada contando bytes y corta al pasar el tope.
 * Lee el directorio central igual que JSZip; lo que JSZip aceptaría pero aquí no cuadra (ZIP64, bytes
 * antepuestos) se rechaza, para que no haya dos lecturas distintas del mismo archivo.
 */
const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

async function inflatedSize(data: Uint8Array<ArrayBuffer>, max: number): Promise<number> {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return size;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return size;
    }
  }
}

/** true si todo el ZIP cabe en `max` bytes; lanza si no es un ZIP legible. */
export async function inflatesWithin(buffer: ArrayBuffer, max: number): Promise<boolean> {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== EOCD) end -= 1;
  if (end < 0) throw new Error('zip: sin directorio');
  const count = view.getUint16(end + 10, true);
  const start = view.getUint32(end + 16, true);
  if (start + view.getUint32(end + 12, true) !== end) throw new Error('zip: directorio desplazado');

  let total = 0;
  let at = start;
  for (let i = 0; i < count; i += 1) {
    if (view.getUint32(at, true) !== CENTRAL) throw new Error('zip: entrada');
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const local = view.getUint32(at + 42, true);
    if (view.getUint32(local, true) !== LOCAL) throw new Error('zip: entrada');
    const from = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (from + packed > buffer.byteLength) throw new Error('zip: entrada cortada');
    if (method === 0) total += packed;
    else if (method !== 8) throw new Error('zip: compresión');
    // Navegadores sin DecompressionStream (anteriores a 2023): solo queda el tamaño declarado.
    else if (typeof DecompressionStream === 'undefined') total += view.getUint32(at + 24, true);
    else total += await inflatedSize(new Uint8Array(buffer, from, packed), max - total);
    if (total > max) return false;
    at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  if (at !== end) throw new Error('zip: directorio'); // JSZip lee entradas hasta el final, no hasta `count`
  return true;
}
