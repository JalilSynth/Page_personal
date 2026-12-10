/**
 * Sucesos raros del cielo del hero como procesos de Poisson independientes.
 * El intervalo medio en pantalla comprime la rareza real sin cambiar el orden:
 *   T_pantalla = 20 s · (T_real / 8 min)^0.25
 *
 * Rarezas reales (a simple vista, cielo oscuro), con fuentes en
 * docs/features/2026-11-28-hero-3d.md. Son órdenes de magnitud: varían con el
 * sitio, la hora y la temporada.
 *
 * Desde 2026-12-10 (cielo real) ya no hay meteoros, bólidos ni satélites: la
 * cámara está a 2.7 UA y esos son fenómenos de la atmósfera y de la órbita
 * terrestre. Quedan cometas, novas y supernovas (decisión de Jalil).
 */
import { rng } from './sky';

export type SkyEventId = 'comet' | 'nova' | 'supernova';

export interface SkyEvent {
  id: SkyEventId;
  /** Intervalo medio real a simple vista (minutos). */
  realMinutes: number;
}

const HOUR = 60;
const YEAR = 365.25 * 24 * HOUR;

export const SKY_EVENTS: SkyEvent[] = [
  { id: 'comet', realMinutes: YEAR }, // cometas tenues a simple vista: casi uno al año (Astronomy)
  { id: 'nova', realMinutes: 2 * YEAR }, // 47 novas a simple vista en 112 años (Space.com)
  { id: 'supernova', realMinutes: 200 * YEAR }, // 5 vistas en el último milenio (Universe Today)
];

export const screenMean = (realMinutes: number) => 20 * (realMinutes / 8) ** 0.25;

/** Programa sucesos con semilla fija; `tick` devuelve los que tocan en este frame. */
export class SkyScheduler {
  private clock = 0;
  private next = new Map<SkyEventId, number>();
  private rand: () => number;

  constructor(seed = 20261128, public events: SkyEvent[] = SKY_EVENTS) {
    this.rand = rng(seed);
    for (const e of events) this.next.set(e.id, this.wait(e));
  }

  private wait(e: SkyEvent) {
    return -screenMean(e.realMinutes) * Math.log(1 - this.rand());
  }

  tick(dt: number): SkyEventId[] {
    this.clock += dt;
    const fired: SkyEventId[] = [];
    for (const e of this.events) {
      if (this.clock >= this.next.get(e.id)!) {
        fired.push(e.id);
        this.next.set(e.id, this.clock + this.wait(e));
      }
    }
    return fired;
  }
}
