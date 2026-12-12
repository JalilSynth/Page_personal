/**
 * Worker de la portada 3D de «Un cafecito riquito riquito»: la escena (cafecito-scene.ts) dibuja en el
 * OffscreenCanvas que le pasa src/scripts/cafecito-3d.ts. Así WebGL no toca el hilo principal: arrancar la GPU,
 * compilar y el primer cuadro (que con GPU por software tardan cientos de ms) no bloquean la página.
 *
 * Mensajes de la página: init { canvas, small, w, h, dpr } · draw { p, now } · resize { w, h, dpr } · studio · dispose.
 * Respuestas: ready · fail { shader? } · drawn { more } · lost. shader: registro del driver si un programa no compiló.
 */
import { createCafecitoScene, type CafecitoScene } from './cafecito-scene';

let scene: CafecitoScene | null = null;
const post = (m: object) => (self as unknown as Worker).postMessage(m);
const pause = () => new Promise<void>((done) => setTimeout(done, 0)); // aquí no hay requestIdleCallback

self.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  if (m.type === 'init') {
    try {
      const canvas = m.canvas as OffscreenCanvas;
      const context = canvas.getContext('webgl2', { alpha: true, antialias: !m.small, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
      if (!context) throw new Error('cafecito: sin WebGL2');
      canvas.addEventListener('webglcontextlost', () => post({ type: 'lost' }));
      scene = await createCafecitoScene({ canvas, context, small: m.small, pause, syncCompile: true });
      scene.resize(m.w, m.h, m.dpr);
      post({ type: 'ready' });
    } catch (err) {
      post({ type: 'fail', shader: err instanceof Error && err.name === 'ShaderError' ? err.message : undefined });
    }
  } else if (m.type === 'draw') {
    post({ type: 'drawn', more: scene ? scene.draw(m.p, m.now) : false });
  } else if (m.type === 'resize') scene?.resize(m.w, m.h, m.dpr);
  else if (m.type === 'studio') { await scene?.studio(); post({ type: 'drawn', more: true }); }
  else if (m.type === 'dispose') { scene?.dispose(); scene = null; }
};
