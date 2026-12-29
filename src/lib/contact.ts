/**
 * Formulario de contacto (fase 1c): lógica pura del Worker, sin dependencias
 * de Cloudflare para poder probarla con Vitest.
 *
 * Flujo: POST /api/contact → límite de tasa → cuerpo (con tope de bytes) → honeypot →
 * validación → Turnstile (servidor) → Resend → 303 a /contact/sent (o /es/contact/sent). Con JS el formulario pide
 * JSON y no recarga la página.
 *
 * El correo de destino (CONTACT_TO) y TURNSTILE_SECRET son secretos del Worker
 * (`wrangler secret put`); la llave de Resend vive en Cloudflare Secrets Store
 * (binding `secrets_store_secrets`, se lee con `await env.RESEND_API_KEY.get()`).
 * Nada de eso va en el repo, el HTML ni el JS.
 */

/** Binding de Secrets Store; en local (.dev.vars) puede llegar como texto. */
export type SecretRef = string | { get(): Promise<string> };

/**
 * Hostnames desde los que se acepta un token de Turnstile (siteverify lo devuelve en
 * `hostname`): el dominio canónico mrjalil.com, www y el workers.dev (2026-12-04). En local con
 * la clave de prueba se puede sustituir con TURNSTILE_HOSTNAME en .dev.vars.
 */
export const TURNSTILE_HOSTNAME = 'mrjalil.com';
export const TURNSTILE_HOSTNAMES: readonly string[] = [TURNSTILE_HOSTNAME, 'www.mrjalil.com', 'personal.jalilsynth.workers.dev'];

/**
 * Idiomas del formulario. Lista propia (no importa src/i18n) para que el Worker no cargue los textos del sitio;
 * src/lib/contact.test.ts comprueba que coincide con `languages` de ui.ts.
 */
export const CONTACT_LANGS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', zh: '中文', ja: '日本語', ar: 'العربية', hi: 'हिन्दी', id: 'Indonesia', ru: 'Русский' } as const;
export type ContactLang = keyof typeof CONTACT_LANGS;
const isContactLang = (v: string): v is ContactLang => Object.hasOwn(CONTACT_LANGS, v);

export const readSecret = async (s: SecretRef) => (typeof s === 'string' ? s : s.get());

