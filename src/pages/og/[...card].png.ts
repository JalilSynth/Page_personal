/**
 * Tarjetas OG en PNG (1200×630), una por página y por idioma, generadas en el build:
 * /og/<lang>.png (inicio), /og/<lang>/<página>.png y /og/es/samples/<muestra>.png.
 * Textos: src/lib/og.ts · dibujo: src/lib/og-render.ts · rasterizado: sharp (el mismo que usa astro:assets).
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import type { OgCard } from '../../lib/og';
import { allOgCards } from '../../lib/og-data';
import { renderCardSvg } from '../../lib/og-render';
import { ogAssets } from '../../lib/og-assets';

export const getStaticPaths = (async () => {
  return Object.entries(await allOgCards()).map(([card, data]) => ({ params: { card }, props: { data } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ data: OgCard }> = async ({ props }) => {
  const { fonts, colors } = ogAssets();
  const png = await sharp(Buffer.from(renderCardSvg(props.data, fonts, colors))).png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
