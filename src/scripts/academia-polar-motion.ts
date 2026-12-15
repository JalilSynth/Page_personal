/**
 * Movimiento de «Academia Polar» (sitio de muestra), en un módulo aparte que el script principal carga DESPUÉS de `load` y en
 * reposo. Cuatro piezas, todas opcionales (cada una solo corre si la página trae su marcado):
 *  1. Hero: osito polar 3D (chunk aparte) que saluda al llegar, respira, parpadea y mira al puntero, sobre su póster.
 *  2. Ruta del temario: un iceberg 3D (chunk aparte) con un camino de estrellas que se enciende con el scroll, sobre el
 *     póster SVG del estado final. El trazo SVG de la lista queda como respaldo fijo.
 *     Los dos 3D arrancan con el primer gesto o a los 4 s (alPrimerGesto), nunca durante la carga.
 *  3. Calendario: la barra de lugares libres de cada grupo se llena una sola vez al entrar en pantalla (scaleX).
 *  4. Mini quiz: comprobar, mostrar la respuesta (región viva) y resumir. No guarda nada (ni localStorage ni peticiones).
 * El HTML y el CSS ya traen el estado FINAL; aquí solo se pone el estado «previo» de lo que está debajo del pliegue, justo
 * antes de animarlo. Con prefers-reduced-motion no se anima nada. Con la pestaña oculta se pausa todo. Los observadores se
 * desconectan en cuanto terminan.
 */
import { CAPACIDAD } from '../lib/academia-polar-cupo';
import { avanceTramos } from '../lib/academia-polar-ruta';
import { puntaje, resumen, revisar, type Resultados } from '../lib/academia-polar-quiz';

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
/** Animaciones WAAPI en curso, para pausarlas con la pestaña oculta. */
const enCurso = new Set<Animation>();
document.addEventListener('visibilitychange', () => {
  for (const a of enCurso) { if (document.hidden) a.pause(); else a.play(); }
});
const seguir = (a: Animation, alTerminar: () => void) => {
  enCurso.add(a);
  let listo = false;
  const fin = () => { if (listo) return; listo = true; enCurso.delete(a); alTerminar(); };
  a.addEventListener('finish', fin, { once: true });
  a.addEventListener('cancel', fin, { once: true });
};

/** Cada pieza devuelve una función que la deja en su estado final y suelta todo (para reduced-motion en vivo). */
type Cierre = () => void;

/* ---------- 3D: arranque común ---------- */
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
/** Respaldo fijo sin pedir ningún chunk 3D: gama muy baja o Save-Data (reduced-motion ni llega aquí). */
const gamaBaja = () => (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true;
const chica = () => matchMedia('(max-width: 48rem)').matches;

/** Contexto WebGL2 del canvas real (three r187 ya no usa WebGL1); null si no hay. */
function contexto(canvas: HTMLCanvasElement, alpha: boolean): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', { antialias: !chica(), alpha, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
}

/**
 * El 3D (pedir los chunks, crear contextos, compilar) arranca con el primer gesto (scroll, rueda, toque o tecla) o a los
 * 4 s, y luego en un momento ocioso: nunca en la ventana de carga. El trabajo de GPU sin GPU real congela el hilo
 * principal y Lighthouse móvil salía bimodal (mismo hallazgo que en Rivera Ochoa). Los pósters ya muestran todo.
 */
const GESTOS = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'] as const;
function alPrimerGesto(fn: () => void): void {
  let hecho = false;
  const ir = () => {
    if (hecho) return;
    hecho = true;
    clearTimeout(t);
    GESTOS.forEach((e) => removeEventListener(e, ir));
    fn();
  };
  GESTOS.forEach((e) => addEventListener(e, ir, { passive: true }));
  const t = setTimeout(ir, 4000);
}
const enReposo = (fn: () => void) => { if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 1500 }); else setTimeout(fn, 200); };

/* ---------- 1. Hero: osito polar 3D ---------- */

/**
 * Funde el osito 3D sobre su póster. Al arrancar, si el hero está a la vista, saluda con todo el cuerpo (y otra vez si lo tocan). En
 * reposo respira, parpadea cada pocos segundos y ladea la cabeza hacia el puntero (o el toque); al bajar por la página
 * mira hacia abajo, a la ruta. Bucle de rAF a ~30 cuadros por segundo solo con el hero a la vista y la pestaña activa.
 */
