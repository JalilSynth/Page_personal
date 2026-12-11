/**
 * Tormentas solares del hero (2026-12-11): programador de eventos del Sol, sin three.
 * hero.ts copia el estado a uniforms; los shaders dibujan. Todo es función del reloj
 * del Sol (segundos), así que con reduced-motion (reloj quieto) el Sol queda estático.
 *
 * - Arcos (loops magnéticos): LOOPS ranuras; cada una nace, crece sobre el limbo, brilla
 *   y colapsa, y renace tras una pausa en otro ángulo. Varios vivos a la vez.
 * - Fulguración: destello breve en una región activa, con pulso de la corona.
 * - Eyección de masa coronal (CME): una burbuja de plasma que sale del borde, se expande
 *   y se desvanece hacia afuera.
 * Nunca todo a la vez: una fulguración no empieza durante el arranque de una CME ni a
 * menos de MIN_GAP s de ella, y nunca hay dos CME ni dos fulguraciones juntas.
 */

export const STORM = {
  loops: 4,
  loopDur: [7, 13] as const,
  loopGap: [0.6, 4] as const,
  loopHeight: [0.14, 0.34] as const, // radios solares sobre el limbo
  loopSpan: [0.16, 0.36] as const, // medio ancho angular (rad)
  flareEvery: [6, 15] as const,
  flareFirst: [2.5, 5] as const,
  flareDur: 2.6,
  cmeEvery: [20, 40] as const,
  cmeFirst: [7, 11] as const,
  cmeDur: 8,
  /** La CME de un clic es más rápida: la reacción se nota de inmediato. */
  cmeDurManual: 5.5,
  /** Separación mínima (s) entre el inicio de una fulguración y el de una CME. */
  minGap: 2.5,
  /** Clic en el Sol: espera mínima (s) entre reacciones. */
  cooldown: 1.5,
  /** Tras una reacción manual, ningún evento aleatorio empieza antes de esto (s). */
  calm: 4,
  /** Bajo este μ (coseno al centro del disco) el clic cuenta como limbo: sale una CME. */
  limbMu: 0.68, // ≈ el último cuarto del radio en pantalla
};

const TAU = Math.PI * 2;

export interface StormState {
  /** LOOPS × (ángulo, vida 0–1 o −1 si está apagada, altura, medio ancho). */
  loops: Float32Array;
  /** (ángulo, progreso 0–1, ancho relativo, activa 0/1). */
  cme: Float32Array;
  /** Intensidad de la fulguración en curso (0 si no hay). */
  flare: number;
  /** Cuenta de fulguraciones: cambia cuando empieza una (hero.ts elige la región activa). */
  flareId: number;
  /** Pulso de brillo de la corona (1 en reposo). */
  glow: number;
}

interface Slot { start: number; dur: number; angle: number; height: number; span: number }

