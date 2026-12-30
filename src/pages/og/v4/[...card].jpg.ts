/**
 * Tarjetas OG en JPEG (1200×630), una por página y por idioma, generadas en el build:
 * /og/v4/<lang>.jpg (inicio), /og/v4/<lang>/<página>.jpg y /og/v4/es/samples/<muestra>.jpg.
 * Textos: src/lib/og.ts · dibujo: src/lib/og-render.ts · rasterizado: sharp (el mismo que usa astro:assets).
 * v4 (2026-12-29): logo del gato en el pie. v3 (2026-12-24): titular nuevo. v2 (2026-12-15): fondo con la foto real de la escena y JPEG (~100 KB, cabe en el límite de WhatsApp);
 * la carpeta nueva hace que WhatsApp, Facebook, etc. no reusen la imagen vieja que tenían guardada.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import type { OgCard } from '../../../lib/og';
import { allOgCards } from '../../../lib/og-data';
import { renderCardSvg } from '../../../lib/og-render';
import { ogAssets } from '../../../lib/og-assets';

export const getStaticPaths = (async () => {
  return Object.entries(await allOgCards()).map(([card, data]) => ({ params: { card }, props: { data } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ data: OgCard }> = async ({ props }) => {
  const { fonts, colors, scene } = ogAssets(props.data.lang);
  const jpg = await sharp(Buffer.from(renderCardSvg(props.data, fonts, colors, scene))).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'content-type': 'image/jpeg' } });
};
