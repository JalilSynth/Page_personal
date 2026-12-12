/**
 * Escena 3D de la ruta del temario de «Academia Polar» (sitio de muestra): un iceberg low-poly flotando en agua tranquila,
 * bajo un cielo nocturno con estrellas y una cinta de aurora. El camino de estrellas sube en espiral alrededor del hielo y
 * se enciende estrella por estrella con el scroll, mientras la cámara orbita despacio. Chunk perezoso: solo lo importa
 * src/scripts/academia-polar-motion.ts (que a su vez se carga después de `load` y en reposo).
 *
 * - Todo es procedimental (src/lib/academia-polar-iceberg.ts, probado con vitest): caras del iceberg, camino, estrellas,
 *   cámara, cielo y aurora. El póster SVG del servidor sale de las mismas funciones con la cámara final, así el canvas se
 *   funde encima sin salto de encuadre.
 * - Look de estudio (polar-comun.ts, compartido con el osito del hero): AgX, hemisferio suave + luz principal +
 *   contraluz y sombra de contacto horneada. Sin entorno PMREM (en hielo facetado casi no se nota y pesa en el chunk).
 * - Sin bucle: draw() solo se llama cuando cambia el avance o mientras dura el «pop» de una estrella que se enciende.
 *
 * Importa de 'three/src/Three.js' (no de 'three') para que el chunk haga tree-shaking por su cuenta.
 */
import {
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  Vector3,
  type Material,
} from 'three/src/Three.js';
import {
  TONOS,
  auroraCintas,
  camaraRuta,
  cieloEstrellas,
  estrellaEncendida,
  estrellaPrisma,
  estrellasRuta,
  icebergCaras,
  puntoRuta,
  tuboRuta,
} from '../lib/academia-polar-iceberg';
import { crearRenderer, sombraContacto, type OpcionesRenderer } from './polar-comun';

export type IcebergOptions = OpcionesRenderer;

export interface IcebergScene {
  /** Dibuja con el avance p (0–1). Devuelve true si una estrella sigue animándose (pide otro cuadro). */
  draw(p: number, now: number): boolean;
  /** Ajusta el tamaño del lienzo (px CSS) y la proporción de la cámara. */
  resize(w: number, h: number): void;
  /** Compila los shaders sin bloquear antes del primer cuadro. */
  warm(): Promise<void>;
  dispose(): void;
}

const AURORA_VERT = /* glsl */ `
  attribute vec2 uvA; varying vec2 vUv;
  void main() { vUv = uvA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// Color único por cinta (menta o lila de la marca); la opacidad cae hacia arriba y en los extremos (misma fórmula que
// opacidadAurora de la lib, que usa el póster).
const AURORA_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uOp; varying vec2 vUv;
  void main() {
    float a = uOp * pow(1. - clamp(vUv.y, 0., 1.), 1.6) * sin(3.14159265 * clamp(vUv.x, 0., 1.));
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }`;

/** Duración del «pop» de una estrella al encenderse (ms). */
const POP = 420;

