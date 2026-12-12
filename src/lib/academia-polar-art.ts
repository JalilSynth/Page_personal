/**
 * Ilustraciones de «Academia Polar»: fondo del hero (el osito es 3D, ver src/scene/polar-oso-scene.ts), íconos de
 * materia, marca y avatares de profesores, todo dibujado a mano (por código). Propio, sin fotos. Colores en atributos (no en style) por la CSP.
 * Las clases pl-float / pl-spin las anima el CSS solo con transform y se apagan con prefers-reduced-motion.
 */
import type { Subject, Teacher } from './academia-polar';

const K = { ink: '#1a1446', violet: '#5b2ee0', violetSoft: '#e9e1ff', pink: '#d11a5a', yellow: '#ffd23f', teal: '#0a7a76', blue: '#1f5fd1', orange: '#b8470a', cream: '#eef3fb', white: '#ffffff', ice: '#cfe6ff' };

/**
 * Fondo del hero, 600 × 720 (la proporción del osito 3D y de su póster): manchas violeta y los símbolos de cada materia
 * flotando alrededor (decorativo). El osito va encima: póster de Cycles y, con 3D, el canvas.
 */
export function heroFondoSvg(): string {
  const star = (x: number, y: number, s: number, c: string, cls: string) => `<path class="${cls}" fill="${c}" d="M${x} ${y - s}l${s * 0.28} ${s * 0.72}l${s * 0.72} ${s * 0.28}l-${s * 0.72} ${s * 0.28}l-${s * 0.28} ${s * 0.72}l-${s * 0.28} -${s * 0.72}l-${s * 0.72} -${s * 0.28}l${s * 0.72} -${s * 0.28}z"/>`;
  return `<svg viewBox="0 0 600 720" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<path d="M40 380C10 210 130 70 300 60C470 50 590 170 585 360C580 560 470 670 300 668C140 666 70 560 40 380Z" fill="${K.violet}"/>` +
    `<path d="M88 400C66 260 166 140 300 132C440 124 536 230 530 380C524 530 440 610 300 610C170 610 108 520 88 400Z" fill="${K.violetSoft}"/>` +
    /* símbolos flotantes */
    `<g stroke="${K.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">` +
    `<g class="pl-float"><rect x="18" y="128" width="110" height="64" rx="18" fill="${K.yellow}"/><text x="73" y="172" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-size="34" font-weight="700" fill="${K.ink}" stroke="none">x²</text></g>` +
    `<g class="pl-float pl-d2"><rect x="470" y="70" width="112" height="60" rx="18" fill="${K.pink}"/><text x="526" y="112" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-size="32" font-weight="700" fill="${K.white}" stroke="none">Hi!</text></g>` +
    `<g class="pl-float pl-d3"><circle cx="540" cy="470" r="42" fill="${K.white}"/><circle cx="540" cy="470" r="7" fill="${K.blue}"/><g fill="none"><ellipse cx="540" cy="470" rx="34" ry="13"/><ellipse cx="540" cy="470" rx="34" ry="13" transform="rotate(60 540 470)"/><ellipse cx="540" cy="470" rx="34" ry="13" transform="rotate(120 540 470)"/></g></g>` +
    `<g class="pl-float pl-d4"><path d="M42 470h38l-12 22v32q0 12 -12 12h-14q-12 0 -12 -12v-32z" fill="${K.teal}"/><path d="M54 470v-18h14v18" fill="${K.white}"/></g>` +
    `</g>` +
    star(520, 620, 22, K.yellow, 'pl-spin') + star(90, 320, 16, K.pink, 'pl-spin pl-d2') + star(560, 260, 14, K.violet, 'pl-spin pl-d3') + star(200, 50, 18, K.orange, 'pl-spin pl-d4') +
    `</svg>`;
}

