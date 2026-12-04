/**
 * Alejamiento de la cámara ligado al scroll (2026-12-04). Chunk perezoso: lo
 * importa hero.ts la primera vez que el progreso pasa de 0.
 * Spec: docs/design/2026-11-26-direccion-unsc.md («Alejamiento con el scroll»).
 *
 * No importa `three`: recibe de hero.ts las clases que usa (ZoomCtx.make), así
 * three sigue en un solo chunk y este pesa solo su propia lógica.
 *
 * Recorrido (p ∈ [0, 1]):
 *   - distancia al Sol D(p) = D0·(D1/D0)^p, elevación 14° → 24° (34° en vertical), mira del encuadre inicial al Sol;
 *   - D1 = menor distancia con la órbita de Neptuno y el Sol dentro del 84 % del área visible;
 *   - el marco (franja dibujada) crece del inicial al alto visible en p 0.15–0.6;
 *   - cinturón instanciado hasta p 0.6; anillo de polvo estático desde p 0.3;
 *   - etiquetas en p 0.4–0.65.
 *
 * Congelada (prefers-reduced-motion, ZoomCtx.frozen): sin recorrido; se dibuja
 * directo la vista final, con el Sol al centro del área libre de texto y la
 * órbita de Neptuno dentro del FIT de esa área. Las etiquetas no salen de ella.
 */
import type { BufferGeometry, Color, Float32BufferAttribute, Mesh, Object3D, PerspectiveCamera, Points, PointsMaterial, Scene, Vector3 } from 'three';
import { dist, PLANETS, SUN_R } from '../lib/orbits';
import { labelWidth, placeLabels, type LabelIn } from '../lib/labels';
import { rng } from '../lib/sky';

export interface ZoomCtx {
  pcam: PerspectiveCamera;
  solar: Scene;
  corona: Mesh;
  canvas: HTMLCanvasElement;
  /** Punto de mira del encuadre inicial. */
  target0: Vector3;
  RC: number;
  CAM_H: number;
  small: boolean;
  names: Record<string, string>;
  planets: { id: string; size: number; obj: Object3D }[];
  belt: Object3D[];
  rock: Color;
  /** Canvas (w × h) y alto del marco inicial. */
  frame: () => { w: number; h: number; f0: number };
  setFrame: (fh: number) => void;
  /** Congelada (reduced-motion): el bloque de texto del hero, para encuadrar en el área libre. Si no, null. */
  frozen: HTMLElement | null;
  make: {
    Vector3: typeof Vector3;
    Points: typeof Points;
    PointsMaterial: typeof PointsMaterial;
    BufferGeometry: typeof BufferGeometry;
    Float32BufferAttribute: typeof Float32BufferAttribute;
  };
}

export interface ZoomHandle {
  resize(): void;
  update(p: number): void;
  destroy(): void;
}

/** Elevación final: 24° en pantallas apaisadas; 34° en verticales, donde manda el ancho y sobra alto. */
const B1_WIDE = (24 * Math.PI) / 180;
const B1_TALL = (34 * Math.PI) / 180;
const FIT = 0.84;
const ss = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const NS = 'http://www.w3.org/2000/svg';

type Box = { x: number; y: number; w: number; h: number };

/** Área del canvas (px) libre de texto: a la derecha del texto o encima (móvil). */
function freeArea(canvas: HTMLElement, inner: HTMLElement): Box {
  const c = canvas.getBoundingClientRect();
  // .hero__inner ocupa todo el ancho de la columna: cuenta la caja de sus hijos (placa y HUD).
  const t = { top: Infinity, bottom: -Infinity, right: -Infinity };
  for (const e of inner.children) {
    const r = e.getBoundingClientRect();
    if (!r.width) continue;
    t.top = Math.min(t.top, r.top);
    t.bottom = Math.max(t.bottom, r.bottom);
    t.right = Math.max(t.right, r.right);
  }
  const all = { x: 0, y: 0, w: c.width, h: c.height };
  if (t.top >= c.bottom || t.bottom <= c.top || t.right <= c.left) return all;
  const right = { x: t.right - c.left + 24, y: 0, w: c.right - t.right - 40, h: c.height };
  const above = { x: 0, y: 0, w: c.width, h: t.top - c.top - 16 };
  const room = (r: Box) => Math.min(r.w, r.h);
  const best = room(right) >= room(above) ? right : above;
  return room(best) >= 160 ? best : all;
}

