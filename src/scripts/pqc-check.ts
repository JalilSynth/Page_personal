/** Llena el indicador post-cuántico (src/components/PqcCheck.astro) con la conexión real del visitante. */
import { parseTrace, TRACE_PATH, type PqcResult } from '../lib/pqc';

export async function initPqcCheck(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-pqc]');
  if (!root) return;
  let r: PqcResult = { state: 'unknown', kex: '', tls: '' };
  try {
    const res = await fetch(TRACE_PATH, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(6000) });
    if (res.ok) r = parseTrace(await res.text());
  } catch {
    /* sin red o tardó demasiado: se queda en «unknown» */
  }
  const kex = [r.kex, r.tls.replace('TLSv', 'TLS ')].filter(Boolean).join(' · ');
  for (const el of root.querySelectorAll('[data-pqc-kex]')) el.textContent = kex;
  root.dataset.state = r.state;
}
