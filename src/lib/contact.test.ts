import { describe, expect, it, vi } from 'vitest';
import { EXTRA_LANGS } from '../i18n/ui';
import { handleContact, validate, parse, verifyTurnstile, TURNSTILE_HOSTNAME, type ContactEnv } from './contact';

const env: ContactEnv = { TURNSTILE_SECRET: 'ts', RESEND_API_KEY: 'rk', CONTACT_TO: 'destino@example.com' };

const form = (o: Record<string, string> = {}) => {
  const f = new FormData();
  const base = { name: 'Ada', email: 'ada@example.com', message: 'Hola, me interesa tu perfil.', lang: 'es', 'cf-turnstile-response': 'tok', website: '' };
  for (const [k, v] of Object.entries({ ...base, ...o })) f.set(k, v);
  return f;
};
const req = (f: FormData, json = false) =>
  new Request('https://x.dev/api/contact', { method: 'POST', body: f, headers: json ? { accept: 'application/json' } : {} });

/** fetch falso: Turnstile y Resend responden según los flags. */
const fakeFetch = (captcha = true, send = true, hostname: string | null = TURNSTILE_HOSTNAME) =>
  vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    if (u.includes('turnstile')) return Response.json({ success: captcha, hostname });
    if (u.includes('resend')) return new Response('{}', { status: send ? 200 : 500 });
    throw new Error('url inesperada');
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;

describe('validación', () => {
  it('acepta un mensaje normal', () => expect(validate(parse(form()))).toBe(true));
  it('rechaza correo inválido, mensaje corto o nombre con saltos de línea', () => {
    expect(validate(parse(form({ email: 'no-es-correo' })))).toBe(false);
    expect(validate(parse(form({ message: 'hola' })))).toBe(false);
    expect(validate(parse(form({ name: 'Ada\r\nBcc: x@y.z' })))).toBe(false);
    expect(validate(parse(form({ message: 'x'.repeat(5001) })))).toBe(false);
  });
});

describe('verifyTurnstile', () => {
  it('acepta solo success con el hostname del sitio', async () => {
    expect(await verifyTurnstile('tok', 's', null, fakeFetch())).toBe(true);
  });
  it('acepta el dominio propio mrjalil.com (y www)', async () => {
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(true, true, 'mrjalil.com'))).toBe(true);
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(true, true, 'www.mrjalil.com'))).toBe(true);
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(true, true, 'mrjalil.com.evil.example'))).toBe(false);
  });
  it('rechaza un token emitido en otro hostname', async () => {
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(true, true, 'otro-sitio.example'))).toBe(false);
  });
  it('rechaza si falta el hostname o success no es true', async () => {
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(true, true, null))).toBe(false);
    expect(await verifyTurnstile('tok', 's', null, fakeFetch(false))).toBe(false);
  });
});