async function osoHero(el: HTMLElement): Promise<Cierre | null> {
  const fijo = () => { el.dataset.modo = 'fijo'; return null; };
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-oso__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const context = contexto(canvas, true);
  if (!context) return fijo();
  let mod: typeof import('../scene/polar-oso-scene');
  let assets: Awaited<ReturnType<typeof mod.cargarOso>>;
  try {
    mod = await import('../scene/polar-oso-scene');
    assets = await mod.cargarOso();
  } catch {
    return fijo();
  }
  if (sinMovimiento.matches) return null;
  const scene = mod.createOsoScene({ canvas, context, dpr: chica() ? 1.5 : 2, small: chica() }, assets);
  el.append(canvas);
  const hero = el.closest<HTMLElement>('.hero') ?? el;

  const entrada = { px: 0, py: 0, baja: 0, saludo: -1 };
  let raf = 0, ultimo = 0, visible = false, cerrado = false, tSaludo = -1;
  const t0 = performance.now();
  const medir = () => scene.resize(el.clientWidth, el.clientHeight);
  const pintar = (now: number) => {
    raf = 0;
    if (cerrado || !visible || document.hidden) return;
    if (now - ultimo >= 32) {
      ultimo = now;
      const r = hero.getBoundingClientRect();
      entrada.baja = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      entrada.saludo = tSaludo < 0 ? -1 : (now - tSaludo) / 1000;
      const saludando = scene.animar((now - t0) / 1000, entrada);
      if (tSaludo >= 0 && !saludando && el.dataset.saludo === 'saludando') el.dataset.saludo = 'hecho';
    }
    raf = requestAnimationFrame(pintar);
  };
  const pedir = () => { if (!raf && visible && !document.hidden && !cerrado) raf = requestAnimationFrame(pintar); };
  const alPuntero = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    entrada.px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    entrada.py = -(e.clientY - (r.top + r.height * 0.32)) / (r.height / 2);
  };
  const io = new IntersectionObserver((e) => {
    visible = !!e[e.length - 1]?.isIntersecting;
    if (visible) pedir();
    else { cancelAnimationFrame(raf); raf = 0; }
  });
  const ro = new ResizeObserver(() => { medir(); pedir(); });
  const alOcultar = (e: PageTransitionEvent) => { if (!e.persisted) cerrar(); };
  // Un toque o clic en el osito lo hace saludar otra vez (si no está saludando ya). Es un detalle decorativo.
  const otraVez = () => {
    if (cerrado || el.dataset.saludo === 'saludando') return;
    tSaludo = performance.now();
    el.dataset.saludo = 'saludando';
    pedir();
  };

  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener('pointermove', alPuntero);
    removeEventListener('pointerdown', alPuntero);
    removeEventListener('pagehide', alOcultar);
    canvas.removeEventListener('pointerdown', otraVez);
    document.removeEventListener('visibilitychange', pedir);
    el.classList.remove('is-3d');
    delete el.dataset.saludo;
    scene.dispose();
    canvas.remove();
  }

  medir();
  await scene.warm(); // compila sin bloquear antes del primer cuadro
  if (cerrado || sinMovimiento.matches) { cerrar(); return null; }
  const r = el.getBoundingClientRect();
  const aLaVista = r.bottom > 0 && r.top < innerHeight;
  scene.animar(0, entrada); // primer cuadro, en reposo
  requestAnimationFrame(() => {
    if (cerrado) return;
    el.classList.add('is-3d');
    // Saluda al llegar: solo si el hero se ve cuando arranca el 3D.
    if (aLaVista) { tSaludo = performance.now(); el.dataset.saludo = 'saludando'; }
  });
  io.observe(el);
  ro.observe(el);
  addEventListener('pointermove', alPuntero, { passive: true });
  addEventListener('pointerdown', alPuntero, { passive: true });
  addEventListener('pagehide', alOcultar);
  canvas.addEventListener('pointerdown', otraVez);
  document.addEventListener('visibilitychange', pedir);
  canvas.addEventListener('webglcontextlost', cerrar, { once: true });
  return cerrar;
}

/* ---------- 2. Ruta del temario: iceberg 3D ---------- */

/**
 * Monta la escena 3D (chunk aparte) sobre el póster SVG y la mueve con el scroll: la «punta» de lectura (65 % de la
 * ventana) recorre las estrellas de la lista; el avance por tramos enciende a la vez la estrella del camino 3D y la de la
 * tarjeta. Respaldo fijo: sin WebGL2 (sin pedir el chunk; deviceMemory ≤ 2 y Save-Data se cortan antes, en el arranque).
 * Celulares también: DPR ≤ 1.5 y sin antialias en pantallas ≤ 48rem. Devuelve el cierre (o null si queda el póster).
 */
