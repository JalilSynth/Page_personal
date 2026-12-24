/** Videos de YouTube incrustados: siempre por el dominio sin cookies y solo al pulsar (YouTubeBox.astro). */
export const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com';
/** Recorrido por mrjalil.com (inicio). */
export const TOUR_VIDEO = 'd4d32IHgQ8c';
export const youtubeEmbed = (id: string, lang: string): string => `${YOUTUBE_ORIGIN}/embed/${id}?autoplay=1&rel=0&hl=${lang}`;
export const youtubeWatch = (id: string): string => `https://www.youtube.com/watch?v=${id}`;