export function createStorms(rand: () => number) {
  const rr = (a: number, b: number) => a + (b - a) * rand();
  const state: StormState = {
    loops: new Float32Array(STORM.loops * 4),
    cme: new Float32Array(4),
    flare: 0,
    flareId: 0,
    glow: 1,
  };
  let last = -Infinity;
  let slots: Slot[] = [];
  let flareAt = 0, cmeAt = 0, cmeAngle = 0, cmeWidth = 1, manualAt = -Infinity, flareGain = 1, cmeDur = STORM.cmeDur;

  const newLoop = (start: number): Slot => ({
    start, dur: rr(...STORM.loopDur), angle: rr(0, TAU), height: rr(...STORM.loopHeight), span: rr(...STORM.loopSpan),
  });
  /** Corre una fulguración fuera del arranque de la CME (y de su vecindad). */
  const clearOfCme = (at: number) => {
    const lo = cmeAt - STORM.minGap, hi = cmeAt + Math.max(STORM.minGap, STORM.cmeDur * 0.4);
    return at > lo && at < hi ? hi : at;
  };
  const reset = (t: number) => {
    // Arranque escalonado: a t el cielo ya tiene arcos a media vida (también el cuadro fijo).
    slots = Array.from({ length: STORM.loops }, (_, i) => {
      const s = newLoop(t);
      s.start = t - s.dur * [0.45, 0.2, 0.7, -0.15][i % 4]!;
      return s;
    });
    cmeAt = t + rr(...STORM.cmeFirst);
    cmeAngle = rr(0, TAU);
    cmeWidth = rr(0.8, 1.2);
    flareAt = clearOfCme(t + rr(...STORM.flareFirst));
  };

  const update = (t: number): StormState => {
    // primer cuadro, reloj que retrocede o salto largo (pestaña oculta): se reinicia limpio
    if (t < last || t - last > 30) reset(t);
    last = t;

    slots.forEach((s, i) => {
      if (t >= s.start + s.dur) {
        // siempre queda al menos un arco: si los demás están apagados, este renace ya
        const alive = slots.some((o, j) => j !== i && t >= o.start && t < o.start + o.dur);
        slots[i] = s = newLoop(t + (alive ? rr(...STORM.loopGap) : 0));
      }
      const life = (t - s.start) / s.dur;
      const o = i * 4;
      state.loops[o] = s.angle;
      state.loops[o + 1] = life >= 0 && life < 1 ? life : -1;
      state.loops[o + 2] = s.height;
      state.loops[o + 3] = s.span;
    });

    if (t >= cmeAt + cmeDur) {
      cmeAt = t + rr(...STORM.cmeEvery);
      cmeDur = STORM.cmeDur;
      cmeAngle = rr(0, TAU);
      cmeWidth = rr(0.8, 1.2);
      flareAt = clearOfCme(flareAt);
    }
    const p = (t - cmeAt) / cmeDur;
    const on = p >= 0 && p < 1;
    state.cme[0] = cmeAngle;
    state.cme[1] = on ? p : 0;
    state.cme[2] = cmeWidth;
    state.cme[3] = on ? 1 : 0;

    if (t >= flareAt + STORM.flareDur) { flareAt = clearOfCme(t + rr(...STORM.flareEvery)); flareGain = 1; }
    const f = (t - flareAt) / STORM.flareDur;
    if (f >= 0 && f < 1) {
      if (state.flare === 0) state.flareId++;
      // subida casi instantánea y caída lenta, con un segundo latido
      state.flare = Math.max(1e-3, flareGain * Math.min(1, f / 0.08) * Math.exp(-f * 3.2) * (1 + 0.35 * Math.sin(f * 14)));
    } else state.flare = 0;
    state.glow = 1 + 0.9 * state.flare + (on ? 0.25 * Math.sin(Math.PI * Math.min(p * 3, 1)) : 0);
    return state;
  };

  /**
   * Clic en el Sol: fulguración inmediata (más fuerte) en el punto tocado; si el punto está cerca del
   * limbo (μ < limbMu), además una CME y un arco que brotan en esa dirección (ángulo en el plano de la
   * corona). Devuelve false si está en espera (cooldown). Los eventos aleatorios se recorren para que no
   * se amontonen con la reacción.
   */
  const trigger = (t: number, angle: number, mu: number): boolean => {
    if (t - manualAt < STORM.cooldown) return false;
    if (t < last || t - last > 30) update(t);
    manualAt = t;
    flareAt = t;
    flareGain = 1.35;
    state.flareId++;
    state.flare = 1e-3; // la cuenta ya cambió: update no la vuelve a sumar
    const limb = mu < STORM.limbMu;
    if (limb) {
      cmeAt = t;
      cmeDur = STORM.cmeDurManual;
      cmeAngle = angle;
      cmeWidth = rr(0.9, 1.15);
      // un arco nuevo en la ranura más cercana a su fin
      let k = 0, best = -Infinity;
      slots.forEach((s, i) => { const life = (t - s.start) / s.dur; if (life > best) { best = life; k = i; } });
      slots[k] = { ...newLoop(t), angle: angle + rr(-0.15, 0.15) };
    } else if (cmeAt + cmeDur > t && cmeAt < t + STORM.calm) {
      // una CME aleatoria que iba a empezar (o empezaba) justo ahora espera
      if (cmeAt > t) cmeAt = t + STORM.calm + rr(0, 3);
    }
    return true;
  };
  /** Después de la fulguración manual, la siguiente aleatoria espera al menos `calm` s. */
  const origUpdate = update;
  const guarded = (t: number): StormState => {
    const st = origUpdate(t);
    if (flareAt > manualAt && flareAt < manualAt + STORM.flareDur + STORM.calm && manualAt > -Infinity && flareAt !== manualAt) {
      flareAt = manualAt + STORM.flareDur + STORM.calm + rr(0, 2);
    }
    if (cmeAt > manualAt && cmeAt < manualAt + STORM.calm && cmeAt !== manualAt) cmeAt = manualAt + STORM.calm + rr(0, 3);
    return st;
  };

  return { state, update: guarded, trigger, /** Para pruebas. */ next: () => ({ flareAt, cmeAt }) };
}
