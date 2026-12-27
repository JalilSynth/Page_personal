/**
 * Indicador post-cuántico: lee /cdn-cgi/trace, la página de diagnóstico que Cloudflare responde en el borde
 * (sin pasar por el Worker), y dice con qué intercambio de llaves se cifró la conexión del visitante.
 */
export const TRACE_PATH = '/cdn-cgi/trace';

/** `pq`: híbrido con ML-KEM. `classic`: intercambio clásico. `unknown`: no hay dato (red, otro servidor, sin TLS). */
export type PqcState = 'pq' | 'classic' | 'unknown';
export interface PqcResult { state: PqcState; kex: string; tls: string }

/** Solo se leen `kex` y `tls`; la respuesta también trae la IP y el navegador, que se ignoran. */
export function parseTrace(text: string): PqcResult {
  const get = (k: string) => text.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? '';
  const kex = get('kex');
  const tls = get('tls');
  if (!/^[\w-]{1,40}$/.test(kex) || /^(none|off|unknown)$/i.test(kex)) return { state: 'unknown', kex: '', tls };
  // Kyber es el borrador que llevó a ML-KEM; Cloudflare aún lo acepta, y también resiste un ataque cuántico.
  return { state: /MLKEM|Kyber/i.test(kex) ? 'pq' : 'classic', kex, tls };
}