export interface ContactEnv {
  TURNSTILE_SECRET: string;
  RESEND_API_KEY: SecretRef;
  /** Correo personal de Jalil. Nunca el institucional. */
  CONTACT_TO: string;
  /** Remitente; sin dominio propio, Resend solo permite onboarding@resend.dev. */
  CONTACT_FROM?: string;
  /** Solo para pruebas locales: sustituye a TURNSTILE_HOSTNAME. */
  TURNSTILE_HOSTNAME?: string;
  /** Límite de tasa de Cloudflare (opcional). */
  RATE_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

export const LIMITS = { name: 100, email: 254, message: 5000, minMessage: 10 } as const;

/**
 * Tope del cuerpo, medido en bytes leídos: Content-Length puede faltar (chunked). Sin JS el formulario va
 * codificado y cada letra hindi o china ocupa 9 bytes: 5,000 letras son 45 KB.
 */
export const MAX_BODY_BYTES = 60_000;
const TURNSTILE_TIMEOUT_MS = 5_000;
const RESEND_TIMEOUT_MS = 10_000;

export type ContactError = 'invalid' | 'captcha' | 'rate' | 'send' | 'method';

export interface ContactInput {
  name: string;
  email: string;
  message: string;
  lang: ContactLang;
  token: string;
  honeypot: string;
}

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

// Controles, separadores de línea y marcas de dirección (bidi): sirven para disfrazar el asunto o el
// remitente en la bandeja de entrada. U+200C/U+200D quedan fuera: el hindi y el árabe los usan.
const BIDI = '\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069';
const UNSAFE_LINE = new RegExp(`[\\p{Cc}\\u2028\\u2029${BIDI}]`, 'u');
const UNSAFE_TEXT = new RegExp(`(?![\\n\\t])[\\p{Cc}${BIDI}]`, 'gu');
const VISIBLE = /[\p{L}\p{N}]/u;

export function parse(form: FormData): ContactInput {
  const s = (k: string) => {
    const v = form.get(k);
    return typeof v === 'string' ? v.trim() : '';
  };
  return {
    name: s('name'),
    email: s('email'),
    message: s('message').replace(/\r\n?/g, '\n').replace(UNSAFE_TEXT, '').trim(),
    lang: isContactLang(s('lang')) ? (s('lang') as ContactLang) : 'en',
    token: s('cf-turnstile-response'),
    honeypot: s('website'),
  };
}

export function validate(i: ContactInput): boolean {
  return (
    i.name.length > 0 &&
    i.name.length <= LIMITS.name &&
    !UNSAFE_LINE.test(i.name) &&
    VISIBLE.test(i.name) &&
    i.email.length <= LIMITS.email &&
    EMAIL.test(i.email) &&
    !UNSAFE_LINE.test(i.email) &&
    !i.email.includes('..') &&
    i.message.length >= LIMITS.minMessage &&
    i.message.length <= LIMITS.message
  );
}

type Fetch = typeof fetch;

/** Válido solo si siteverify dice success y el token se emitió en uno de los hostnames del sitio. */
export async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  f: Fetch = fetch,
  hostnames: readonly string[] = TURNSTILE_HOSTNAMES,
): Promise<boolean> {
  if (!token) return false;
  const body = new FormData();
  body.set('secret', secret);
  body.set('response', token);
  if (ip) body.set('remoteip', ip);
  try {
    const r = await f('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS) });
    const j = (await r.json()) as { success?: boolean; hostname?: string };
    return j.success === true && typeof j.hostname === 'string' && hostnames.includes(j.hostname);
  } catch {
    return false;
  }
}

/** CONTACT_TO usable: no vacío y con forma de correo. */
export const validContactTo = (to: unknown): to is string =>
  typeof to === 'string' && to.trim().length > 0 && to.trim().length <= LIMITS.email && EMAIL.test(to.trim());

export async function sendMail(i: ContactInput, env: ContactEnv, f: Fetch = fetch): Promise<boolean> {
  // Un secreto vacío hizo que Resend respondiera 422 (to: [""]). Se corta antes y se
  // registra sin el valor, para no filtrar el correo en los logs.
  if (!validContactTo(env.CONTACT_TO)) {
    console.error('contact: CONTACT_TO inválido');
    return false;
  }
  try {
    const key = await readSecret(env.RESEND_API_KEY);
    const r = await f('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.CONTACT_FROM ?? 'Sitio personal <onboarding@resend.dev>',
        to: [env.CONTACT_TO.trim()],
        reply_to: i.email,
        subject: `[sitio · ${i.lang.toUpperCase()}] ${i.name}`,
        text: `${i.message}\n\n— ${i.name} <${i.email}>\nIdioma del visitante: ${CONTACT_LANGS[i.lang]} (${i.lang})`,
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

const page = (lang: ContactLang, status: 'sent' | 'error', err?: ContactError) =>
  `${lang === 'en' ? '' : `/${lang}`}/contact/${status}/${err ? `?e=${err}` : ''}`;

/** Lee el cuerpo y corta al pasar el tope; null si se pasó. */
async function readBody(req: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = (req.body as ReadableStream<Uint8Array> | null)?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    body.set(c, at);
    at += c.byteLength;
  }
  return body;
}

/** Llave del límite de tasa. En IPv6 cuenta la red /64: una sola conexión trae miles de millones de direcciones. */
export function rateKey(ip: string | null): string {
  if (!ip) return 'anon';
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [head = '', tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** Si el límite de tasa falla se deja pasar: Turnstile sigue protegiendo el envío. */
async function underLimit(env: ContactEnv, ip: string | null): Promise<boolean> {
  if (!env.RATE_LIMIT) return true;
  try {
    return (await env.RATE_LIMIT.limit({ key: rateKey(ip) })).success;
  } catch {
    console.error('contact: RATE_LIMIT falló');
    return true;
  }
}

/** Idioma de la página que envió el formulario, para responder antes de leer el cuerpo. */
function refererLang(req: Request): ContactLang {
  const m = (req.headers.get('referer') ?? '').match(/^https?:\/\/[^/]+\/([a-z]{2})\//);
  return m && isContactLang(m[1]!) ? m[1] : 'en';
}

export async function handleContact(req: Request, env: ContactEnv, f: Fetch = fetch): Promise<Response> {
  const wantsJson = (req.headers.get('accept') ?? '').includes('application/json');
  const reply = (lang: ContactLang, ok: boolean, err?: ContactError, status = ok ? 200 : 400) =>
    wantsJson
      ? Response.json({ ok, error: err ?? null }, { status, headers: { 'cache-control': 'no-store' } })
      : new Response(null, { status: 303, headers: { location: page(lang, ok ? 'sent' : 'error', err), 'cache-control': 'no-store' } });

  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });

  const pageLang = refererLang(req);
  const ip = req.headers.get('cf-connecting-ip');
  if (!(await underLimit(env, ip))) return reply(pageLang, false, 'rate', 429);

  let form: FormData;
  try {
    const body = await readBody(req, MAX_BODY_BYTES);
    if (!body) return reply(pageLang, false, 'invalid', 413);
    form = await new Response(body, { headers: { 'content-type': req.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return reply(pageLang, false, 'invalid');
  }
  const input = parse(form);
  // Honeypot lleno: respondemos como si se hubiera enviado y no mandamos nada.
  if (input.honeypot) return reply(input.lang, true);
  if (!validate(input)) return reply(input.lang, false, 'invalid');

  if (!(await verifyTurnstile(input.token, env.TURNSTILE_SECRET, ip, f, env.TURNSTILE_HOSTNAME ? [env.TURNSTILE_HOSTNAME] : TURNSTILE_HOSTNAMES))) return reply(input.lang, false, 'captcha', 403);
  if (!(await sendMail(input, env, f))) return reply(input.lang, false, 'send', 502);
  return reply(input.lang, true);
}
