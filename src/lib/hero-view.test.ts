/**
 * El póster calculado debe dibujar el primer cuadro de la escena: misma cámara (contra three.js),
 * mismo encuadre de Júpiter y mismas semillas en el mismo orden que el armado original de hero.ts.
 */
import { describe, expect, it } from 'vitest';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { rng } from './sky';
import { BELT_W0, CAM_AU, PLANETS, dayAt, dist, frameElongation, longitude, size } from './orbits';
import { CAM_H, FOV, H, RC, SCENE_SEED, cameraTarget, frameCamLon, haloFit, makeCam, rayAt, sceneSeeds, toScreen, type V3 } from './hero-view';

/** La cámara como la arma hero.ts (fit + setFrame). */
function threeCam(cw: number, ch: number, fh: number) {
  const pcam = new PerspectiveCamera(FOV, cw / fh, 0.3, 200);
  if (fh < ch) pcam.setViewOffset(cw, fh, 0, 0, cw, ch);
  pcam.updateProjectionMatrix();
  pcam.position.set(0, CAM_H, RC);
  const half = Math.atan((Math.tan(MathUtils.degToRad(FOV / 2)) * cw) / fh);
  const target0 = new Vector3(-RC * Math.tan(half * (cw > fh ? 0.52 : 0.1)), -1.2, 0);
  pcam.lookAt(target0);
  pcam.updateProjectionMatrix();
  pcam.updateMatrixWorld();
  return { pcam, target0 };
}

const SIZES: [number, number, number][] = [
  [390, 440, 440], // móvil, franja inicial
  [412, 440, 440],
  [1280, 736, 736], // escritorio
  [1440, 819, 819],
  [390, 760, 440], // móvil alejándose (vista desplazada)
];

describe('cámara del hero sin three.js', () => {
  it('el punto de mira es el mismo que el de hero.ts', () => {
    for (const [cw, , fh] of SIZES) {
      const { target0 } = threeCam(cw, fh, fh);
      expect(cameraTarget(cw, fh)).toEqual([target0.x, target0.y, target0.z]);
    }
  });

  it('proyecta igual que PerspectiveCamera.project (también detrás de la cámara)', () => {
    const pts: V3[] = [[0, 0, 0], [3, 0, -2], [-14, 0, 5], [10, 1, 12], [0, 0, 20], [-4, 2.6, 9], [6, -0.2, 9.5]];
    for (const [cw, ch, fh] of SIZES) {
      const { pcam } = threeCam(cw, ch, fh);
      const c = makeCam(cw, ch, fh, cameraTarget(cw, fh));
      for (const p of pts) {
        const v = new Vector3(...p).project(pcam);
        const s = toScreen(c, p);
        expect(s.x).toBeCloseTo(((v.x + 1) / 2) * cw, 6);
        expect(s.y).toBeCloseTo(((1 - v.y) / 2) * ch, 6);
      }
    }
  });

  it('el rayo de un px vuelve a caer en ese px', () => {
    const c = makeCam(390, 440, 440, cameraTarget(390, 440));
    for (const [sx, sy] of [[10, 10], [200, 300], [389, 1]]) {
      const d = rayAt(c, sx!, sy!);
      const p: V3 = [c.pos[0] + d[0] * 7, c.pos[1] + d[1] * 7, c.pos[2] + d[2] * 7];
      const s = toScreen(c, p);
      expect(s.x).toBeCloseTo(sx!, 6);
      expect(s.y).toBeCloseTo(sy!, 6);
    }
  });

  it('encuadra a Júpiter igual que frameJupiter de hero.ts', () => {
    const start = new Date('2026-12-12T10:00:00Z');
    const JUP = PLANETS.find((p) => p.id === 'jupiter')!;
    for (const [cw, ch, fh] of SIZES) {
      for (const plate of [null, { x: 20, y: 300, w: 350, h: 400 }, { x: 144, y: 231, w: 640, h: 494 }]) {
        const { pcam } = threeCam(cw, ch, fh);
        const jp = new Vector3(), toSun = new Vector3(), toJ = new Vector3();
        const pxPerUnit = fh / 2 / Math.tan(MathUtils.degToRad(FOV / 2));
        const probe = (e: number) => {
          jp.set(dist(JUP.a) * Math.sin(Math.PI + e), 0, dist(JUP.a) * Math.cos(Math.PI + e));
          toJ.copy(jp).sub(pcam.position);
          const eps = toSun.copy(pcam.position).negate().angleTo(toJ);
          const r = (size(JUP.R) / toJ.length()) * pxPerUnit;
          jp.project(pcam);
          const y = ((1 - jp.y) / 2) * ch;
          return { eps, inside: Math.abs(jp.x) <= 1 && y >= 0 && y <= fh, x: ((jp.x + 1) / 2) * cw, y, r };
        };
        const want = longitude(JUP, dayAt(start, 0)) + MathUtils.radToDeg(Math.PI + frameElongation(probe, plate));
        const got = frameCamLon(makeCam(cw, ch, fh, cameraTarget(cw, fh)), plate, start);
        expect(got).toBeCloseTo(want, 6);
      }
    }
  });

  it('el radio del Sol en px es el de fitHalo', () => {
    const c = makeCam(390, 440, 440, cameraTarget(390, 440));
    const h = haloFit(c, 1.1, true, null);
    expect(h.px).toBeCloseTo((440 / 2 / Math.tan(MathUtils.degToRad(FOV / 2))) * (1.1 / Math.hypot(0, CAM_H, RC)), 9);
    expect(h.haloScale).toBe(1.5);
  });
});

