/**
 * Gráfica 3D de «Rivera & Ochoa» (sitio de muestra): maqueta de arquitectura en papel y grafito con una barra en
 * el acento de la marca. Chunk perezoso: solo lo importa src/scripts/rivera-ochoa-3d.ts después de `load` y de
 * un momento ocioso, y nunca con movimiento reducido, sin WebGL2, con Save-Data o con ≤ 2 GB de memoria.
 *
 * - Hero: las barras suben una tras otra con el scroll y la cámara gira despacio alrededor de la maqueta.
 *   Mismo acomodo, cámara y encuadre que el póster SVG (src/lib/rivera-ochoa-chart.ts).
 * - Calculadora: tres barras con cámara ortográfica alineadas con las columnas de la gráfica 2D (que queda
 *   debajo como respaldo); al recalcular cambian de altura con una transición corta.
 * - Look de estudio sobrio: materiales mate (MeshStandardMaterial), cielo/suelo suave + luz principal, tone
 *   mapping AgX y sombras de contacto horneadas (studio-look.ts). Sin sombras en tiempo real ni postproceso.
 * - Sin bucle: dibuja solo cuando cambia el avance o mientras dura una transición. dispose() libera todo.
 *
 * Importa de 'three/src/Three.js' (no de 'three') para que el chunk haga tree-shaking de su propia copia.
 */
import {
  AgXToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type BufferGeometry,
  type Camera,
  type Material,
  type MeshBasicMaterial,
} from 'three/src/Three.js';
import { contactShadow } from './studio-look';
import { CALC_INCLINA, CALC_MS, CAMARA, HERO, LUZ, MAQUETA, alturaEn, alturasEn, camaraEn, encuadreCalc, fovPara, heroBarras } from '../lib/rivera-ochoa-chart';

export interface ChartOptions {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado sobre `canvas` (el arranque lo usa para saber si hay WebGL2). */
  context?: WebGL2RenderingContext | undefined;
  /** Pantalla chica (max-width: 48rem): DPR ≤ 1.5 y sin antialias. */
  small: boolean;
}

interface Base {
  renderer: WebGLRenderer;
  scene: Scene;
  /** Caja unitaria con la base en y = 0 y un oscurecido suave hacia el pie (oclusión falsa, sin texturas). */
  barGeo: BoxGeometry;
  render(cam: Camera): void;
  size(): { w: number; h: number } | null;
  dispose(): void;
}

