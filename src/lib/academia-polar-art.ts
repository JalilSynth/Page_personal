/**
 * Ilustraciones de «Academia Polar»: escena de portada con un osito polar, íconos de materia, marca y avatares de
 * profesores, todo dibujado a mano (por código). Propio, sin fotos. Colores en atributos (no en style) por la CSP.
 * Las clases pl-float / pl-bob / pl-spin las anima el CSS solo con transform y se apagan con prefers-reduced-motion.
 */
import type { Subject, Teacher } from './academia-polar';

const K = { ink: '#1a1446', violet: '#5b2ee0', violetSoft: '#e9e1ff', pink: '#d11a5a', yellow: '#ffd23f', teal: '#0a7a76', blue: '#1f5fd1', orange: '#b8470a', cream: '#eef3fb', white: '#ffffff', ice: '#cfe6ff' };

/** Portada, 640 × 520: osito polar con birrete rodeado de formas y símbolos de cada materia (decorativa). */
export function heroSvg(): string {
  const star = (x: number, y: number, s: number, c: string, cls: string) => `<path class="${cls}" fill="${c}" d="M${x} ${y - s}l${s * 0.28} ${s * 0.72}l${s * 0.72} ${s * 0.28}l-${s * 0.72} ${s * 0.28}l-${s * 0.28} ${s * 0.72}l-${s * 0.28} -${s * 0.72}l-${s * 0.72} -${s * 0.28}l${s * 0.72} -${s * 0.28}z"/>`;
  return `<svg viewBox="0 0 640 520" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<path d="M70 300C40 180 140 60 290 50C440 40 590 120 590 280C590 430 470 490 320 490C170 490 100 420 70 300Z" fill="${K.violet}"/>` +
    `<path d="M110 330C90 230 170 130 290 120C410 110 540 170 540 290C540 400 450 450 320 450C200 450 130 400 110 330Z" fill="${K.violetSoft}"/>` +
    `<g stroke="${K.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">` +
    /* cuerpo */
    `<path d="M205 470C195 400 235 350 320 350C405 350 445 400 435 470Z" fill="${K.white}"/>` +
    `<path d="M255 352C270 372 370 372 385 352L395 395C360 410 280 410 245 395Z" fill="${K.pink}"/>` +
    `<path d="M370 380l22 50l-34 6l-12 -44z" fill="${K.pink}"/>` +
    /* orejas y cabeza */
    `<circle cx="248" cy="215" r="28" fill="${K.white}"/><circle cx="392" cy="215" r="28" fill="${K.white}"/>` +
    `<circle cx="248" cy="217" r="12" fill="${K.ice}" stroke-width="3"/><circle cx="392" cy="217" r="12" fill="${K.ice}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="270" rx="95" ry="88" fill="${K.white}"/>` +
    `<ellipse cx="320" cy="297" rx="40" ry="30" fill="${K.ice}" stroke-width="4"/>` +
    `<path d="M308 284q12 -10 24 0q-12 12 -24 0z" fill="${K.ink}"/>` +
    `<path d="M320 292v10M304 308q16 12 32 0" fill="none" stroke-width="4"/>` +
    `<g class="pl-blink"><circle cx="285" cy="262" r="8" fill="${K.ink}"/><circle cx="355" cy="262" r="8" fill="${K.ink}"/></g>` +
    `<circle cx="288" cy="259" r="2.5" fill="${K.white}" stroke="none"/><circle cx="358" cy="259" r="2.5" fill="${K.white}" stroke="none"/>` +
    `<ellipse cx="262" cy="292" rx="12" ry="7" fill="${K.pink}" opacity="0.35" stroke="none"/><ellipse cx="378" cy="292" rx="12" ry="7" fill="${K.pink}" opacity="0.35" stroke="none"/>` +
    /* birrete */
    `<path d="M236 192L320 150L404 192L320 232Z" fill="${K.ink}"/>` +
    `<path d="M270 212V238Q320 258 370 238V212L320 234Z" fill="${K.ink}"/>` +
    `<path d="M404 192V236" fill="none" stroke="${K.yellow}"/><circle cx="404" cy="244" r="8" fill="${K.yellow}"/>` +
    /* patas */
    `<ellipse cx="262" cy="468" rx="36" ry="20" fill="${K.white}"/><ellipse cx="378" cy="468" rx="36" ry="20" fill="${K.white}"/>` +
    `<path d="M246 470v-8M262 472v-8M278 470v-8M362 470v-8M378 472v-8M394 470v-8" fill="none" stroke-width="3"/>` +
    `</g>` +
    /* símbolos flotantes */
    `<g stroke="${K.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">` +
    `<g class="pl-float"><rect x="86" y="120" width="110" height="64" rx="18" fill="${K.yellow}"/><text x="150" y="162" font-family="Fredoka, system-ui, sans-serif" font-size="34" font-weight="700" fill="${K.ink}" stroke="none">x²</text></g>` +
    `<g class="pl-float pl-d2"><rect x="470" y="96" width="112" height="60" rx="18" fill="${K.pink}"/><text x="494" y="138" font-family="Fredoka, system-ui, sans-serif" font-size="32" font-weight="700" fill="${K.white}" stroke="none">Hi!</text></g>` +
    `<g class="pl-float pl-d3"><circle cx="548" cy="330" r="42" fill="${K.white}"/><circle cx="548" cy="330" r="7" fill="${K.blue}"/><g fill="none"><ellipse cx="548" cy="330" rx="34" ry="13"/><ellipse cx="548" cy="330" rx="34" ry="13" transform="rotate(60 548 330)"/><ellipse cx="548" cy="330" rx="34" ry="13" transform="rotate(120 548 330)"/></g></g>` +
    `<g class="pl-float pl-d4"><path d="M92 360h38l-12 22v32q0 12 -12 12h-14q-12 0 -12 -12v-32z" fill="${K.teal}" transform="translate(-4 -4)"/><path d="M104 360v-18h14v18" fill="${K.white}" transform="translate(-4 -4)"/></g>` +
    `</g>` +
    star(500, 440, 22, K.yellow, 'pl-spin') + star(120, 250, 16, K.pink, 'pl-spin pl-d2') + star(560, 220, 14, K.violet, 'pl-spin pl-d3') + star(210, 90, 18, K.orange, 'pl-spin pl-d4') +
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
