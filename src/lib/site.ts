/** Enlaces externos. Los que estén en null no se muestran hasta que Jalil los confirme. */
export const links = {
  github: 'https://github.com/JalilSynth',
  linkedin: 'https://www.linkedin.com/in/jalil-munoz-robles' as string | null,
  /** Canal de divulgación, Mr. Jalil (Jaltus es el de GTA 6). Hasta el 2026-12-29 era @JalilSynth. */
  youtube: 'https://www.youtube.com/@MRJalilSynth' as string | null,
  /** Mismos videos cortos que en YouTube. */
  instagram: 'https://www.instagram.com/mrjalilsynth/' as string | null,
  tiktok: 'https://www.tiktok.com/@mrjalilsynth' as string | null,
  jaltus: 'https://www.youtube.com/@jaltus' as string | null,
  /** Perfil de Workana: pendiente de que Jalil pase el URL. */
  workana: null as string | null,
} as const;

/**
 * Retrato de Jalil, servido desde public/ (p. ej. '/jalil.jpg'). En null no se muestra
 * en Sobre mí ni va en el JSON-LD. Medidas en px para el <img> (sin CLS).
 */
export const portrait = { src: '/retrato/v1/jalil-facultad-960.jpg', width: 960, height: 1280 } as { src: string; width: number; height: number } | null;

/** Fecha de la última revisión de la página /now (AAAA-MM-DD). */
export const nowUpdated = '2026-12-24';

/**
 * Clave pública de Turnstile (se puede ver en el HTML; la secreta vive en el Worker).
 * Build de producción → clave real del sitio. `npm run dev` → clave de prueba de
 * Cloudflare (siempre pasa, solo con el secreto de prueba de .dev.vars).
 * PUBLIC_TURNSTILE_SITE_KEY en el entorno manda sobre ambas.
 */
export const TURNSTILE_TEST_KEY = '1x00000000000000000000AA';
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGb8A5zwNIuU_BYI';
export const turnstileSiteKey: string =
  import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || (import.meta.env.PROD ? TURNSTILE_SITE_KEY : TURNSTILE_TEST_KEY);
