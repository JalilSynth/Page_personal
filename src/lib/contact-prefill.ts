/**
 * Prefill del mensaje de contacto desde /contact?service=<slug>&package=<id>.
 * Solo acepta slugs con la forma de los de la colección, para que un enlace ajeno
 * no pueda meter texto arbitrario en el mensaje.
 */
const SLUG = /^[a-z0-9-]{1,60}$/;

export interface PrefillLabels { service: string; package: string }

export function prefillMessage(search: string, labels: PrefillLabels): string {
  const q = new URLSearchParams(search);
  const service = q.get('service');
  const pkg = q.get('package');
  if (!service || !SLUG.test(service)) return '';
  let out = `${labels.service}: ${service}\n`;
  if (pkg && SLUG.test(pkg)) out += `${labels.package}: ${pkg}\n`;
  return `${out}\n`;
}