async function ruta3d(escena: HTMLElement): Promise<Cierre | null> {
  const stage = escena.querySelector<HTMLElement>('[data-ruta3d]');
  const lista = escena.querySelector<HTMLElement>('[data-ruta]');
  const marcas = lista ? [...lista.querySelectorAll<HTMLElement>('[data-estrella]')] : [];
  if (!stage || !lista || marcas.length < 2) return null;
  const fijo = () => { stage.dataset.modo = 'fijo'; return null; };
  const small = chica();
  const canvas = document.createElement('canvas');
  canvas.className = 'ruta3d__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const context = contexto(canvas, false);
  if (!context) return fijo();

  let escenaMod: typeof import('../scene/polar-iceberg-scene');
  try { escenaMod = await import('../scene/polar-iceberg-scene'); } catch { return fijo(); }
  if (sinMovimiento.matches) return null; // cambió a «reducir movimiento» mientras bajaba el chunk
  const scene = escenaMod.createIcebergScene({ canvas, context, dpr: small ? 1.5 : 2, small });
  stage.append(canvas);

  let ys: number[] = [];
  const medir = () => {
    const base = lista.getBoundingClientRect().top;
    ys = marcas.map((m) => { const r = m.getBoundingClientRect(); return r.top + r.height / 2 - base; });
    scene.resize(stage.clientWidth, stage.clientHeight); // sin el borde: el canvas ocupa el interior
  };
  const avance = () => Math.round(avanceTramos(innerHeight * 0.65 - lista.getBoundingClientRect().top, ys) * 1000) / 1000;

  let p = -1, raf = 0, visible = false, animando = false, sucio = true, cerrado = false;
  const pintar = (now: number) => {
    raf = 0;
    if (cerrado) return;
    const np = avance();
    if (np === p && !animando && !sucio) return;
    p = np;
    sucio = false;
    animando = scene.draw(p, now);
    stage.dataset.progress = p.toFixed(3);
    marcas.forEach((m, i) => {
      // Misma regla que estrellaEncendida (lib del iceberg), sin importarla: así esa lib solo viaja en el chunk 3D.
      const v = p + 1e-4 >= i / (marcas.length - 1) ? 'yes' : 'no';
      if (m.dataset.lit !== v) m.dataset.lit = v;
    });
    if (animando) pedir();
  };
  function pedir() { if (!raf && visible && !document.hidden && !cerrado) raf = requestAnimationFrame(pintar); }
  const alRedimensionar = () => { medir(); sucio = true; pedir(); };

  const io = new IntersectionObserver((e) => {
    visible = !!e[e.length - 1]?.isIntersecting;
    if (visible) pedir();
    else { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: '10% 0px' });
  const ro = new ResizeObserver(alRedimensionar);
  const alOcultar = (e: PageTransitionEvent) => { if (!e.persisted) cerrar(); };

  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener('scroll', pedir);
    removeEventListener('pagehide', alOcultar);
    document.removeEventListener('visibilitychange', pedir);
    escena.classList.remove('is-3d');
    stage!.classList.remove('is-3d');
    stage!.dataset.progress = '1';
    for (const m of marcas) delete m.dataset.lit;
    scene.dispose();
    canvas.remove();
  }

  medir();
  await scene.warm(); // compila sin bloquear (KHR_parallel_shader_compile) antes del primer cuadro
  if (cerrado || sinMovimiento.matches) { cerrar(); return null; }
  // Primer cuadro aunque la ruta esté fuera de pantalla: el canvas queda listo y se funde sobre el póster.
  pintar(performance.now());
  requestAnimationFrame(() => { if (!cerrado) { stage.classList.add('is-3d'); escena.classList.add('is-3d'); } });
  io.observe(escena);
  ro.observe(escena);
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('pagehide', alOcultar);
  document.addEventListener('visibilitychange', pedir);
  canvas.addEventListener('webglcontextlost', cerrar, { once: true });
  return cerrar;
}

/* ---------- 3. Lugares libres del calendario ---------- */
function cupos(raiz: HTMLElement): Cierre | null {
  const barras = [...raiz.querySelectorAll<HTMLElement>('.cal__barra')];
  const abajo = barras.filter((b) => b.getBoundingClientRect().top > innerHeight);
  if (!abajo.length) return null;

  const relleno = (b: HTMLElement) => b.querySelector<HTMLElement>('[data-relleno]');
  let restantes = abajo.length;
  const animaciones: Animation[] = [];
  for (const b of abajo) { const r = relleno(b); if (r) r.style.transform = 'scaleX(0)'; }

  const io = new IntersectionObserver((entradas) => {
    let k = 0;
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      const b = e.target as HTMLElement;
      const r = relleno(b);
      io.unobserve(b);
      restantes--;
      if (!r) continue;
      const f = Number(r.dataset.f ?? CAPACIDAD) / CAPACIDAD;
      // Se anima desde 0 hasta su valor; al terminar se quita el estado previo y manda el CSS (que ya trae el valor final).
      const a = r.animate([{ transform: 'scaleX(0)' }, { transform: `scaleX(${f})` }], { duration: 700, delay: k++ * 70, easing: EASE, fill: 'both' });
      animaciones.push(a);
      seguir(a, () => { r.style.transform = ''; a.cancel(); });
    }
    if (restantes <= 0) io.disconnect();
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const b of abajo) io.observe(b);

  return () => {
    io.disconnect();
    for (const a of animaciones) a.cancel();
    for (const b of abajo) { const r = relleno(b); if (r) r.style.transform = ''; }
  };
}

