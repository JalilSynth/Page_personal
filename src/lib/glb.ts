/**
 * Lector mínimo de GLB para los modelos que produce tools/gltf/pack.mjs (asteroides):
 * mallas de triángulos con POSITION, NORMAL y TEXCOORD_0 (cuantizadas con KHR_mesh_quantization y
 * comprimidas con EXT_meshopt_compression) y un material con baseColor y normal en KTX2
 * (KHR_texture_basisu). Sin three.js: el GLTFLoader subiría decenas de clases al chunk 3D principal.
 *
 * Las posiciones salen en Float32 con la transformación del nodo aplicada (la cuantización
 * guarda escala y traslación en el nodo). Normales y UV se quedan en enteros normalizados.
 */

export interface MeshoptDecoderLike {
  ready: Promise<void>;
  decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string, filter: string): void;
}

type Typed = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;

export interface GlbAttr { array: Typed; itemSize: number; normalized: boolean }
export interface GlbMesh { name: string; position: Float32Array; normal: GlbAttr; uv: GlbAttr; index: Uint16Array | Uint32Array }
export interface GlbModel { meshes: GlbMesh[]; baseColor: Uint8Array | null; normalMap: Uint8Array | null }

interface Json {
  asset: { version: string };
  extensionsRequired?: string[];
  buffers: { byteLength: number; extensions?: { EXT_meshopt_compression?: { fallback?: boolean } } }[];
  bufferViews: {
    buffer: number; byteOffset?: number; byteLength: number; byteStride?: number;
    extensions?: { EXT_meshopt_compression?: { buffer: number; byteOffset?: number; byteLength: number; byteStride: number; count: number; mode: string; filter?: string } };
  }[];
  accessors: { bufferView?: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string }[];
  meshes: { name?: string; primitives: { attributes: Record<string, number>; indices?: number; material?: number; mode?: number }[] }[];
  nodes?: { mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }[];
  materials?: { pbrMetallicRoughness?: { baseColorTexture?: { index: number } }; normalTexture?: { index: number } }[];
  textures?: { source?: number; extensions?: { KHR_texture_basisu?: { source: number } } }[];
  images?: { bufferView?: number; mimeType?: string }[];
}

const SUPPORTED = new Set(['EXT_meshopt_compression', 'KHR_mesh_quantization', 'KHR_texture_basisu']);
const COMPS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const CTORS: Record<number, { new (n: number): Typed; BYTES_PER_ELEMENT: number }> = {
  5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array,
};
const MAXI: Record<number, number> = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

/** Separa los chunks JSON y BIN de un GLB 2.0. */
export function parseGlb(buf: ArrayBuffer): { json: Json; bin: Uint8Array } {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2) throw new Error('glb: no es GLB 2.0');
  let off = 12;
  let json: Json | null = null;
  let bin = new Uint8Array(0);
  while (off < dv.byteLength) {
    const len = dv.getUint32(off, true);
    const type = dv.getUint32(off + 4, true);
    const body = new Uint8Array(buf, off + 8, len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body)) as Json;
    else if (type === 0x004e4942) bin = body;
    off += 8 + len;
  }
  if (!json) throw new Error('glb: sin JSON');
  return { json, bin };
}