/** Marca: copo de nieve de seis puntas en un cuadrado redondeado. */
export function brandSvg(): string {
  let rays = '';
  for (let i = 0; i < 3; i++) rays += `<path d="M20 7v26M16 10l4 4l4 -4M16 30l4 -4l4 4" transform="rotate(${i * 60} 20 20)"/>`;
  return `<svg viewBox="0 0 40 40" width="40" height="40" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="38" height="38" rx="12" fill="${K.violet}"/><g fill="none" stroke="${K.white}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${rays}</g><circle cx="20" cy="20" r="3" fill="${K.yellow}"/></svg>`;
}

const SUBJ: Record<Subject, { bg: string; glyph: string }> = {
  matematicas: { bg: K.violet, glyph: '<path d="M14 24h20M24 14v20M16 38l16-28" />' },
  fisica: { bg: K.blue, glyph: '<circle cx="24" cy="24" r="3" fill="#ffffff"/><ellipse cx="24" cy="24" rx="15" ry="6"/><ellipse cx="24" cy="24" rx="15" ry="6" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="15" ry="6" transform="rotate(120 24 24)"/>' },
  quimica: { bg: K.teal, glyph: '<path d="M19 9h10M21 9v10l-9 16q-2 4 2 4h20q4 0 2 -4l-9 -16V9M15 30h18"/>' },
  ingles: { bg: K.pink, glyph: '<path d="M10 12h28v18H24l-8 7v-7h-6z"/><path d="M17 19h14M17 24h8"/>' },
  ingreso: { bg: K.orange, glyph: '<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="1.5" fill="#ffffff"/><path d="M24 24l12 -12M31 12h5v5"/>' },
};
/** Ícono de materia, 48 × 48 (decorativo). */
export function subjectIcon(s: Subject): string {
  const d = SUBJ[s];
  return `<svg viewBox="0 0 48 48" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="44" height="44" rx="14" fill="${d.bg}"/><g fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d.glyph}</g></svg>`;
}

/** Avatar ilustrado de un profesor (no es una foto), 120 × 120. */
export function avatarSvg(t: Teacher): string {
  const { skin, hair, shirt } = t;
  const back = t.style === 'largo' ? `<path d="M30 70q-6 -48 30 -50q36 2 30 50l4 34h-68z" fill="${hair}"/>` : '';
  const top =
    t.style === 'largo' ? `<path d="M34 56q2 -30 26 -30q26 0 26 30q-14 -10 -26 -16q-12 8 -26 16z" fill="${hair}"/>` :
    t.style === 'rizo' ? `<g fill="${hair}"><circle cx="38" cy="44" r="14"/><circle cx="52" cy="34" r="15"/><circle cx="68" cy="34" r="15"/><circle cx="82" cy="44" r="14"/></g>` :
    t.style === 'gorra' ? `<path d="M34 54q2 -26 26 -26q24 0 26 26z" fill="${K.ink}"/><path d="M34 54h62q4 0 4 5H34z" fill="${K.ink}"/><circle cx="60" cy="31" r="3" fill="${K.yellow}"/>` :
    `<path d="M34 56q0 -28 26 -28q26 0 26 28q-10 -12 -26 -12q-16 0 -26 12z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 120 120" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="60" cy="60" r="58" fill="${K.violetSoft}"/>` +
    `<g stroke="${K.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${back}` +
    `<path d="M14 112q4 -30 46 -30t46 30a58 58 0 0 1 -92 0z" fill="${shirt}"/>` +
    `<rect x="52" y="68" width="16" height="16" rx="6" fill="${skin}"/>` +
    `<ellipse cx="60" cy="56" rx="26" ry="28" fill="${skin}"/>${top}` +
    `<circle cx="50" cy="58" r="3" fill="${K.ink}" stroke="none"/><circle cx="70" cy="58" r="3" fill="${K.ink}" stroke="none"/>` +
    `<path d="M51 70q9 8 18 0" fill="none"/></g></svg>`;
}
