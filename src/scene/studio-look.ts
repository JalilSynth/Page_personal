/**
 * «Look de estudio» para productos (Ultraviola y los que vengan): que el modelo se vea fotografiado y no de
 * videojuego, sin descargar nada.
 *
 * - Entorno: un estudio oscuro hecho de cajas emisivas (softbox grande arriba-adelante, tira lateral, luz de
 *   contra) prefiltrado con PMREM. Es lo que da los reflejos suaves y largos de una foto de producto; no hay
 *   HDR que bajar (0 bytes) y se genera una vez (~10 ms).
 * - Microrrelieve sin UV: ruido 3D en espacio de objeto que perturba la normal (fórmula de perturbNormalArb).
 *   Sirve para el grano del plástico soft-touch, el poro del cuero sintético y el cepillado del metal, y
 *   funciona igual con el modelo final aunque no traiga mapas.
 * - Sombra de contacto horneada en un lienzo (elipse difusa bajo el modelo), sin sombras en tiempo real.
 *
 * Importa de three/src para no partir el chunk 3D del inicio (igual que la escena de Ultraviola).
 */
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three/src/Three.js';

/** Estudio oscuro: paredes casi negras y tres softbox. Devuelve el mapa de entorno prefiltrado. */
export function studioEnvironment(renderer: WebGLRenderer): Texture {
  const env = new Scene();
  const box = new BoxGeometry();
  box.deleteAttribute('uv');
  const room = new Mesh(box, new MeshBasicMaterial({ color: new Color(0.012, 0.012, 0.014), side: BackSide }));
  room.scale.set(24, 16, 24);
  env.add(room);
  const panel = (k: number, tint: [number, number, number], pos: [number, number, number], scale: [number, number, number]) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(tint[0] * k, tint[1] * k, tint[2] * k) }));
    m.position.set(...pos);
    m.scale.set(...scale);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(14, [1, 0.98, 0.95], [-3, 7, 6], [7, 4, 0.1]); // softbox principal, arriba-adelante-izquierda
  panel(8, [0.95, 0.97, 1], [9, 1, -2], [0.1, 6, 1.4]); // tira lateral derecha: el filo largo de los bordes
  panel(3, [1, 1, 1], [-6, 3, -8], [3, 5, 0.1]); // contra, separa la silueta del fondo
  panel(0.6, [1, 1, 1], [0, -7, 0], [10, 0.1, 10]); // rebote del piso, muy bajo
  const pm = new PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.02).texture;
  pm.dispose();
  box.dispose();
  env.traverse((o) => { if (o instanceof Mesh) (o.material as Material).dispose(); });
  return tex;
}

const NOISE = /* glsl */ `
  float uvH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float uvN(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(uvH(i), uvH(i + vec3(1,0,0)), f.x), mix(uvH(i + vec3(0,1,0)), uvH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(uvH(i + vec3(0,0,1)), uvH(i + vec3(1,0,1)), f.x), mix(uvH(i + vec3(0,1,1)), uvH(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;

export interface Micro { scale: [number, number, number]; strength: number; octaves?: 1 | 2 }

/**
 * Microrrelieve procedimental: altura = ruido(posición·escala); escala anisótropa (p. ej. [8, 8, 260]) da
 * el cepillado del metal. La fuerza va en unidades de pantalla: se nota de cerca y desaparece de lejos.
 */
export function addMicroRelief(mat: Material, m: Micro): void {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMicroS = { value: m.scale };
    sh.uniforms.uMicroK = { value: m.strength };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObjP;\nuniform vec3 uMicroS;\nuniform float uMicroK;\n${NOISE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 q = vObjP * uMicroS;
          float hgt = uvN(q)${m.octaves === 2 ? ' * .65 + uvN(q * 2.7) * .35' : ''};
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1) * faceDirection;
          vec3 grad = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2);
          normal = normalize(abs(det) * normal - uMicroK * grad);
        }`);
  };
  mat.customProgramCacheKey = () => `micro-${m.scale.join(',')}-${m.strength}-${m.octaves ?? 1}`;
}

/** Sombra de contacto horneada: elipse difusa, más oscura al centro. Plano horizontal de ancho w × d. */
export function contactShadow(w: number, d: number, opacity = 0.75): Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.35, 'rgba(0,0,0,.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}
