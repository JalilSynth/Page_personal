import { describe as suite, expect, it } from 'vitest';
import { products } from './tierra-alta';
import { LOOK, ORBIT, atZoomLimit, cameraPos, clampOrbit, describe, fitDistance, has3d, keyOrbit, pinchFactor, rotateBy, wheelFactor, zoomBy } from './tierra-alta-orbit';

const home = ORBIT.home;

suite('visor 3D de Tierra Alta', () => {
  it('las doce piezas del catálogo traen modelo; los textiles, su trama', () => {
    expect(products.every(has3d)).toBe(true);
    expect(Object.keys(LOOK)).toHaveLength(products.length);
    for (const p of products) expect(!!LOOK[p.slug]!.weave).toBe(p.category === 'textiles');
  });

  it('la inclinación y el zoom se quedan en sus límites; el giro da la vuelta', () => {
    const o = clampOrbit({ theta: 7, phi: 3, zoom: 9 });
    expect(o.phi).toBe(ORBIT.phiMax);
    expect(o.zoom).toBe(ORBIT.zoomMax);
    expect(o.theta).toBeCloseTo(7 - 2 * Math.PI);
    expect(clampOrbit({ theta: 0, phi: -1, zoom: 0 })).toMatchObject({ phi: ORBIT.phiMin, zoom: ORBIT.zoomMin });
  });

  it('arrastrar a lo ancho da casi una vuelta y hacia abajo inclina hacia arriba', () => {
    const r = rotateBy(home, 100, 0, 400, 400);
    expect(r.theta).toBeLessThan(home.theta);
    expect(rotateBy(home, 0, 40, 400, 400).phi).toBeLessThan(home.phi);
    expect(rotateBy(home, 0, 0, 0, 0)).toEqual(clampOrbit(home));
  });

  it('rueda, pellizco y botones acercan y alejan', () => {
    expect(wheelFactor(-100)).toBeLessThan(1);
    expect(wheelFactor(100)).toBeGreaterThan(1);
    expect(wheelFactor(3, 1)).toBeCloseTo(wheelFactor(48));
    expect(pinchFactor(100, 200)).toBe(0.5); // dedos que se separan = acercar
    expect(pinchFactor(0, 200)).toBe(1);
    expect(zoomBy(home, 0.5).zoom).toBe(0.5);
    expect(zoomBy(home, Number.NaN).zoom).toBe(1);
  });

  it('en el límite del zoom la rueda deja de capturarse (la página vuelve a desplazarse)', () => {
    const near = { ...home, zoom: ORBIT.zoomMin };
    expect(atZoomLimit(near, 0.9)).toBe(true);
    expect(atZoomLimit(near, 1.1)).toBe(false);
    expect(atZoomLimit({ ...home, zoom: ORBIT.zoomMax }, 1.1)).toBe(true);
  });

  it('teclado: flechas, + y −, Inicio; otras teclas no son del visor', () => {
    expect(keyOrbit(home, 'ArrowLeft')!.theta).toBeCloseTo(home.theta + ORBIT.keyAngle);
    expect(keyOrbit(home, 'ArrowRight', true)!.theta).toBeCloseTo(home.theta - 3 * ORBIT.keyAngle);
    expect(keyOrbit(home, 'ArrowUp')!.phi).toBeLessThan(home.phi);
    expect(keyOrbit(home, '+')!.zoom).toBeLessThan(1);
    expect(keyOrbit(home, '-')!.zoom).toBeGreaterThan(1);
    expect(keyOrbit({ theta: 2, phi: 0.3, zoom: 0.5 }, 'Home')).toEqual(home);
    expect(keyOrbit(home, 'Tab')).toBeNull();
    expect(keyOrbit(home, 'Enter')).toBeNull();
  });

  it('la pieza cabe entera en vertical y en horizontal', () => {
    const r = 1;
    const d = fitDistance(r, 30, 1);
    expect(Math.asin(r / d)).toBeLessThan((15 * Math.PI) / 180);
    const narrow = fitDistance(r, 30, 0.6);
    expect(narrow).toBeGreaterThan(d); // un visor angosto se aleja
  });

  it('la cámara queda a la distancia pedida y arriba de la mesa', () => {
    const p = cameraPos(home, 5, [0, 1, 0]);
    expect(Math.hypot(p[0], p[1] - 1, p[2])).toBeCloseTo(5);
    expect(p[1]).toBeGreaterThan(1);
    const front = cameraPos({ theta: 0, phi: Math.PI / 2, zoom: 1 }, 4, [0, 0, 0]);
    expect(front[2]).toBeCloseTo(4);
  });

  it('describe la vista en español', () => {
    expect(describe({ theta: 0, phi: 1, zoom: 1 })).toBe('Vista de frente, un poco desde arriba, zoom 100 %');
    expect(describe({ theta: Math.PI, phi: 0.3, zoom: 0.5 })).toBe('Vista por detrás, desde arriba, zoom 200 %');
  });
});