/** Lee el modelo: decodifica meshopt, desempaca los accessors y saca las dos texturas KTX2. */
export async function readGlb(buf: ArrayBuffer, decoder: MeshoptDecoderLike): Promise<GlbModel> {
  const { json, bin } = parseGlb(buf);
  for (const ext of json.extensionsRequired ?? []) if (!SUPPORTED.has(ext)) throw new Error(`glb: extensión no soportada ${ext}`);
  await decoder.ready;

  const views = new Map<number, Uint8Array>();
  const view = (i: number) => {
    let v = views.get(i);
    if (v) return v;
    const bv = json.bufferViews[i]!;
    const mo = bv.extensions?.EXT_meshopt_compression;
    if (mo) {
      if (mo.buffer !== 0) throw new Error('glb: meshopt fuera del BIN');
      v = new Uint8Array(mo.count * mo.byteStride);
      decoder.decodeGltfBuffer(v, mo.count, mo.byteStride, bin.subarray(mo.byteOffset ?? 0, (mo.byteOffset ?? 0) + mo.byteLength), mo.mode, mo.filter ?? 'NONE');
    } else {
      if (bv.buffer !== 0) throw new Error('glb: datos fuera del BIN');
      v = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
    }
    views.set(i, v);
    return v;
  };
  const stride = (i: number) => json.bufferViews[i]!.extensions?.EXT_meshopt_compression?.byteStride ?? json.bufferViews[i]!.byteStride;

  const accessor = (i: number): GlbAttr => {
    const a = json.accessors[i]!;
    if (a.bufferView === undefined) throw new Error('glb: accessor sin datos');
    const C = CTORS[a.componentType]!;
    const n = COMPS[a.type]!;
    const src = view(a.bufferView);
    const st = stride(a.bufferView) ?? n * C.BYTES_PER_ELEMENT;
    const out = new C(a.count * n);
    const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
    const get = {
      5120: (o: number) => dv.getInt8(o), 5121: (o: number) => dv.getUint8(o), 5122: (o: number) => dv.getInt16(o, true),
      5123: (o: number) => dv.getUint16(o, true), 5125: (o: number) => dv.getUint32(o, true), 5126: (o: number) => dv.getFloat32(o, true),
    }[a.componentType as 5120]!;
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = get((a.byteOffset ?? 0) + k * st + c * C.BYTES_PER_ELEMENT);
    return { array: out, itemSize: n, normalized: !!a.normalized };
  };

  const meshes: GlbMesh[] = [];
  for (const node of json.nodes ?? []) {
    if (node.mesh === undefined) continue;
    const mesh = json.meshes[node.mesh]!;
    for (const prim of mesh.primitives) {
      if ((prim.mode ?? 4) !== 4) throw new Error('glb: solo triángulos');
      const pos = accessor(prim.attributes.POSITION!);
      const ap = json.accessors[prim.attributes.POSITION!]!;
      // enteros normalizados: max(c / máx, −1), como dice la especificación de glTF; floats tal cual
      const k = 1 / (MAXI[ap.componentType] ?? 1);
      const dq = pos.normalized ? (c: number) => Math.max(c * k, -1) : (c: number) => c;
      const position = new Float32Array(pos.array.length);
      const [tx, ty, tz] = node.translation ?? [0, 0, 0];
      const [sx, sy, sz] = node.scale ?? [1, 1, 1];
      const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
      if (node.matrix) throw new Error('glb: nodo con matrix (no se exporta así)');
      for (let v = 0; v < position.length; v += 3) {
        const x = dq(pos.array[v]!) * sx!, y = dq(pos.array[v + 1]!) * sy!, z = dq(pos.array[v + 2]!) * sz!;
        // rotación por cuaternión: v + 2w(q×v) + 2q×(q×v)
        const cx = qy! * z - qz! * y, cy = qz! * x - qx! * z, cz = qx! * y - qy! * x;
        const ex = qy! * cz - qz! * cy, ey = qz! * cx - qx! * cz, ez = qx! * cy - qy! * cx;
        position[v] = x + 2 * (qw! * cx + ex) + tx!;
        position[v + 1] = y + 2 * (qw! * cy + ey) + ty!;
        position[v + 2] = z + 2 * (qw! * cz + ez) + tz!;
      }
      const normal = accessor(prim.attributes.NORMAL!);
      const uv = accessor(prim.attributes.TEXCOORD_0!);
      if (normal.itemSize !== 3 || uv.itemSize !== 2) throw new Error('glb: atributos inesperados');
      const idx = accessor(prim.indices!).array;
      const index = idx instanceof Uint32Array || idx instanceof Uint16Array ? idx : Uint16Array.from(idx);
      meshes.push({ name: mesh.name ?? `mesh_${meshes.length}`, position, normal, uv, index });
    }
  }

  const image = (texIndex: number | undefined) => {
    if (texIndex === undefined) return null;
    const t = json.textures?.[texIndex];
    const src = t?.extensions?.KHR_texture_basisu?.source ?? t?.source;
    const img = src === undefined ? undefined : json.images?.[src];
    if (!img || img.bufferView === undefined) return null;
    return view(img.bufferView).slice(); // copia propia: se transfiere al worker
  };
  const mat = json.materials?.[0];
  return { meshes, baseColor: image(mat?.pbrMetallicRoughness?.baseColorTexture?.index), normalMap: image(mat?.normalTexture?.index) };
}