/* ---------- 4. Mini quiz ---------- */
function quiz(raiz: HTMLElement) {
  const resultados: Resultados = {};
  const sum = raiz.querySelector<HTMLElement>('[data-sum]');
  const reiniciar = raiz.querySelector<HTMLButtonElement>('[data-reiniciar]');
  const preguntas = [...raiz.querySelectorAll<HTMLElement>('[data-q]')];
  if (!sum || !reiniciar || !preguntas.length) return;

  const actualizar = () => {
    const p = puntaje(resultados);
    sum.textContent = resumen(p);
    reiniciar.hidden = p.comprobadas === 0;
  };
  const sacudir = (q: HTMLElement) => {
    if (sinMovimiento.matches) return;
    const x = (v: number) => ({ transform: `translateX(${v}px)` });
    const a = q.animate([x(0), x(-6), x(5), x(-3), x(0)], { duration: 320, easing: EASE });
    seguir(a, () => {});
  };

  for (const q of preguntas) {
    const id = q.dataset.q ?? '';
    const fb = q.querySelector<HTMLElement>('[data-fb]');
    const boton = q.querySelector<HTMLButtonElement>('[data-comprobar]');
    if (!fb || !boton) continue;
    const limpiar = () => { delete resultados[id]; delete q.dataset.state; fb.textContent = ''; };

    // Cambiar la elección borra el veredicto anterior (no se guarda nada y el resumen se recalcula).
    q.addEventListener('change', () => { if (q.dataset.state) { limpiar(); actualizar(); } });
    boton.addEventListener('click', () => {
      const r = revisar(id, q.querySelector<HTMLInputElement>('input:checked')?.value);
      fb.textContent = r.mensaje;
      if (r.veredicto === 'correcta' || r.veredicto === 'incorrecta') {
        resultados[id] = r.veredicto === 'correcta';
        q.dataset.state = r.veredicto;
        if (r.veredicto === 'incorrecta') sacudir(q);
      } else {
        delete resultados[id];
        q.dataset.state = 'vacia';
      }
      actualizar();
    });
  }

  reiniciar.addEventListener('click', () => {
    for (const q of preguntas) {
      for (const i of q.querySelectorAll<HTMLInputElement>('input')) i.checked = false;
      delete q.dataset.state;
      const fb = q.querySelector<HTMLElement>('[data-fb]');
      if (fb) fb.textContent = '';
    }
    for (const k of Object.keys(resultados)) delete resultados[k];
    sum.textContent = 'Quiz reiniciado. Elige de nuevo tus respuestas.';
    reiniciar.hidden = true;
    preguntas[0]?.querySelector<HTMLInputElement>('input')?.focus();
  });
}

/* ---------- Arranque ---------- */
const cierres: Cierre[] = [];
const elQuiz = document.querySelector<HTMLElement>('[data-quiz]');
if (elQuiz) quiz(elQuiz);
if (!sinMovimiento.matches) {
  const c = document.querySelector<HTMLElement>('[data-cupo]');
  const cierreCupos = c && cupos(c);
  if (cierreCupos) cierres.push(cierreCupos);
  const oso = document.querySelector<HTMLElement>('[data-oso]');
  const escena = document.querySelector<HTMLElement>('[data-ruta-escena]');
  const ruta = escena?.querySelector<HTMLElement>('[data-ruta3d]');
  if (gamaBaja()) {
    for (const el of [oso, ruta]) if (el) el.dataset.modo = 'fijo';
  } else if (oso || escena) {
    const guardar = (c: Cierre | null) => { if (c) cierres.push(c); };
    // Primero el osito (está arriba) y, en el siguiente momento ocioso, el iceberg.
    alPrimerGesto(() => enReposo(() => {
      const despues = () => { if (escena && !sinMovimiento.matches) enReposo(() => void ruta3d(escena).then(guardar, () => {})); };
      if (oso) void osoHero(oso).then(guardar, () => {}).finally(despues);
      else despues();
    }));
  }
}
// Si la persona activa «reducir movimiento» con la página abierta, todo pasa a su estado final.
sinMovimiento.addEventListener('change', (e) => { if (e.matches) for (const c of cierres) c(); });
document.documentElement.dataset.plMotion = sinMovimiento.matches ? 'reducido' : 'listo';
