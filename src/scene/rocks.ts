/**
 * Asteroides de Blender (public/models/v1/asteroids.glb; ver tools/blender/README.md). Chunk perezoso:
 * la escena arranca con las rocas procedurales de color plano y las cambia por estas cuando llegan.
 *
 * - Lector GLB propio (src/lib/glb.ts) + decodificador de meshopt de three (va en este chunk).
 * - Texturas KTX2 con el lector compartido (ktx2.ts): albedo sRGB y normal map lineal.
 * - Material: Lambert con el Sol como única luz, normal map en espacio tangente con el marco
 *   de derivadas (el GLB no trae tangentes) y un poco de luz ambiente para no perder la silueta.
 * - Cinturón: un InstancedMesh por variante; la instancia i del cinturón va a la variante i % n.
 */
import { BufferAttribute, BufferGeometry, InstancedMesh, ShaderMaterial, type Color, type Matrix4, type Texture, type Vector3, type WebGLRenderer } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { readGlb } from '../lib/glb';
import { useKtx2 } from './ktx2';

export const ROCKS_URL = '/models/v1/asteroids.glb';

export interface RockKit {
  /** Geometrías de las variantes (radio ~1, como las procedurales). */
  geos: BufferGeometry[];
  /** Material para una luz en `sun` (posición en el mundo de la escena que lo usa). */
  /** three define USE_INSTANCING por sí solo cuando el objeto es un InstancedMesh. */
  material(sun: { value: Vector3 }, tint: Color): ShaderMaterial;
  /** Cinturón: reparte `count` instancias entre las variantes. */
  belt(count: number, mat: ShaderMaterial): { meshes: InstancedMesh[]; set(i: number, m: Matrix4): void; commit(): void };
  dispose(): void;
}

const VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN, vP;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
    m = m * instanceMatrix;
    #endif
    vec4 wp = m * vec4(position, 1.);
    vP = wp.xyz; vUv = uv;
    vN = normalize(mat3(m) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap, uNormal; uniform vec3 uSun, uTint; uniform float uA;
  varying vec2 vUv; varying vec3 vN, vP;
  // Marco tangente por derivadas (Mikkelsen, «Bump mapping unparametrized surfaces»).
  vec3 perturb(vec3 n, vec3 p, vec2 uv, vec3 t) {
    vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
    vec3 dp2p = cross(dp2, n), dp1p = cross(n, dp1);
    vec3 T = dp2p * du1.x + dp1p * du2.x, B = dp2p * du1.y + dp1p * du2.y;
    float s = inversesqrt(max(dot(T, T), dot(B, B)));
    return normalize(mat3(T * s, B * s, n) * t);
  }
  void main() {
    vec3 albedo = sRGBTransferEOTF(texture2D(uMap, vUv)).rgb;
    vec3 t = texture2D(uNormal, vUv).xyz * 2. - 1.;
    vec3 n = perturb(normalize(vN), vP, vUv, normalize(t));
    vec3 L = normalize(uSun - vP);
    float d = max(dot(n, L), 0.);
    // Sol (con su tinte) + ambiente muy bajo: el lado de noche casi negro, como en el espacio.
    vec3 c = albedo * (uTint * d * 2.2 + vec3(.035, .04, .06));
    gl_FragColor = vec4(c, uA);
    #include <colorspace_fragment>
  }`;

export async function loadRocks(renderer: WebGLRenderer): Promise<RockKit> {
  const res = await fetch(ROCKS_URL);
  if (!res.ok) throw new Error(`${ROCKS_URL}: ${res.status}`);
  const model = await readGlb(await res.arrayBuffer(), MeshoptDecoder);
  if (!model.baseColor || !model.normalMap) throw new Error('asteroids.glb: faltan texturas');
  const reader = useKtx2(renderer);
  let map: Texture, nrm: Texture;
  try {
    [map, nrm] = await Promise.all([reader.load2D(model.baseColor.buffer as ArrayBuffer), reader.load2D(model.normalMap.buffer as ArrayBuffer)]);
  } finally {
    reader.release();
  }

  const geos = model.meshes.map((m) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal.array, 3, m.normal.normalized));
    g.setAttribute('uv', new BufferAttribute(m.uv.array, 2, m.uv.normalized));
    g.setIndex(new BufferAttribute(m.index, 1));
    g.computeBoundingSphere();
    return g;
  });
  const mats: ShaderMaterial[] = [];
  const meshes: InstancedMesh[] = [];

  return {
    geos,
    material(sun, tint) {
      const mat = new ShaderMaterial({
        uniforms: { uMap: { value: map }, uNormal: { value: nrm }, uSun: sun, uTint: { value: tint }, uA: { value: 1 } },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
      });
      mats.push(mat);
      return mat;
    },
    belt(count, mat) {
      const n = geos.length;
      const per = geos.map((_, v) => Math.ceil((count - v) / n));
      const list = geos.map((g, v) => {
        const im = new InstancedMesh(g, mat, per[v]!);
        im.frustumCulled = false;
        return im;
      });
      meshes.push(...list);
      return {
        meshes: list,
        set: (i, m) => list[i % n]!.setMatrixAt(Math.floor(i / n), m),
        commit: () => list.forEach((im) => (im.instanceMatrix.needsUpdate = true)),
      };
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      meshes.forEach((m) => m.dispose());
      map.dispose();
      nrm.dispose();
    },
  };
}