describe('semillas de la escena', () => {
  it('salen en el mismo orden que el armado original de hero.ts', () => {
    for (const small of [true, false]) {
      // Copia literal del armado anterior (2026-12-12): manchas, deriva, cinturón, carriles, cráteres.
      const rand = rng(SCENE_SEED);
      const rr = (a: number, b: number) => a + (b - a) * rand();
      const N = small ? 4 : 7, BELT = small ? 120 : 220;
      const spots = Array.from({ length: 5 }, () => [rr(-1, 1), rr(-0.35, 0.35), rr(-1, 1)]);
      const spotDrift = spots.map(() => rr(-0.03, 0.03));
      const belt = Array.from({ length: BELT }, () => {
        const r = dist(rr(2.15, 3.3));
        return { r, th: rr(0, 2 * Math.PI), y: rr(-0.22, 0.22) * (1 + rand()), size: rr(0.022, 0.06), w: BELT_W0 * (r / dist(CAM_AU)) ** -1.5, ax: [rr(-1, 1), rr(-1, 1), rr(-1, 1)], spin: rr(0.3, 1.4), sq: [rr(0.75, 1.25), rr(0.75, 1.25), rr(0.75, 1.25)] };
      });
      const K = H / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));
      const PITCH = Math.atan2(CAM_H + 1.2, RC);
      const lanes: { y: number; vx: number }[] = [];
      const sizes: number[] = [];
      for (let i = 0; i < N; i++) {
        const depth = MathUtils.lerp(5.4, 3.5, (i + rr(0.1, 0.9)) / N);
        sizes.push((rr(0.035, 0.06) * K) / depth);
        lanes.push({ y: -K * Math.tan(Math.atan2(CAM_H, depth) - PITCH), vx: (-BELT_W0 * RC * K) / depth });
      }
      const craters = Array.from({ length: N }, () => Array.from({ length: 3 + Math.floor(rand() * 4) }, () => ({ c: [rr(-1, 1), rr(-1, 1), rr(-1, 1)], R: rr(0.25, 0.52), d: rr(0.16, 0.28) })));
      const after = rand();

      const r2 = rng(SCENE_SEED);
      const s = sceneSeeds(r2, small);
      expect(s.spots).toEqual(spots);
      expect(s.spotDrift).toEqual(spotDrift);
      expect(s.belt).toEqual(belt);
      expect(s.lanes).toEqual(lanes);
      expect(s.sizes).toEqual(sizes);
      expect(s.craters).toEqual(craters);
      expect(r2()).toBe(after); // la escena sigue con el mismo generador
    }
  });
});
