/**
 * Sucesos raros del cielo del hero como procesos de Poisson independientes.
 * El intervalo medio en pantalla comprime la rareza real sin cambiar el orden:
 *   T_pantalla = 20 s · (T_real / 8 min)^0.25
 *
 * Las rarezas reales son órdenes de magnitud de la spec y están pendientes de
 * confirmar con fuentes (docs/features/2026-11-28-hero-3d.md); por eso el HUD
 * solo nombra el suceso y todavía no muestra su rareza real.
 */
import { rng } from './sky';

export type SkyEventId = 'meteor' | 'satellite' | 'bolide' | 'comet' | 'nova' | 'supernova';

export interface SkyEvent {
  id: SkyEventId;
  /** Intervalo medio real a simple vista (minutos). */
  realMinutes: number;
}

const HOUR = 60;
const YEAR = 365.25 * 24 * HOUR;

export const SKY_EVENTS: SkyEvent[] = [
  { id: 'meteor', realMinutes: 8 },
  { id: 'satellite', realMinutes: 15 },
  { id: 'bolide', realMinutes: 200 * HOUR },
  { id: 'comet', realMinutes: YEAR },
  { id: 'nova', realMinutes: 1.5 * YEAR },
  { id: 'supernova', realMinutes: 300 * YEAR },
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
