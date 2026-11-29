/** Enlaces externos. Los que estén en null no se muestran hasta que Jalil los confirme. */
export const links = {
  github: 'https://github.com/JalilSynth',
  linkedin: 'https://www.linkedin.com/in/jalil-munoz-robles' as string | null,
  jaltus: 'https://www.youtube.com/@jaltus' as string | null,
} as const;

/** Fecha de la última revisión de la página /now (AAAA-MM-DD). */
export const nowUpdated = '2026-11-26';

/**
 * Clave pública de Turnstile (se puede ver en el HTML; la secreta vive en el Worker).
 * Build de producción → clave real del sitio. `npm run dev` → clave de prueba de
 * Cloudflare (siempre pasa, solo con el secreto de prueba de .dev.vars).
 * PUBLIC_TURNSTILE_SITE_KEY en el entorno manda sobre ambas.
 */
export const TURNSTILE_TEST_KEY = '1x00000000000000000000AA';
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGX2IIhcWQBmnF4m';
export const turnstileSiteKey: string =
  import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || (import.meta.env.PROD ? TURNSTILE_SITE_KEY : TURNSTILE_TEST_KEY);
