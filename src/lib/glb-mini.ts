/**
 * Lector mínimo de GLB para modelos propios empacados con `tools/gltf/pack-mesh.mjs --meshopt no` (el osito de
 * Academia Polar): mallas de triángulos con POSITION, NORMAL y, opcionales, TEXCOORD_0 y COLOR_0, cuantizadas con
 * KHR_mesh_quantization (enteros normalizados, intercalados o no) e índices. Sin meshopt, texturas ni materiales: así no
 * crece el chunk 3D (el GLTFLoader de three o src/lib/glb.ts con su decodificador pesan varios KB).
 *
 * Las posiciones quedan cuantizadas: la traslación y la escala del nodo (que deshacen la cuantización) se devuelven
 * aparte para ponerlas en el Object3D. Rotaciones de nodo no se admiten (el exportador no las pone).
 */
export type Entero = Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array | Float32Array;
export interface Atributo { array: Entero; itemSize: number; normalized: boolean }
export interface MallaMini {
  name: string;
  translation: [number, number, number];
  scale: [number, number, number];
  position: Atributo;
  normal: Atributo;
  uv?: Atributo;
  color?: Atributo;
  index: Uint16Array | Uint32Array;
}

interface Json {
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; mode?: number }[] }[];
  nodes: { name?: string; mesh?: number; translation?: number[]; scale?: number[]; rotation?: number[] }[];
  extensionsRequired?: string[];
}

const TIPOS: Record<number, { new (b: ArrayBufferLike, o: number, n: number): Entero; new (n: number): Entero; BYTES_PER_ELEMENT: number }> = {
  5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array,
};
const COMP: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function leerGlbMini(buf: ArrayBuffer): MallaMini[] {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('glb: no es GLB');
  let json: Json | null = null;
  let bin = 0, off = 12;
  while (off < dv.byteLength) {
    const len = dv.getUint32(off, true), tipo = dv.getUint32(off + 4, true);
    if (tipo === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len))) as Json;
    else if (tipo === 0x004e4942) bin = off + 8;
    off += 8 + len;
  }
  if (!json) throw new Error('glb: sin JSON');
  for (const e of json.extensionsRequired ?? []) if (e !== 'KHR_mesh_quantization') throw new Error(`glb: extensión ${e}`);
  const j = json;

  // Copia el accessor a un arreglo compacto (los intercalados se desintercalan).
  const leer = (i: number): Atributo => {
    const a = j.accessors[i]!, bv = j.bufferViews[a.bufferView]!, T = TIPOS[a.componentType]!, n = COMP[a.type]!;
    const B = T.BYTES_PER_ELEMENT, inicio = bin + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const paso = (bv.byteStride ?? n * B) / B;
    const fuente = new T(buf, inicio, (a.count - 1) * paso + n);
    const out = new T(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = fuente[k * paso + c]!;
    return { array: out, itemSize: n, normalized: !!a.normalized };
  };

  return j.nodes.filter((nd) => nd.mesh !== undefined).map((nd) => {
    if (nd.rotation && nd.rotation.some((v, k) => Math.abs(v - (k === 3 ? 1 : 0)) > 1e-6)) throw new Error('glb: rotación de nodo');
    const p = j.meshes[nd.mesh!]!.primitives[0]!;
    if ((p.mode ?? 4) !== 4) throw new Error('glb: solo triángulos');
    const at = p.attributes;
    const index = leer(p.indices).array;
    return {
      name: nd.name ?? '',
      translation: (nd.translation ?? [0, 0, 0]) as [number, number, number],
      scale: (nd.scale ?? [1, 1, 1]) as [number, number, number],
      position: leer(at.POSITION!),
      normal: leer(at.NORMAL!),
      ...(at.TEXCOORD_0 !== undefined ? { uv: leer(at.TEXCOORD_0) } : {}),
      ...(at.COLOR_0 !== undefined ? { color: leer(at.COLOR_0) } : {}),
      index: index instanceof Uint32Array ? index : index instanceof Uint16Array ? index : Uint32Array.from(index),
    };
  });
}