describe('handleContact', () => {
  it('envía y redirige a la página de enviado en el idioma correcto', async () => {
    const f = fakeFetch();
    const r = await handleContact(req(form()), env, f);
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/es/contact/sent/');
    expect(f).toHaveBeenCalledTimes(2);
    const body = JSON.parse((f.mock.calls[1]![1] as RequestInit).body as string);
    expect(body.to).toEqual(['destino@example.com']);
    expect(body.reply_to).toBe('ada@example.com');
  });

  it('sin Turnstile válido no se envía nada', async () => {
    const f = fakeFetch(false);
    const r = await handleContact(req(form(), true), env, f);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ ok: false, error: 'captcha' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('token de otro hostname: 403 y no se envía nada', async () => {
    const f = fakeFetch(true, true, 'otro-sitio.example');
    const r = await handleContact(req(form(), true), env, f);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ ok: false, error: 'captcha' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('TURNSTILE_HOSTNAME del entorno sustituye al del sitio (pruebas locales)', async () => {
    const f = fakeFetch(true, true, 'example.com');
    const r = await handleContact(req(form(), true), { ...env, TURNSTILE_HOSTNAME: 'example.com' }, f);
    expect(await r.json()).toEqual({ ok: true, error: null });
  });

  it('sin token ni siquiera consulta a Turnstile', async () => {
    const f = fakeFetch();
    const r = await handleContact(req(form({ 'cf-turnstile-response': '' }), true), env, f);
    expect(r.status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });

  it('honeypot lleno: responde éxito y no envía', async () => {
    const f = fakeFetch();
    const r = await handleContact(req(form({ website: 'spam.example' }), true), env, f);
    expect(await r.json()).toEqual({ ok: true, error: null });
    expect(f).not.toHaveBeenCalled();
  });

  it('datos inválidos: 303 a la página de error en inglés', async () => {
    const r = await handleContact(req(form({ email: 'x', lang: 'en' })), env, fakeFetch());
    expect(r.headers.get('location')).toBe('/contact/error/?e=invalid');
  });

  it('falla de Resend: 502 sin filtrar detalles', async () => {
    const r = await handleContact(req(form(), true), env, fakeFetch(true, false));
    expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ ok: false, error: 'send' });
  });

  it('límite de tasa', async () => {
    const r = await handleContact(req(form(), true), { ...env, RATE_LIMIT: { limit: async () => ({ success: false }) } }, fakeFetch());
    expect(r.status).toBe(429);
  });

  it('solo POST', async () => {
    const r = await handleContact(new Request('https://x.dev/api/contact'), env, fakeFetch());
    expect(r.status).toBe(405);
  });
});

describe('CONTACT_TO inválido', () => {
  it.each(['', '   ', 'no-es-correo', 'a@b'])('%j: 502, no llama a Resend y registra sin el valor', async (to) => {
    const f = fakeFetch();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const r = await handleContact(req(form(), true), { ...env, CONTACT_TO: to }, f);
      expect(r.status).toBe(502);
      expect(await r.json()).toEqual({ ok: false, error: 'send' });
      expect(f).toHaveBeenCalledTimes(1); // solo Turnstile
      // Un solo log, con el texto fijo: el valor nunca se imprime.
      expect(err.mock.calls).toEqual([['contact: CONTACT_TO inválido']]);
    } finally {
      err.mockRestore();
    }
  });

  it('acepta CONTACT_TO con espacios alrededor y los quita', async () => {
    const f = fakeFetch();
    const r = await handleContact(req(form(), true), { ...env, CONTACT_TO: ' destino@example.com\n' }, f);
    expect(r.status).toBe(200);
    const body = JSON.parse((f.mock.calls[1]![1] as RequestInit).body as string);
    expect(body.to).toEqual(['destino@example.com']);
  });
});

describe('llave de Resend desde Secrets Store', () => {
  it('lee el binding con get() y la pone en la cabecera', async () => {
    const f = fakeFetch();
    const get = vi.fn(async () => 'rk-store');
    const r = await handleContact(req(form(), true), { ...env, RESEND_API_KEY: { get } }, f);
    expect(r.status).toBe(200);
    expect(get).toHaveBeenCalledOnce();
    const headers = (f.mock.calls[1]![1] as RequestInit).headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer rk-store');
  });

  it('si el store falla, 502 sin enviar', async () => {
    const f = fakeFetch();
    const get = async () => { throw new Error('store'); };
    const r = await handleContact(req(form(), true), { ...env, RESEND_API_KEY: { get } }, f);
    expect(r.status).toBe(502);
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('idiomas del formulario', () => {
  it('CONTACT_LANGS coincide con los idiomas del sitio', async () => {
    const { CONTACT_LANGS } = await import('./contact');
    const { languages } = await import('../i18n/ui');
    expect(CONTACT_LANGS).toEqual(languages);
  });
  it.each(EXTRA_LANGS)('%s: redirige a /%s/contact/sent/ y el correo indica el idioma', async (lang) => {
    const f = fakeFetch();
    const r = await handleContact(req(form({ lang })), env, f);
    expect(r.headers.get('location')).toBe(`/${lang}/contact/sent/`);
    const body = JSON.parse((f.mock.calls[1]![1] as RequestInit).body as string);
    expect(body.subject).toBe(`[sitio · ${lang.toUpperCase()}] Ada`);
    expect(body.text).toContain(`(${lang})`);
  });
  it('un idioma desconocido cae a inglés', async () => {
    const r = await handleContact(req(form({ lang: 'xx' })), env, fakeFetch());
    expect(r.headers.get('location')).toBe('/contact/sent/');
  });
});

describe('endurecimiento (auditoría 2026-12-29)', () => {
  const chunked = (body: string) => {
    const bytes = new TextEncoder().encode(body);
    let read = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        if (read >= bytes.length) return c.close();
        c.enqueue(bytes.slice(read, read + 4096));
        read += 4096;
      },
    });
    const init: RequestInit & { duplex: 'half' } = { method: 'POST', body: stream, duplex: 'half', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' } };
    return { req: new Request('https://x.dev/api/contact', init), read: () => read };
  };
  const ok = new URLSearchParams({ name: 'Ada', email: 'ada@example.com', message: 'Hola, me interesa tu perfil.', 'cf-turnstile-response': 'tok' }).toString();

  it('cuerpo sin Content-Length: acepta el normal y corta el enorme sin leerlo completo', async () => {
    const f = fakeFetch();
    expect((await handleContact(chunked(ok).req, env, f)).status).toBe(200);
    const big = chunked(`${ok}&junk=${'z'.repeat(5_000_000)}`);
    const r = await handleContact(big.req, env, f);
    expect(r.status).toBe(413);
    expect(big.read()).toBeLessThan(100_000);
    expect(f).toHaveBeenCalledTimes(2); // solo el normal
  });

  it('acepta el mensaje más largo permitido en hindi, sin JS (9 bytes por letra)', async () => {
    const body = new URLSearchParams([...form({ message: 'न'.repeat(5000), lang: 'hi' })] as [string, string][]);
    const r = await handleContact(new Request('https://x.dev/api/contact', { method: 'POST', body }), env, fakeFetch());
    expect(r.headers.get('location')).toBe('/hi/contact/sent/');
  });

  it('el límite de tasa corre antes de leer y cuenta también los envíos inválidos', async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const bad = new Request('https://x.dev/api/contact', { method: 'POST', body: form({ name: '' }), headers: { referer: 'https://mrjalil.com/es/contact/' } });
    const r = await handleContact(bad, { ...env, RATE_LIMIT: { limit } }, fakeFetch());
    expect(limit).toHaveBeenCalledOnce();
    expect(bad.bodyUsed).toBe(false);
    expect(r.headers.get('location')).toBe('/es/contact/error/?e=rate');
  });

  it('si el límite de tasa falla, el formulario sigue (Turnstile protege)', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await handleContact(req(form(), true), { ...env, RATE_LIMIT: { limit: async () => { throw new Error('x'); } } }, fakeFetch());
    err.mockRestore();
    expect(r.status).toBe(200);
  });

  it('en IPv6 la llave es la red /64', async () => {
    const { rateKey } = await import('./contact');
    expect(rateKey('2001:db8::1')).toBe(rateKey('2001:0db8:0:0:ffff::7'));
    expect(rateKey('2001:db8:0:1::1')).not.toBe(rateKey('2001:db8::1'));
    expect(rateKey('::1')).toBe('0:0:0:0::/64');
    expect(rateKey('203.0.113.9')).toBe('203.0.113.9');
    expect(rateKey(null)).toBe('anon');
  });

  it('rechaza controles y marcas de dirección en nombre y correo', () => {
    for (const name of ['A\u0000B', 'A\u001b[31mB', 'A\u2028B', 'Ana \u202Egpj.exe', '\u200b']) expect(validate(parse(form({ name })))).toBe(false);
    for (const email of ['a\u0000@b.com', 'a\u202e@b.com', 'a@b..com']) expect(validate(parse(form({ email })))).toBe(false);
  });
  it('acepta nombres reales en otros alfabetos, con ZWJ/ZWNJ', () => {
    for (const name of ['क्\u200dषितिज', 'علی\u200cرضا', '李小龙', "Seán O'Brien-Muñoz"]) expect(validate(parse(form({ name })))).toBe(true);
  });
  it('limpia el mensaje sin tocar saltos de línea ni tabuladores', () => {
    expect(parse(form({ message: 'uno\r\n\tdos\u0000\u202e tres' })).message).toBe('uno\n\tdos tres');
  });

  it('Turnstile y Resend llevan tiempo límite', async () => {
    const f = fakeFetch();
    await handleContact(req(form(), true), env, f);
    for (const c of f.mock.calls) expect((c[1] as RequestInit).signal).toBeInstanceOf(AbortSignal);
  });
});
