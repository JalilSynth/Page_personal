/**
 * Fondo de las secciones (2026-12-11): el cielo del hero sigue detrás del contenido.
 *
 * - Cielo real (el mismo equirectangular del hero, muy atenuado) con la Vía Láctea como
 *   "nebulosa", y dos brillos tenues en CSS.
 * - Tres capas de estrellas en canvas 2D que se dibujan UNA vez; el parallax solo mueve
 *   cada capa con `transform` (compositor, sin repintar). Cada capa es un mosaico de alto
 *   2×ventana y se traslada `scroll·v mod alto`, así nunca se acaba.
 * - Unas cuantas estrellas titilan con `opacity` en CSS; una estrella fugaz rara (WAAPI,
 *   transform/opacity) cada 35–90 s.
 * - Se pausa con la pestaña oculta y mientras el hero tapa toda la ventana. Con
 *   reduced-motion, ahorro de datos o equipos modestos: un cuadro fijo, sin animación.
 *
 * Se carga como chunk aparte después de `load` y de un momento ocioso (Backdrop.astro); el armado
 * va por partes, un lienzo por tarea ociosa (ver `build`).
 */
import { LAYERS, layerStars, wrapCopies, tileOffset, skyOffset, createMeteors, staticMode, type Meteor } from '../lib/backdrop';

const TWINKLE = 9; // estrellas que titilan por lienzo (hay dos, en la capa media)
const SKY_EXTRA = 0.3; // margen del cielo (fracción del alto de la ventana) que recorre la página entera

