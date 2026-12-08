import { expect, test } from 'vitest';
import { commentThemeHeaders } from '../src/integrations/comment-theme-headers.mjs';

test('Giscus preflight succeeds only for the public comment CSS', () => {
  const headers: Record<string, string> = {};
  const response = {
    statusCode: 0,
    setHeader: (name: string, value: string) => {
      headers[name] = value;
    },
    end: () => {},
  };
  commentThemeHeaders(
    {
      url: '/src/themes/dianchi-dusk/comments-dark.css?direct',
      method: 'OPTIONS',
      headers: { origin: 'https://giscus.app' },
    },
    response,
    () => {
      throw new Error('Preflight must finish before Vite CORS');
    },
  );
  expect(response.statusCode).toBe(204);
  expect(headers['Access-Control-Allow-Private-Network']).toBe('true');
});

test('only public comment styles are readable by the Giscus iframe', () => {
  for (const url of [
    '/src/themes/dianchi-dusk/comments-light.css?direct',
    '/src/themes/dianchi-dusk/comments-dark.css?direct',
    '/_astro/comments-light.Abc_123.css',
    '/api/bootstrap',
    '/src/components/Comments.astro',
    '/__studio/asset/staging/private/image.png',
  ]) {
    const headers: Record<string, string> = {};
    let continued = false;
    commentThemeHeaders(
      { url },
      {
        setHeader: (name: string, value: string) => {
          headers[name] = value;
        },
      },
      () => {
        continued = true;
      },
    );
    expect(headers['Access-Control-Allow-Origin']).toBe(
      url.includes('comments-') ? 'https://giscus.app' : undefined,
    );
    expect(continued).toBe(true);
  }
});
