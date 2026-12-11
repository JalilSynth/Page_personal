/**
 * Movimiento de «Academia Polar» (sitio de muestra), en un módulo aparte que el script principal carga DESPUÉS de `load` y en
 * reposo. Tres piezas, todas opcionales (cada una solo corre si la página trae su marcado):
 *  1. Ruta del temario: el trazo SVG se dibuja con el scroll (stroke-dashoffset) y las estrellas se encienden al alcanzarlas.
 *  2. Calendario: la barra de lugares libres de cada grupo se llena una sola vez al entrar en pantalla (scaleX).
 *  3. Mini quiz: comprobar, mostrar la respuesta (región viva) y resumir. No guarda nada (ni localStorage ni peticiones).
 * El HTML y el CSS ya traen el estado FINAL; aquí solo se pone el estado «previo» de lo que está debajo del pliegue, justo
 * antes de animarlo. Con prefers-reduced-motion no se anima nada. Con la pestaña oculta se pausa todo. Los observadores se
 * desconectan en cuanto terminan.
 */
import { CAPACIDAD } from '../lib/academia-polar-cupo';
import { avanceRuta, desfaseTrazo, hitoEncendido } from '../lib/academia-polar-ruta';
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

/* ---------- 1. Ruta del temario ---------- */
function ruta(el: HTMLElement): Cierre | null {
  const svg = el.querySelector<SVGSVGElement>('.ruta__svg');
  const trazo = el.querySelector<SVGPathElement>('[data-trazo]');
  const estrellas = [...el.querySelectorAll<HTMLElement>('[data-estrella]')];
  // Solo se anima si la ruta aún está debajo del pliegue: si ya se ve, se deja completa (sin parpadeo ni CLS).
  if (!svg || !trazo || estrellas.length < 2 || el.getBoundingClientRect().top <= innerHeight) return null;

  let ys: number[] = [];
  const medir = () => {
    const base = el.getBoundingClientRect().top;
    ys = estrellas.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - base; });
    // El trazo va del centro de la primera estrella al de la última.
    svg.style.top = `${ys[0]}px`;
    svg.style.height = `${(ys[ys.length - 1] ?? 0) - (ys[0] ?? 0)}px`;
  };
  medir();
  // Estado «previo»: trazo oculto y estrellas apagadas (se ajusta en el primer cuadro).
  trazo.setAttribute('stroke-dasharray', '1');
  trazo.setAttribute('stroke-dashoffset', '1');
  for (const s of estrellas) s.dataset.lit = 'no';

  let activo = false;
  let pendiente = 0;
  let hecho = false;

  const pintar = () => {
    pendiente = 0;
    if (hecho) return;
    // La «punta» del trazo va a 65 % de la altura de la ventana.
    const punta = innerHeight * 0.65 - el.getBoundingClientRect().top;
    const primero = ys[0] ?? 0;
    const ultimo = ys[ys.length - 1] ?? 0;
    const p = avanceRuta(punta, primero, ultimo);
    trazo.setAttribute('stroke-dashoffset', String(desfaseTrazo(p)));
    estrellas.forEach((s, i) => {
      const v = hitoEncendido(punta, ys[i] ?? Infinity) ? 'yes' : 'no';
      if (s.dataset.lit !== v) s.dataset.lit = v;
    });
    if (p >= 1) terminar();
  };
  const pedir = () => { if (!pendiente && !hecho) pendiente = requestAnimationFrame(pintar); };
  const conectar = () => {
    if (activo) return;
    activo = true;
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir, { passive: true });
    pedir();
  };
  const desconectar = () => {
    activo = false;
    removeEventListener('scroll', pedir);
    removeEventListener('resize', pedir);
    cancelAnimationFrame(pendiente);
    pendiente = 0;
  };
  const alCambiarVisibilidad = () => {
    if (document.hidden) { cancelAnimationFrame(pendiente); pendiente = 0; } else if (activo) pedir();
  };

  const io = new IntersectionObserver((entradas) => {
    const e = entradas[entradas.length - 1];
    if (e?.isIntersecting) { conectar(); return; }
    // Al salir de pantalla (incluso de un salto) se pinta una última vez para no dejar el trazo a medias.
    if (activo) pintar();
    desconectar();
  });
  const ro = new ResizeObserver(() => { medir(); pedir(); });

  function terminar() {
    if (hecho) return;
    hecho = true;
    desconectar();
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    trazo!.setAttribute('stroke-dashoffset', '0');
    for (const s of estrellas) s.dataset.lit = 'yes';
  }

  io.observe(el);
  ro.observe(el);
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  return terminar;
}

/* ---------- 2. Lugares libres del calendario ---------- */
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

/* ---------- 3. Mini quiz ---------- */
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
  const r = document.querySelector<HTMLElement>('[data-ruta]');
  const c = document.querySelector<HTMLElement>('[data-cupo]');
  for (const cierre of [r && ruta(r), c && cupos(c)]) if (cierre) cierres.push(cierre);
}
// Si la persona activa «reducir movimiento» con la página abierta, todo pasa a su estado final.
sinMovimiento.addEventListener('change', (e) => { if (e.matches) for (const c of cierres) c(); });
document.documentElement.dataset.plMotion = sinMovimiento.matches ? 'reducido' : 'listo';