export function mountBackdrop(root: HTMLElement): () => void {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  const still = staticMode({
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: nav.connection?.saveData,
    cores: nav.hardwareConcurrency,
    memory: nav.deviceMemory,
  });
  root.dataset.mode = still ? 'static' : 'live';
  const sky = root.querySelector<HTMLElement>('.backdrop__sky');
  const hero = document.querySelector<HTMLElement>('[data-hero]');

  const layers: HTMLElement[] = [];
  let w = 0, h = 0, maxScroll = 0;
  let disposed = false;

  /** Capa i del mosaico: un lienzo de 2 periodos de alto con sus estrellas, dibujado una sola vez. */
  const makeLayer = (i: number): HTMLElement => {
    const wrap = document.createElement('div');
    wrap.className = `backdrop__layer backdrop__layer--${i}`;
    // DPR 1: son puntos suaves; a más resolución solo se gasta memoria de GPU.
    const c = document.createElement('canvas');
    c.width = w; c.height = h * 2;
    const g = c.getContext('2d');
    if (g) {
      for (const s of layerStars(w, h, i)) {
        g.fillStyle = s.warm ? `rgba(255,226,190,${s.a})` : `rgba(214,228,255,${s.a})`;
        for (const y of wrapCopies(s.y, s.r, h)) {
          for (const yy of [y, y + h]) {
            g.beginPath(); g.arc(s.x, yy, s.r, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }
    wrap.append(c);
    return wrap;
  };
  const addTwinkle = (wrap: HTMLElement) => {
    // Titileo: dos lienzos con unas pocas estrellas brillantes cada uno, a media resolución,
    // cuya opacity late desfasada (CSS). Nada de puntos sueltos animados.
    for (let k = 0; k < 2; k++) {
      const t = document.createElement('canvas');
      t.className = `backdrop__tw backdrop__tw--${k}`;
      t.width = Math.ceil(w / 2); t.height = h;
      const tg = t.getContext('2d');
      if (tg) {
        tg.scale(0.5, 0.5);
        for (const s of layerStars(w, h, 2, 41 + k).slice(0, TWINKLE)) {
          for (const y of wrapCopies(s.y, 3, h)) for (const yy of [y, y + h]) {
            const gr = tg.createRadialGradient(s.x, yy, 0, s.x, yy, 3.2);
            gr.addColorStop(0, 'rgba(240,246,255,.95)');
            gr.addColorStop(0.35, 'rgba(210,226,255,.4)');
            gr.addColorStop(1, 'rgba(210,226,255,0)');
            tg.fillStyle = gr;
            tg.fillRect(s.x - 3.2, yy - 3.2, 6.4, 6.4);
          }
        }
      }
      wrap.append(t);
    }
  };

  // Rendimiento (2026-12-12): el armado va por partes, un lienzo por tarea ociosa, para no dejar
  // una sola tarea larga (crear, dibujar y subir los lienzos al compositor) en un teléfono modesto.
  // La primera vez cada capa entra al DOM según se arma (el fondo sigue en opacity 0 hasta `is-on`);
  // al reconstruir por resize se arma aparte y se cambia todo de golpe, sin huecos.
  let gen = 0;
  const later = (fn: () => void) => {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 400 });
    else setTimeout(fn, 16);
  };
  const build = (done?: () => void) => {
    const my = ++gen;
    w = Math.round(innerWidth);
    h = Math.round(innerHeight);
    maxScroll = Math.max(0, document.documentElement.scrollHeight - h);
    const first = layers.length === 0;
    const next: HTMLElement[] = [];
    const steps: (() => void)[] = LAYERS.map((_, i) => () => {
      const wrap = makeLayer(i);
      next.push(wrap);
      if (first) { root.append(wrap); layers.push(wrap); apply(); }
    });
    if (!still) steps.splice(2, 0, () => { const m = next[1]; if (m) addTwinkle(m); });
    let k = 0;
    const run = () => {
      if (disposed || my !== gen) return;
      steps[k++]!();
      if (k < steps.length) { later(run); return; }
      if (!first) {
        for (const el of layers) el.remove();
        layers.length = 0;
        for (const el of next) { root.append(el); layers.push(el); }
        apply();
      }
      done?.();
    };
    run();
  };

  // Mientras el hero tapa la ventana entera no hay nada que mover ni titilar.
  let covered = false;
  const checkCover = () => {
    const was = covered;
    covered = !!hero && hero.getBoundingClientRect().bottom >= innerHeight - 1;
    if (covered !== was) root.classList.toggle('is-covered', covered);
  };

  const apply = () => {
    const y = scrollY;
    LAYERS.forEach((L, i) => {
      const el = layers[i];
      if (el) el.style.transform = `translate3d(0,${tileOffset(still ? 0 : y, L.speed, h).toFixed(1)}px,0)`;
    });
    if (sky) sky.style.transform = `translate3d(0,${skyOffset(still ? 0 : y, maxScroll, h * SKY_EXTRA).toFixed(1)}px,0)`;
  };

  let raf = 0;
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      checkCover();
      if (!covered) apply();
    });
  };
  let rt = 0;
  const onResize = () => {
    clearTimeout(rt);
    // En móvil la barra de direcciones cambia el alto al hacer scroll: solo reconstruir si cambia de verdad.
    rt = window.setTimeout(() => {
      if (Math.abs(innerWidth - w) > 1 || Math.abs(innerHeight - h) > 120) build();
      else { maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight); onScroll(); }
    }, 150);
  };

  // Estrellas fugaces: el reloj solo corre con la pestaña visible y el fondo a la vista.
  const meteors = createMeteors((Date.now() / 1000) | 0);
  let clock = 0;
  let tick = 0;
  const shoot = (m: Meteor) => {
    const el = document.createElement('i');
    el.className = 'backdrop__meteor';
    const len = Math.max(90, m.len * Math.max(w, h));
    el.style.left = `${m.x * w}px`;
    el.style.top = `${m.y * h}px`;
    el.style.width = `${len}px`;
    root.append(el);
    const rad = (m.angle * Math.PI) / 180;
    const dx = Math.cos(rad) * len * 1.6, dy = Math.sin(rad) * len * 1.6;
    const rot = `rotate(${m.angle}deg)`;
    const a = el.animate(
      [
        { transform: `translate3d(0,0,0) ${rot} scaleX(.2)`, opacity: 0 },
        { opacity: 0.9, offset: 0.25 },
        { transform: `translate3d(${dx}px,${dy}px,0) ${rot} scaleX(1)`, opacity: 0 },
      ],
      { duration: m.dur * 1000, easing: 'cubic-bezier(.3,.1,.6,1)' },
    );
    a.onfinish = () => el.remove();
    root.dataset.meteors = String(Number(root.dataset.meteors ?? 0) + 1);
  };
  const startClock = () => {
    if (still || tick) return;
    tick = window.setInterval(() => {
      if (document.hidden || covered) return;
      clock += 0.5;
      const m = meteors.poll(clock);
      if (m) shoot(m);
    }, 500);
  };

  const onVis = () => root.classList.toggle('is-paused', document.hidden);

  checkCover();
  build(() => requestAnimationFrame(() => root.classList.add('is-on')));
  if (!still) {
    addEventListener('scroll', onScroll, { passive: true });
    startClock();
  } else if (hero) {
    addEventListener('scroll', onScroll, { passive: true }); // solo para pausar bajo el hero
  }
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);
  // Para pruebas: dispara una fugaz ya.
  root.addEventListener('backdrop:meteor', () => { const m = meteors.poll(meteors.due); if (m && !still) shoot(m); });

  return () => {
    if (disposed) return;
    disposed = true;
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    clearInterval(tick);
    cancelAnimationFrame(raf);
  };
}
