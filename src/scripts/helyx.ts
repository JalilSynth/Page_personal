/**
 * Helyx viva en la esquina: dibuja sus poses en un canvas y decide con qué responde a lo que pasa en la página.
 * Llega en un chunk aparte, después de `load` y en un momento ocioso (Helyx.astro), y baja cada acción la primera
 * vez que la va a usar. Es decorativa: aria-hidden, sin foco y sin capturar clics fuera de su cuerpo.
 *
 * Qué la hace reaccionar: el cursor o el dedo (lo sigue con la cabeza), bajar o subir por la página, pasar por un
 * botón, escribir en un campo, acercarle el cursor (lo intenta atrapar con la pata de ese lado), un clic en ella (rueda
 * o lo atrapa), llegar al final y no hacer nada por un rato (se duerme). Con `prefers-reduced-motion` se queda sentada y quieta.
 */
import {
  CARA, CUERPO, FILA, FPS, FRENTE, OREJAS, REJILLA, escala, escondida, estiraCaida, guardaEscondida, haciaDonde, igual, paso, poseMirada, vistaPara, zonaPara,
  type Mirada, type Vista, type Zona,
} from '../lib/helyx';
import { GESTOS, HOJAS, type Accion, type Hoja } from '../lib/helyx-hojas';

const RUTA = '/helyx/v3/';
const DORMIR_MS = 30_000;
const INTERACTIVO = 'a[href],button,input,select,textarea,summary,label,video,iframe,[role="button"],[tabindex]:not([tabindex="-1"])';

