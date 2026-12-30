import { readFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { inflatesWithin } from './zip';

const MB = 1024 * 1024;
/** ZIP de una entrada; `declared` permite mentir sobre el tamaño descomprimido. */
function zip(content: Buffer, declared = content.length): ArrayBuffer {
  const name = Buffer.from('word/document.xml');
  const data = deflateRawSync(content, { level: 9 });
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(crc32(content), 14);
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(declared, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(crc32(content), 16);
  central.writeUInt32LE(data.length, 20); central.writeUInt32LE(declared, 24); central.writeUInt16LE(name.length, 28);
  const start = 30 + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(start, 16);
  return new Uint8Array(Buffer.concat([local, name, data, central, name, end])).buffer;
}

describe('tope de .docx descomprimido', () => {
  it('acepta un documento normal', async () => {
    expect(await inflatesWithin(new Uint8Array(readFileSync('e2e/fixtures/inkeleon.docx')).buffer, 8 * MB)).toBe(true);
  });
  it('rechaza una bomba, también si miente sobre su tamaño', async () => {
    const big = Buffer.alloc(30 * MB, '<w:p/>');
    expect(zip(big).byteLength).toBeLessThan(100_000);
    expect(await inflatesWithin(zip(big), 8 * MB)).toBe(false);
    expect(await inflatesWithin(zip(big, 10), 8 * MB)).toBe(false);
  });
  it('lanza con un archivo que no es ZIP o está dañado', async () => {
    await expect(inflatesWithin(new TextEncoder().encode('no soy un zip, de verdad que no').buffer, MB)).rejects.toThrow();
    const cut = zip(Buffer.from('hola'));
    new DataView(cut).setUint32(cut.byteLength - 6, 3, true);
    await expect(inflatesWithin(cut, MB)).rejects.toThrow();
  });
});