function base(o: ChartOptions): Base {
  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, alpha: true, antialias: !o.small, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.small ? 1.5 : 2));
  renderer.toneMapping = AgXToneMapping; // altas luces suaves: el papel no se quema
  renderer.toneMappingExposure = 1;
  o.canvas.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  // Cielo blanco y suelo gris frío (rebote del papel) + luz principal arriba a la izquierda, como el póster.
  scene.add(new HemisphereLight('#ffffff', '#b3b8c2', 1.1));
  const key = new DirectionalLight('#fffaf2', 2.2);
  key.position.set(LUZ.dir[0] * 10, LUZ.dir[1] * 10, LUZ.dir[2] * 10);
  scene.add(key);

  const barGeo = new BoxGeometry(1, 1, 1);
  barGeo.translate(0, 0.5, 0);
  barGeo.deleteAttribute('uv');
  const pos = barGeo.attributes.position!;
  const ao = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) < 0.5 ? 0.8 : 1; ao.set([k, k, k], i * 3); }
  barGeo.setAttribute('color', new Float32BufferAttribute(ao, 3));

  return {
    renderer,
    scene,
    barGeo,
    render: (cam) => renderer.render(scene, cam),
    size: () => {
      const w = o.canvas.clientWidth, h = o.canvas.clientHeight;
      if (!w || !h) return null;
      renderer.setSize(w, h, false);
      return { w, h };
    },
    dispose: () => {
      const geos = new Set<BufferGeometry>();
      const mats = new Set<Material>();
      scene.traverse((obj) => {
        if (obj instanceof Mesh) {
          geos.add(obj.geometry);
          for (const m of [obj.material].flat()) { mats.add(m); (m as MeshStandardMaterial).map?.dispose(); }
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

const mate = (color: string, vertexColors = false) => new MeshStandardMaterial({ color: new Color(color), roughness: 0.88, metalness: 0, vertexColors });

export interface HeroChart {
  /** Dibuja el cuadro del avance p (0–1): barras y giro de cámara. Devuelve false si el canvas aún no mide. */
  draw(p: number): boolean;
  resize(): void;
  /** Compila los shaders sin bloquear antes del primer cuadro. */
  ready(): Promise<void>;
  dispose(): void;
}

export function createHeroChart(o: ChartOptions): HeroChart {
  const b = base(o);
  const cam = new PerspectiveCamera(CAMARA.fov, CAMARA.aspecto, 0.1, 60);

  const { w, h, d } = HERO.plinto;
  // El zócalo usa la misma caja y el mismo tipo de material que las barras: un solo programa de sombreado que compilar.
  const plinto = new Mesh(b.barGeo, mate(MAQUETA.grafito, true));
  plinto.position.y = -h;
  plinto.scale.set(w, h, d);
  b.scene.add(plinto);
  const piso = contactShadow(w * 1.2, d * 1.9, 0.5);
  piso.position.y = -h - 0.001;
  b.scene.add(piso);

  const papel = mate(MAQUETA.papel, true);
  const acento = mate(MAQUETA.acento, true);
  const barras = heroBarras();
  const mallas = barras.map((bar) => {
    const m = new Mesh(b.barGeo, bar.acento ? acento : papel);
    m.position.set(bar.x, 0, bar.z);
    m.scale.set(bar.w, bar.h, bar.d);
    b.scene.add(m);
    // Sombra de contacto bajo cada barra, sobre el zócalo (comparten geometría y material).
    const s = new Mesh(piso.geometry, (piso.material as Material).clone());
    (s.material as MeshBasicMaterial).opacity = 0.34;
    s.rotation.x = -Math.PI / 2;
    s.scale.set((bar.w * 1.6) / (w * 1.2), (bar.d * 1.6) / (d * 1.9), 1);
    s.position.set(bar.x, 0.002, bar.z);
    s.renderOrder = -1;
    b.scene.add(s);
    return m;
  });

  let last = 1;
  const draw = (p: number) => {
    last = p;
    const n = barras.length;
    barras.forEach((bar, i) => { mallas[i]!.scale.y = Math.max(0.001, alturaEn(bar.h, p, i, n)); });
    const c = camaraEn(p);
    cam.position.set(...c.pos);
    cam.lookAt(...c.mira);
    if (!o.canvas.clientWidth) return false;
    b.render(cam);
    return true;
  };
  const resize = () => {
    const s = b.size();
    if (!s) return;
    cam.aspect = s.w / s.h;
    cam.fov = fovPara(cam.aspect); // mismo encuadre que el póster (preserveAspectRatio meet)
    cam.updateProjectionMatrix();
    draw(last);
  };
  return {
    draw,
    resize,
    ready: () => b.renderer.compileAsync(b.scene, cam).then(() => {}, () => {}),
    dispose: b.dispose,
  };
}

export interface CalcChart {
  /** Nuevas proporciones (0–1); `first` = la gráfica acaba de aparecer y las barras crecen desde 0. */
  set(ratios: number[], first: boolean): void;
  /** Vuelve a medir columnas y pista (cambio de tamaño). */
  resize(): void;
  ready(): Promise<void>;
  dispose(): void;
}

/**
 * Calculadora: `cols()` devuelve, en px relativos al lienzo, el centro y el ancho de cada pista, y el alto de la
 * pista. Las barras se dibujan en px de escena con cámara ortográfica, así coinciden con sus etiquetas.
 */
export function createCalcChart(o: ChartOptions & { acento: number[]; cols: () => { centers: number[]; width: number; height: number } | null }): CalcChart {
  const b = base(o);
  const cam = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  cam.position.set(0, Math.sin(CALC_INCLINA) * 1000, Math.cos(CALC_INCLINA) * 1000);
  cam.lookAt(0, 0, 0);
  const navy = mate(MAQUETA.navy, true);
  const bronce = mate(MAQUETA.bronce, true);
  const n = 3;
  const mallas = Array.from({ length: n }, (_, i) => {
    const m = new Mesh(b.barGeo, o.acento.includes(i) ? bronce : navy);
    m.visible = false;
    b.scene.add(m);
    return m;
  });

  let alto1 = 0;
  let shown = Array<number>(n).fill(0);
  let from = shown, to = shown, t0 = 0, raf = 0;

  const paint = () => {
    mallas.forEach((m, i) => { const v = shown[i]! * alto1; m.visible = v > 0.01; m.scale.y = Math.max(0.01, v); });
    b.render(cam);
  };
  const layout = () => {
    const c = o.cols(); // primero: coloca el lienzo sobre la pista (fija su alto) y mide las columnas
    const s = c && b.size();
    if (!s || !c) return false;
    const fondo = Math.min(c.width * 0.62, 30);
    const e = encuadreCalc(c.height, fondo);
    cam.left = -s.w / 2; cam.right = s.w / 2; cam.top = e.top; cam.bottom = e.bottom;
    cam.updateProjectionMatrix();
    alto1 = e.alto1;
    mallas.forEach((m, i) => { m.position.set((c.centers[i] ?? 0) - s.w / 2, 0, 0); m.scale.x = c.width; m.scale.z = fondo; });
    return true;
  };
  const tick = (now: number) => {
    raf = 0;
    if (document.hidden) { shown = to; paint(); return; }
    const t = Math.min(1, (now - t0) / CALC_MS);
    shown = alturasEn(from, to, t);
    paint();
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  return {
    set(ratios, first) {
      from = first ? Array<number>(n).fill(0) : shown;
      to = ratios.slice(0, n);
      t0 = performance.now();
      if (!layout()) { shown = to; return; }
      if (!raf) raf = requestAnimationFrame(tick);
    },
    resize() { if (layout()) paint(); },
    ready: () => b.renderer.compileAsync(b.scene, cam).then(() => {}, () => {}),
    dispose() { if (raf) cancelAnimationFrame(raf); raf = 0; b.dispose(); },
  };
}
