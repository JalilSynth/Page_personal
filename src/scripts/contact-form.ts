/**
 * Mejora progresiva del formulario de contacto: sin JS el POST normal funciona
 * (el Worker redirige a /contact/sent o /contact/error); con JS se envía con
 * fetch, se pide JSON y el resultado se anuncia en la región de estado.
 */
import { prefillMessage, type PrefillLabels } from '../lib/contact-prefill';

type Messages = Record<'sending' | 'sent' | 'invalid' | 'captcha' | 'rate' | 'send', string>;

declare global {
  interface Window { turnstile?: { reset(el?: Element): void } }
}

export function enhanceContact(): void {
  const form = document.querySelector<HTMLFormElement>('[data-contact]');
  const status = form?.querySelector<HTMLElement>('[data-status]');
  if (!form || !status) return;
  const msg = JSON.parse(form.dataset.messages ?? '{}') as Messages;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  let busy = false;

  // /contact?service=<slug>&package=<id>: antepone servicio y paquete al mensaje (sin JS el formulario sigue igual).
  const area = form.querySelector<HTMLTextAreaElement>('textarea[name="message"]');
  if (area && !area.value) {
    area.value = prefillMessage(location.search, JSON.parse(form.dataset.prefill ?? '{}') as PrefillLabels);
  }

  const show = (kind: 'ok' | 'error' | 'busy', text: string) => {
    status.dataset.kind = kind;
    status.textContent = text;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    if (button) button.disabled = true;
    show('busy', msg.sending);
    try {
      const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' } });
      const j = (await r.json()) as { ok: boolean; error: keyof Messages | null };
      if (j.ok) {
        form.reset();
        show('ok', msg.sent);
      } else {
        show('error', msg[j.error ?? 'send'] ?? msg.send);
      }
    } catch {
      show('error', msg.send);
    } finally {
      busy = false;
      if (button) button.disabled = false;
      window.turnstile?.reset(form.querySelector('.cf-turnstile') ?? undefined);
    }
  });
}