export function createZoom(c: ZoomCtx): ZoomHandle {
  const { pcam, make } = c;
  const D0 = Math.hypot(c.RC, c.CAM_H);
  const B0 = Math.atan2(c.CAM_H, c.RC);
  const RN = dist(PLANETS[PLANETS.length - 1]!.a);
  const ORIGIN = new make.Vector3();
  const tgt = new make.Vector3();
  const pt = new make.Vector3();
  const sv = new make.Vector3();
  let D1 = D0 * 8;
  let B1 = B1_WIDE;
  let vis = 1;
  let w = 1, h = 1, f0 = 1;
  /** Congelada: área libre y corrimiento del centro de proyección hacia ella. */
  let rect = { x: 0, y: 0, w: 1, h: 1 };
  let ox = 0, oy = 0;

  // ---------- anillo de polvo: el cinturón visto de lejos, estático y sin física ----------
  const rand = rng(27182818);
  const n = c.small ? 500 : 900;
  const pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = dist(2.15 + 1.15 * rand());
    const th = rand() * 2 * Math.PI;
    pos.push(r * Math.sin(th), (rand() - 0.5) * 0.5, r * Math.cos(th));
  }
  const dustGeo = new make.BufferGeometry();
  dustGeo.setAttribute('position', new make.Float32BufferAttribute(pos, 3));
  const dustMat = new make.PointsMaterial({ color: c.rock, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
  const dust = new make.Points(dustGeo, dustMat);
  dust.visible = false;
  c.solar.add(dust);

  // ---------- etiquetas HUD (SVG encima del canvas, decorativas) ----------
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'hero__labels');
  svg.setAttribute('aria-hidden', 'true');
  const FONT = c.small ? 10 : 11;
  const LH = FONT + 4;
  // Prioridad: de fuera hacia dentro (los interiores, apiñados junto al Sol, toman lo que queda).
  const tags = [...c.planets].reverse().map((q) => {
    const g = document.createElementNS(NS, 'g');
    const lead = document.createElementNS(NS, 'line');
    const ring = document.createElementNS(NS, 'circle');
    const text = document.createElementNS(NS, 'text');
    const name = (c.names[q.id] ?? q.id).toUpperCase();
    text.textContent = name;
    g.append(lead, ring, text);
    svg.append(g);
    return { q, g, lead, ring, text, w: labelWidth(name, FONT) };
  });
  c.canvas.after(svg);
  const prev: Record<string, number> = {};
  let shown = -1;

  const layout = (fh: number, area = { x: 4, y: 4, w: w - 8, h: fh - 8 }) => {
    const ppu = fh / 2 / Math.tan((pcam.fov * Math.PI) / 360);
    /** Posición en px del canvas y distancia a lo largo de la mirada (u). */
    const toPx = (v: Vector3) => {
      const d = -pt.copy(v).applyMatrix4(pcam.matrixWorldInverse).z;
      sv.copy(v).project(pcam);
      return { x: ((sv.x + 1) / 2) * w, y: ((1 - sv.y) / 2) * h, d, ok: sv.z < 1 && d > 0 };
    };
    const sun = toPx(ORIGIN);
    const sr = (SUN_R * 1.6 * ppu) / Math.max(sun.d, 1e-3);
    const items: (LabelIn & { i: number })[] = [];
    tags.forEach((t, i) => {
      const s = toPx(t.q.obj.position);
      const inFrame = s.ok && s.x >= 0 && s.x <= w && s.y >= 0 && s.y <= fh;
      t.g.style.display = inFrame ? '' : 'none';
      if (!inFrame) return;
      const r = Math.max(5, (t.q.size * (t.q.id === 'saturn' ? 2.25 : 1) * ppu) / s.d + 3); // Saturno: con anillos
      t.ring.setAttribute('cx', s.x.toFixed(1));
      t.ring.setAttribute('cy', s.y.toFixed(1));
      t.ring.setAttribute('r', r.toFixed(1));
      items.push({ id: t.q.id, x: s.x, y: s.y, r, w: t.w, h: LH, i });
    });
    const out = placeLabels(items, area, sun.ok ? [{ x: sun.x - sr, y: sun.y - sr, w: 2 * sr, h: 2 * sr }] : [], prev);
    out.forEach((o, j) => {
      const t = tags[items[j]!.i]!;
      prev[o.id] = o.k;
      t.text.setAttribute('x', o.x.toFixed(1));
      t.text.setAttribute('y', (o.y + LH - 4).toFixed(1));
      if (o.lead) {
        t.lead.style.display = '';
        t.lead.setAttribute('x1', o.lead[0].toFixed(1));
        t.lead.setAttribute('y1', o.lead[1].toFixed(1));
        t.lead.setAttribute('x2', o.lead[2].toFixed(1));
        t.lead.setAttribute('y2', o.lead[3].toFixed(1));
      } else t.lead.style.display = 'none';
    });
  };

  const pose = (cam: PerspectiveCamera, s: number) => {
    const D = D0 * (D1 / D0) ** s;
    const b = B0 + (B1 - B0) * s;
    cam.position.set(0, D * Math.sin(b), D * Math.cos(b));
    cam.lookAt(tgt.lerpVectors(c.target0, ORIGIN, ss(s, 0, 1)));
    cam.near = (0.3 * D) / D0;
    cam.far = Math.max(200, 2 * D + 80);
    return D;
  };

  /**
   * Menor D1 en el que la órbita de Neptuno y el Sol caben en el FIT del área visible
   * (congelada: en el FIT del área libre, con el Sol corrido a su centro).
   */
  const fitD1 = () => {
    const t = pcam.clone();
    t.clearViewOffset();
    t.aspect = w / vis;
    if (c.frozen) t.setViewOffset(w, h, ox, oy, w, h);
    const ok = (D: number) => {
      D1 = D;
      pose(t, 1);
      t.updateProjectionMatrix();
      t.updateMatrixWorld();
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * 2 * Math.PI;
        pt.set(RN * Math.sin(a), 0, RN * Math.cos(a)).project(t);
        if (c.frozen) {
          const x = ((pt.x + 1) / 2) * w - (rect.x + rect.w / 2), y = ((1 - pt.y) / 2) * h - (rect.y + rect.h / 2);
          if (Math.abs(x) > (FIT * rect.w) / 2 || Math.abs(y) > (FIT * rect.h) / 2) return false;
        } else if (Math.abs(pt.x) > FIT || Math.abs(pt.y) > FIT) return false;
      }
      return true;
    };
    let lo = D0 * 1.5, hi = 2000;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      if (ok(mid)) hi = mid;
      else lo = mid;
    }
    D1 = hi;
  };

  return {
    resize() {
      ({ w, h, f0 } = c.frame());
      // Alto visible con la escena pegada bajo el encabezado.
      const stage = c.canvas.parentElement!;
      const top = parseFloat(getComputedStyle(stage).top) || 0;
      vis = Math.max(f0, Math.min(h, innerHeight - top));
      B1 = w < vis ? B1_TALL : B1_WIDE;
      if (c.frozen) {
        vis = h;
        rect = freeArea(c.canvas, c.frozen);
        B1 = rect.w < rect.h ? B1_TALL : B1_WIDE;
        ox = w / 2 - (rect.x + rect.w / 2);
        oy = h / 2 - (rect.y + rect.h / 2);
      }
      fitD1();
    },
    update(p) {
      if (c.frozen) {
        // Congelada: la vista final de una vez, corrida hacia el área libre.
        pose(pcam, 1);
        c.setFrame(h);
        pcam.setViewOffset(w, h, ox, oy, w, h);
        pcam.updateProjectionMatrix();
        pcam.updateMatrixWorld();
        c.corona.quaternion.copy(pcam.quaternion);
        for (const b of c.belt) b.visible = false;
        dust.visible = true;
        dustMat.opacity = 0.45;
        svg.style.visibility = 'visible';
        layout(h, { x: rect.x + 4, y: rect.y + 4, w: rect.w - 8, h: rect.h - 8 });
        return;
      }
      pose(pcam, p);
      const fh = f0 + (vis - f0) * ss(p, 0.15, 0.6);
      c.setFrame(fh); // también actualiza la proyección
      pcam.updateMatrixWorld();
      c.corona.quaternion.copy(pcam.quaternion);
      const beltOn = p < 0.6;
      for (const b of c.belt) b.visible = beltOn;
      const dA = 0.45 * ss(p, 0.3, 0.6);
      dust.visible = dA > 0;
      dustMat.opacity = dA;
      const a = ss(p, 0.4, 0.65);
      if (a !== shown) { svg.style.opacity = String(a); shown = a; }
      svg.style.visibility = a > 0 ? 'visible' : 'hidden';
      if (a > 0) layout(fh);
    },
    destroy() {
      svg.remove();
      c.solar.remove(dust);
      dustGeo.dispose();
      dustMat.dispose();
    },
  };
}