export function montaHelyx(host: HTMLElement): void {
  const lienzo = host.querySelector('canvas')!;
  const cuerpo = host.querySelector<HTMLElement>('[data-cuerpo]')!;
  const cerrar = host.querySelector<HTMLElement>('[data-cerrar]')!;
  const interruptor = document.querySelector<HTMLButtonElement>('[data-helyx-toggle]');
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;
  let almacen: Storage | null = null;
  try { almacen = localStorage; } catch { /* bloqueado */ }

  // --- Hojas -------------------------------------------------------------------------------------------
  const hojas = new Map<Accion, Promise<HTMLImageElement>>();
  const listas = new Map<Accion, HTMLImageElement>();
  const trae = (n: Accion): Promise<HTMLImageElement> => {
    let p = hojas.get(n);
    if (!p) {
      const img = new Image();
      img.src = `${RUTA}${n}.webp`;
      p = img.decode().then(() => { listas.set(n, img); return img; });
      p.catch(() => hojas.delete(n)); // sin red: se vuelve a intentar la próxima vez
      hojas.set(n, p);
    }
    return p;
  };

  // --- Estado ------------------------------------------------------------------------------------------
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  // `?still=1`: página congelada para pruebas y fotos, como la escena del inicio.
  const congelada = new URLSearchParams(location.search).has('still');
  const sinMover = () => congelada || quieto.matches;
  let activa = false;
  let s = 1;                       // px CSS por pixel de la rejilla
  let vista: Vista = 'fuera';
  let mirada: Mirada = FRENTE;
  let meta: Mirada = FRENTE;
  let accion: { n: Accion; i: number; vueltas: number; fin?: (() => void) | undefined } | null = null;
  let pendiente: Accion | null = null;
  let puntero: { x: number; y: number; t: number; tipo: string } | null = null;
  let objetivo: { el: Element; hasta: number } | null = null;   // un campo o botón que le llama la atención
  let sesgo: { a: number; hasta: number } | null = null;        // mira hacia donde va la página
  let ultimo = 0;                  // última señal de vida de la persona
  let scrollT = -1e9;
  let jugandoHasta = 0;
  let zona: Zona | null = null;    // dónde anda el cursor cerca de ella
  let desde = 0;                   // desde cuándo anda cerca
  let turno = 0;                   // un clic rueda, el siguiente atrapa
  let cuadro = 0;
  let pintado = '';
  let reloj = 0;
  let tapa = false;
  let tapaOrejas = false;
  let tapaFoco = false;
  // Lo que sigue vivo mientras está sentada: la respiración y la punta de la cola.
  let aire = 0;
  let gesto: { i: number; fin: number; ini: number } | null = null;
  let proximo = FPS * 2;           // cuadros que faltan para el siguiente gesto de la cola
  const descanso = new Map<string, number>();
  const ahora = () => performance.now();
  /** Una reacción se repite solo después de `ms`: sorprende, no cansa. */
  const toca = (k: string, ms: number) => { const t = ahora(); if (t < (descanso.get(k) ?? -1e9)) return false; descanso.set(k, t + ms); return true; };

  // --- Tamaño y lugar ------------------------------------------------------------------------------------
  function mide(): void {
    s = escala(document.documentElement.clientWidth);
    const lado = REJILLA * s;
    // El lienzo guarda múltiplos enteros de la rejilla y el CSS lo reduce: pixeles parejos en cualquier pantalla.
    const k = Math.max(1, Math.ceil(s * devicePixelRatio - 0.01));
    if (lienzo.width !== REJILLA * k) { lienzo.width = lienzo.height = REJILLA * k; pintado = ''; }
    host.style.setProperty('--s', String(s));
    host.style.width = host.style.height = `${lado}px`;
    coloca();
  }
  function coloca(): void {
    host.dataset.vista = vista;
    host.style.setProperty('--baja', `${((FILA.entera - FILA[vista]) * s).toFixed(1)}px`);
  }
  /** Caja en la ventana de una parte de ella (en la rejilla) si se asomara hasta esa fila. */
  function caja(z: { x0: number; y0: number; x1: number; y1: number }, fila: number): DOMRect {
    const r = host.getBoundingClientRect();
    const y = innerHeight - fila * s;
    return new DOMRect(r.left + z.x0 * s, y + z.y0 * s, (z.x1 - z.x0) * s, (z.y1 - z.y0) * s);
  }
  function cara(): { x: number; y: number } {
    const r = host.getBoundingClientRect();
    return { x: r.left + CARA.x * s, y: innerHeight - (FILA[vista] - CARA.y) * s };
  }

  // --- ¿Taparía algo? --------------------------------------------------------------------------------------
  const cruza = (a: DOMRect, b: DOMRect, m = 4) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
  function hayAlgo(b: DOMRect): boolean {
    const vistos = new Set<Element>();
    // Un punto cada 12 px: ningún renglón ni botón cabe entre dos.
    const nx = Math.ceil((b.width + 8) / 12);
    const ny = Math.ceil((b.height + 8) / 12);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const x = Math.min(innerWidth - 1, b.left - 4 + ((b.width + 8) * i) / nx);
      const y = Math.min(innerHeight - 1, b.top - 4 + ((b.height + 8) * j) / ny);
      for (const el of document.elementsFromPoint(x, y)) {
        if (el === document.body || el === document.documentElement || vistos.has(el) || host.contains(el)) continue;
        vistos.add(el);
        if (el.matches(INTERACTIVO) || el.closest('a[href],button,label') || el.matches('img:not([alt=""]),video,iframe,table')) return true;
        // El fondo de una sección no cuenta; sus letras sí, y solo donde de verdad hay letras.
        for (const n of el.childNodes) {
          if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
          const rango = document.createRange();
          rango.selectNodeContents(n);
          for (const r of rango.getClientRects()) if (r.width > 1 && cruza(b, r)) return true;
        }
      }
    }
    return false;
  }
  function revisa(): void {
    const b = caja(CUERPO, FILA.entera);
    tapa = hayAlgo(b);
    tapaOrejas = tapa && hayAlgo(caja(OREJAS, FILA.orejas));
    const f = document.activeElement;
    tapaFoco = !!f && f !== document.body && f.matches(':focus-visible') && f !== interruptor && f.id !== 'main' && cruza(b, f.getBoundingClientRect());
    acomoda();
  }
  function acomoda(): void {
    const t = ahora();
    const v = vistaPara({ tapa, tapaOrejas, tapaFoco, moviendo: t - scrollT < 900 && !sinMover(), jugando: t < jugandoHasta || (!!accion && /^(rodar|enojada|atrapa)/.test(accion.n)) });
    if (v !== vista) { vista = v; coloca(); }
  }

  // --- Dibujo --------------------------------------------------------------------------------------------
  function estampa(n: Accion, i: number): void {
    const img = listas.get(n);
    if (!img) return;
    const h: Hoja = HOJAS[n];
    const k = lienzo.width / REJILLA;
    ctx!.drawImage(img, (i % h.cols) * h.w, Math.floor(i / h.cols) * h.h, h.w, h.h, h.x * k, h.y * k, h.w * k, h.h * k);
  }
  /** Una pose de una acción: el dibujo completo, con su cola. */
  function pinta(n: Accion, i: number): void {
    const clave = `${n}:${i}`;
    if (clave === pintado || !listas.has(n)) return;
    pintado = clave;
    host.dataset.pose = clave;
    ctx!.imageSmoothingEnabled = false;
    ctx!.clearRect(0, 0, lienzo.width, lienzo.height);
    estampa(n, i);
  }
  /** Sentada: la cola atrás, la cabeza hacia donde mira y encima el costado, que entra y sale al respirar. */
  function pintaSentada(): void {
    const cola = HOJAS.cola.seq[gesto?.i ?? 0]!;
    const pecho = HOJAS.aire.seq[aire]!;
    const cabeza = poseMirada(mirada);
    const clave = `mirada:${cabeza}:${cola}:${pecho}`;
    if (clave === pintado || !listas.has('mirada')) return;
    pintado = clave;
    host.dataset.pose = `mirada:${cabeza}`;
    ctx!.imageSmoothingEnabled = false;
    ctx!.clearRect(0, 0, lienzo.width, lienzo.height);
    estampa('cola', cola);
    estampa('mirada', cabeza);
    estampa('aire', pecho);
  }
  /**
   * Un cuadro de estar tranquila: respira cada 6 s y, de vez en cuando, mueve solo la punta de la cola y la deja quieta.
   * Un gato tranquilo no mece la cola entera; eso es de gato molesto.
   */
  function vive(): void {
    aire = (aire + 1) % HOJAS.aire.seq.length;
    if (gesto) { if (++gesto.i >= gesto.fin) gesto = null; return; }
    if (--proximo > 0) return;
    const [ini, fin] = (['abre', 'abre', 'cierra', 'toque'] as const).map((k) => GESTOS[k])[Math.floor(Math.random() * 4)]!;
    gesto = { i: ini, ini, fin };
    proximo = Math.round(FPS * (1.3 + Math.random() * 2.9));
  }
  /** Antes de una acción regresa la cola a su lugar por el lado más corto; todas empiezan con ella en reposo. */
  function recogeCola(): void {
    if (!gesto) return;
    gesto.i += gesto.i - gesto.ini < (gesto.fin - gesto.ini) / 2 ? -4 : 4;
    if (gesto.i <= gesto.ini || gesto.i >= gesto.fin - 1) gesto = null;
  }

  // --- Acciones -------------------------------------------------------------------------------------------
  /** Hace una acción completa. `vueltas`: cuántas veces repite el tramo que se sostiene. */
  function haz(n: Accion, vueltas = 0, fin?: () => void): void {
    if (!activa || sinMover() || accion || pendiente) return;
    pendiente = n;
    trae(n).then(() => { if (activa && pendiente === n) accion = { n, i: 0, vueltas, fin }; }).catch(() => {}).finally(() => { if (pendiente === n) pendiente = null; });
  }
  const libre = () => !accion && !pendiente;
  function despierta(): void {
    ultimo = ahora();
    if (accion?.n === 'dormir') accion.vueltas = 0; // tic la levanta desde donde va
  }

  /** Zona del cursor junto a ella; null si anda lejos o si no está sentada completa. */
  function zonaDe(p: { x: number; y: number }, antes: Zona | null): Zona | null {
    const r = host.getBoundingClientRect();
    return zonaPara((p.x - r.left) / s, FILA.entera - (innerHeight - p.y) / s, antes);
  }
  const atrapa = (z: Zona) => haz(`atrapa-${z.lado}-${z.altura}`);

  function tic(): void {
    cuadro++;
    const t = ahora();
    // Se acomoda también a media acción: si la página ya se detuvo, no se queda asomada hasta terminar de saludar.
    if (cuadro % 18 === 0) revisa(); else if (cuadro % 6 === 0) acomoda();
    if (accion) {
      const h: Hoja = HOJAS[accion.n];
      const deFrente = accion.n.startsWith('entra') || igual(mirada, FRENTE);
      // Antes de moverse regresa la cabeza al frente: todas las acciones empiezan en la misma pose.
      if (accion.i === 0 && !accion.n.startsWith('entra') && (!deFrente || gesto)) { mirada = paso(mirada, FRENTE); recogeCola(); pintaSentada(); return; }
      // La despertaron: sentada, sigue sentada; a medio echarse, regresa por el mismo camino; dormida, primero abre el ojo.
      if (h.sal && accion.vueltas === 0) accion.i = h.sal[accion.i]!;
      pinta(accion.n, h.seq[accion.i]!);
      const d = h.d?.[accion.i];
      if (d) {
        const k = accion.n === 'entra-arriba' && accion.i < 12 ? estiraCaida(innerHeight, s) : 1;
        lienzo.style.transform = `translate(${(d[0] * s).toFixed(1)}px,${(d[1] * k * s).toFixed(1)}px)`;
      }
      accion.i++;
      if (h.hold && accion.vueltas !== 0 && accion.i >= h.hold[1]) { accion.i = h.hold[0]; accion.vueltas--; }
      if (accion.i >= h.seq.length) { const f = accion.fin; if (h.d) { lienzo.style.transform = ''; host.classList.remove('entrando'); } accion = null; mirada = FRENTE; aire = 0; gesto = null; proximo = FPS * 2; f?.(); }
      return;
    }
    // El cursor anda cerca y ya lo vio un momento: lo intenta atrapar. Si se aleja, solo lo sigue con la cabeza.
    const z = puntero?.tipo === 'mouse' && vista === 'entera' ? zonaDe(puntero, zona) : null;
    if (z && !zona) desde = t;
    zona = z;
    if (zona && t - desde > 450 && t - puntero!.t < 6000 && libre() && toca('caza', 3500)) { atrapa(zona); return; }
    // Hacia dónde mira: lo que le llamó la atención, luego el movimiento de la página, luego el cursor.
    const c = cara();
    if (objetivo && t < objetivo.hasta && objetivo.el.isConnected) {
      const r = objetivo.el.getBoundingClientRect();
      meta = haciaDonde(r.left + r.width / 2 - c.x, r.top + r.height / 2 - c.y);
    } else if (sesgo && t < sesgo.hasta) meta = { g: document.documentElement.dir === 'rtl' ? 5 : 1, a: sesgo.a };
    else if (puntero && (puntero.tipo === 'mouse' || t - puntero.t < 2500)) meta = haciaDonde(puntero.x - c.x, puntero.y - c.y);
    else if (cuadro % (FPS * 5) === 0) meta = [FRENTE, { g: 1, a: 1 }, { g: 4, a: 2 }, { g: 2, a: 3 }][Math.floor(Math.random() * 4)]!;
    if (!igual(mirada, meta)) mirada = paso(mirada, meta);
    vive();
    pintaSentada();

    if (t - ultimo > DORMIR_MS && vista !== 'fuera') haz('dormir', -1);
  }

  // --- Lo que hace la gente ---------------------------------------------------------------------------------
  let toques: number[] = [];
  function clic(e: { clientX: number; clientY: number }): void {
    const t = ahora();
    // Asomada sobre un enlace o un botón, el toque es para él.
    const abajo = tapa ? document.elementsFromPoint(e.clientX, e.clientY).find((el) => !host.contains(el))?.closest<HTMLElement>('a[href],button,summary,label,input,select,textarea') : null;
    if (abajo) { abajo.focus({ preventScroll: true }); abajo.click(); return; }
    const dormida = accion?.n === 'dormir';
    despierta();
    jugandoHasta = t + 7000;
    acomoda();
    host.classList.add('con-cerrar');
    setTimeout(() => { if (ahora() >= jugandoHasta) host.classList.remove('con-cerrar'); }, 7100);
    toques = [...toques.filter((x) => t - x < 3500), t];
    const responde = () => {
      if (toques.length >= 5) { toques = []; haz('enojada', 1); return; }
      const z = turno++ % 2 ? zonaDe({ x: e.clientX, y: e.clientY }, null) : null;
      if (z) atrapa(z); else haz('rodar', 1);
      descanso.set('caza', ahora() + 5000); // que no lo atrape apenas termina de contestar
    };
    // Dormida, primero despierta; si estaba llegando, saludando o atrapando, contesta en cuanto acaba. Rodando no se le interrumpe.
    if (libre()) responde();
    else if (accion && (dormida || /^(entra|saludar|maullar|atrapa)/.test(accion.n))) accion.fin = responde;
  }

  const senales = new AbortController();
  const oye = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) =>
    addEventListener(k, (e) => { if (activa) f(e); }, { passive: true, signal: senales.signal });
  oye('pointermove', (e) => {
    puntero = { x: e.clientX, y: e.clientY, t: ahora(), tipo: e.pointerType };
    if (sinMover()) return;
    despierta();
  });
  oye('pointerdown', (e) => { puntero = { x: e.clientX, y: e.clientY, t: ahora(), tipo: e.pointerType }; despierta(); if (e.pointerType !== 'mouse') scrollT = Math.max(scrollT, ahora()); });
  document.addEventListener('pointerleave', () => { puntero = null; }, { signal: senales.signal });
  oye('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || !(e.target instanceof Element) || host.contains(e.target)) return;
    const b = e.target.closest('main a[href], main button');
    if (!b) return;
    objetivo = { el: b, hasta: ahora() + 700 };
    // Contacto, CV y los botones grandes: se pone feliz.
    if (b.matches('[href*="contact"],[download],[href$=".pdf"]') && vista === 'entera' && toca('gusto', 25_000)) haz('feliz');
  });
  oye('focusin', (e) => {
    despierta();
    if (e.target instanceof Element && e.target.matches('input,textarea,select')) objetivo = { el: e.target, hasta: ahora() + 6000 };
    requestAnimationFrame(revisa);
  });
  oye('keydown', despierta);
  let yAntes = scrollY;
  let tramo = { t: 0, y: scrollY };
  let calma = 0;
  oye('scroll', () => {
    const t = ahora();
    despierta();
    const dy = scrollY - yAntes;
    yAntes = scrollY;
    if (t - tramo.t > 350) {
      if (tramo.t && t - tramo.t < 700 && Math.abs(scrollY - tramo.y) > innerHeight * 2.2 && toca('susto', 40_000)) haz('brincar');
      tramo = { t, y: scrollY };
    }
    scrollT = t;
    if (dy) sesgo = { a: dy > 0 ? 4 : 0, hasta: t + 450 };
    clearTimeout(calma);
    calma = window.setTimeout(() => {
      revisa();
      if (scrollY > 200 && innerHeight + scrollY >= document.documentElement.scrollHeight - 8 && toca('final', 60_000)) setTimeout(() => haz('saludar'), 350);
    }, 140);
    if (Math.floor(t / 150) !== Math.floor((t - 16) / 150)) revisa(); else acomoda();
  });
  addEventListener('resize', () => { if (activa) { mide(); revisa(); } }, { passive: true, signal: senales.signal });
  cuerpo.addEventListener('click', clic);

  // Títulos de sección que van entrando: voltea a verlos.
  const titulos = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting && activa && scrollY > 80) objetivo = { el: e.target, hasta: ahora() + 1100 };
  }, { rootMargin: '-25% 0px -45% 0px' });
  document.querySelectorAll('main h2').forEach((h) => titulos.observe(h));

  // --- Encender, apagar, esconder -----------------------------------------------------------------------------
  function corre(): void {
    clearInterval(reloj);
    if (activa && !sinMover() && !document.hidden) reloj = window.setInterval(tic, 1000 / FPS);
    else if (activa) { accion = null; lienzo.style.transform = ''; host.classList.remove('entrando'); mirada = FRENTE; aire = 0; gesto = null; pintaSentada(); reloj = document.hidden ? 0 : window.setInterval(revisa, 1500); }
  }
  document.addEventListener('visibilitychange', () => { ultimo = ahora(); corre(); });
  quieto.addEventListener('change', corre);

  function pon(si: boolean, saluda: boolean): void {
    activa = si;
    if (interruptor) {
      interruptor.textContent = si ? interruptor.dataset.hide! : interruptor.dataset.show!;
      interruptor.hidden = false;
    }
    if (!si) {
      vista = 'fuera';
      accion = null; pendiente = null;
      coloca();
      clearInterval(reloj);
      setTimeout(() => { if (!activa) host.hidden = true; }, sinMover() ? 0 : 320);
      return;
    }
    host.hidden = false;
    mide();
    Promise.all([trae('mirada'), trae('cola'), trae('aire')]).then(() => {
      if (!activa) return;
      ultimo = ahora();
      pintado = '';
      vista = 'fuera';
      coloca();
      revisa();
      // Llega de la nada solo si su lugar está libre; si no, asoma las orejas desde abajo como en cualquier página.
      const llega = saluda && !sinMover() && (vista as Vista) === 'entera' ? 'entra-arriba' as const : null;
      if (!llega) {
        // Con el lugar ocupado, en la primera página se asoma un momento a ver quién llegó.
        if (saluda && !sinMover()) scrollT = ahora() + 2200;
        vista = 'fuera';
        coloca();
        pintaSentada();
        void host.offsetWidth; // que la subida se anime desde abajo
        host.classList.add('lista');
        revisa();
        corre();
      } else {
        trae(llega).then(() => {
          if (!activa) return;
          ctx!.clearRect(0, 0, lienzo.width, lienzo.height);
          // Primero arriba, fuera de la ventana y sin transición; luego se enciende.
          lienzo.style.transform = `translateY(${-innerHeight - REJILLA * s}px)`;
          void lienzo.offsetWidth;
          host.classList.add('entrando', 'lista');
          accion = { n: llega, i: 0, vueltas: 0, fin: () => haz('saludar') };
          corre();
        }).catch(() => { host.classList.add('lista'); pintaSentada(); corre(); });
      }
      // Lo que pide un clic, ya a la mano; el resto baja cuando toque.
      setTimeout(() => {
        if (!activa || sinMover() || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
        trae('rodar').catch(() => {});
        if (matchMedia('(hover: hover)').matches) for (const l of ['izq', 'der'] as const) for (const a of ['baja', 'media', 'alta'] as const) trae(`atrapa-${l}-${a}`).catch(() => {});
      }, 4000);
    }).catch(() => { host.hidden = true; });
  }
  const cambia = (si: boolean) => { guardaEscondida(almacen, !si); pon(si, si); };
  cerrar.addEventListener('click', (e) => { e.stopPropagation(); cambia(false); });
  interruptor?.addEventListener('click', () => cambia(!activa));

  // La primera página de la visita saluda; en las siguientes ya está sentada, y con un mensaje enviado saluda.
  let nueva = true;
  try { nueva = !sessionStorage.getItem('mrjalil:helyx-vio'); sessionStorage.setItem('mrjalil:helyx-vio', '1'); } catch { /* sin almacenamiento */ }
  pon(!escondida(almacen), nueva);
  if (activa && !nueva) setTimeout(() => { if (vista === 'entera' && libre()) haz(/\/contact\/sent/.test(location.pathname) ? 'saludar' : 'maullar'); }, 900);
}
