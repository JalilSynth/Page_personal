import type { APIRoute } from 'astro';
import { products } from '../../../../../lib/tierra-alta';
import { productSvg } from '../../../../../lib/tierra-alta-art';

export const getStaticPaths = () => products.map((p) => ({ params: { slug: p.slug }, props: { p } }));
export const GET: APIRoute = ({ props }) =>
  new Response(productSvg(props.p, { file: true }), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
