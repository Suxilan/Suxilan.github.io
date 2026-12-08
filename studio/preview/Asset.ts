import type { APIRoute } from 'astro';
import { readLocalAsset } from '../server/staged-assets';
export const GET: APIRoute = async ({ params, request }) => {
  if (
    new URL(request.url).hostname !== '127.0.0.1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return new Response(null, { status: 403 });
  try {
    const asset = await readLocalAsset(params.path || '');
    return new Response(new Uint8Array(asset.buffer), {
      headers: {
        'Content-Type': asset.type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Image not found', { status: 404 });
  }
};