export function createIcebergScene(o: IcebergOptions): IcebergScene {
  const renderer = crearRenderer(o, false, 2);
  renderer.setClearColor(TONOS.cielo, 1);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xe6eeff, 0x2b2a7c, 1.5));
  const key = new DirectionalLight(0xfff4dc, 2.1);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new DirectionalLight(0xc9bcff, 0.7); // contraluz lila: separa el hielo del cielo
  rim.position.set(4, 2, -5);
  scene.add(rim);

  const geos: BufferGeometry[] = [];
  const mats: Material[] = [];
  const keep = <G extends BufferGeometry>(g: G) => { geos.push(g); return g; };
  const use = <M extends Material>(m: M) => { mats.push(m); return m; };

  /* Iceberg: triángulos planos con color por cara (sombreado facetado). */
  const caras = icebergCaras();
  const pos = new Float32Array(caras.length * 9);
  const col = new Float32Array(caras.length * 9);
  const c = new Color();
  caras.forEach((f, i) => {
    c.set(f.color);
    for (let k = 0; k < 3; k++) {
      pos.set(f.v[k]!, i * 9 + k * 3);
      col.set([c.r, c.g, c.b], i * 9 + k * 3);
    }
  });
  const berg = keep(new BufferGeometry());
  berg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  berg.setAttribute('color', new Float32BufferAttribute(col, 3));
  berg.computeVertexNormals();
  scene.add(new Mesh(berg, use(new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, metalness: 0 }))));

  /* Agua: plano grande (PlaneGeometry ya viene en el chunk compartido de three; un círculo costaría otro chunk), del mismo color que el póster; translúcido para ver la parte sumergida. */
  const agua = new Mesh(keep(new PlaneGeometry(160, 160)), use(new MeshBasicMaterial({ color: TONOS.agua, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false })));
  agua.rotation.x = -Math.PI / 2;
  agua.renderOrder = 1;
  scene.add(agua);
  const sombra = sombraContacto(3.6, 3.6, 0.32, '#000000');
  sombra.position.y = 0.004;
  sombra.renderOrder = 2;
  keep(sombra.geometry);
  use(sombra.material as Material);
  scene.add(sombra);

  /* Cielo: puntos fijos de tamaño constante. */
  const cielo = keep(new BufferGeometry());
  cielo.setAttribute('position', new Float32BufferAttribute(cieloEstrellas().flat(), 3));
  scene.add(new Points(cielo, use(new PointsMaterial({ color: TONOS.estrellaCielo, size: 2, sizeAttenuation: false, toneMapped: false, fog: false }))));

  /* Aurora: tiras de 6 filas por cinta. */
  for (const cinta of auroraCintas()) {
    const FILAS = 6, n = cinta.base.length;
    const p: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let f = 0; f <= FILAS; f++) {
      for (let i = 0; i < n; i++) {
        const b = cinta.base[i]!;
        p.push(b[0], b[1] + (cinta.alto * f) / FILAS, b[2]);
        uv.push(i / (n - 1), f / FILAS);
      }
    }
    for (let f = 0; f < FILAS; f++) for (let i = 0; i < n - 1; i++) {
      const a = f * n + i, d = a + n;
      idx.push(a, a + 1, d + 1, a, d + 1, d);
    }
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setAttribute('uvA', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = use(new ShaderMaterial({
      uniforms: { uColor: { value: new Color(cinta.color) }, uOp: { value: cinta.opacidad } },
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }));
    const mesh = new Mesh(g, m);
    mesh.renderOrder = -2;
    scene.add(mesh);
  }

  /* Camino: pista tenue completa y trazo amarillo que crece con el avance (drawRange sobre el tubo). */
  const SEG = o.small ? 120 : 180, RAD = 6;
  const tubo = (radio: number) => {
    const t = tuboRuta(SEG, radio, RAD);
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(t.posiciones, 3));
    g.setAttribute('normal', new Float32BufferAttribute(t.normales, 3));
    g.setIndex(t.indices);
    return g;
  };
  scene.add(new Mesh(tubo(0.016), use(new MeshStandardMaterial({ color: TONOS.apagada, roughness: 0.8 }))));
  const trazoGeo = tubo(0.03);
  const trazo = new Mesh(trazoGeo, use(new MeshStandardMaterial({ color: TONOS.amarillo, emissive: TONOS.amarillo, emissiveIntensity: 0.7, roughness: 0.6, toneMapped: false })));
  scene.add(trazo);
  const porSeg = RAD * 6; // índices por tramo del tubo

  /* Estrellas: prismas inflados; cada una con su material para encenderse por separado. */
  const prisma = (r: number) => {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(estrellaPrisma(r, r * 0.46, r * 0.38), 3));
    g.computeVertexNormals();
    return g;
  };
  const gGrande = prisma(0.24), gChica = prisma(0.09);
  const apagada = new Color(TONOS.apagada), encendida = new Color(TONOS.amarillo);
  const camFinal = new Vector3(...camaraRuta(1, 1).pos);
  const estrellas = estrellasRuta().map((e) => {
    // Sin tone mapping: el amarillo de la marca sale tal cual (AgX lo apagaría a un beige).
    const m = use(new MeshStandardMaterial({ color: apagada.clone(), emissive: TONOS.amarillo, emissiveIntensity: 0, roughness: 0.45, toneMapped: false }));
    const mesh = new Mesh(e.grande ? gGrande : gChica, m);
    const [x, y, z] = puntoRuta(e.t);
    mesh.position.set(x, y, z);
    if (e.t >= 1) mesh.lookAt(camFinal);
    else mesh.lookAt(x * 2, y, z * 2);
    scene.add(mesh);
    return { ...e, mesh, m, on: false, k: 0, desde: 0, t0: 0 };
  });

  const camera = new PerspectiveCamera(30, 1, 0.1, 200);
  let aspect = 1;

  const pintarEstrella = (s: (typeof estrellas)[number]) => {
    s.m.color.copy(apagada).lerp(encendida, s.k);
    s.m.emissiveIntensity = 0.7 * s.k;
    // Al encenderse da un saltito (sube de 0.7 a 1 con un rebote corto).
    const salto = s.on ? Math.sin(Math.PI * Math.min(1, s.k)) * 0.28 : 0;
    s.mesh.scale.setScalar(0.7 + 0.3 * s.k + salto);
  };

  const draw = (p: number, now: number) => {
    let animando = false;
    for (const s of estrellas) {
      const on = estrellaEncendida(p, s.t);
      if (on !== s.on) { s.on = on; s.desde = s.k; s.t0 = now; }
      const meta = s.on ? 1 : 0;
      if (s.k !== meta) {
        const f = Math.min(1, (now - s.t0) / POP);
        s.k = f >= 1 ? meta : s.desde + (meta - s.desde) * (1 - (1 - f) ** 3);
        if (s.k !== meta) animando = true;
      }
      pintarEstrella(s);
    }
    trazoGeo.setDrawRange(0, Math.round(p * SEG) * porSeg);
    trazo.visible = p > 0.002;
    const cam = camaraRuta(p, aspect);
    camera.position.set(...cam.pos);
    camera.lookAt(...cam.target);
    if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    return animando;
  };

  const resize = (w: number, h: number) => {
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };

  const warm = () => renderer.compileAsync(scene, camera).then(() => {}, () => {});

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => {
      (m as MeshBasicMaterial).map?.dispose();
      m.dispose();
    });
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { draw, resize, warm, dispose };
}
