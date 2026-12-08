import { readFile } from 'node:fs/promises';

// Giscus loads our theme in its own cross-origin iframe. Expose only these public
// stylesheets, never the development server's source modules or Studio endpoints.
export const commentThemeHeaders = (request, response, next) => {
  const pathname = (request.url || '').split('?')[0];
  if (
    /^\/src\/themes\/dianchi-dusk\/comments-(?:light|dark|layout)\.css$/.test(pathname) ||
    /^\/_astro\/comments-(?:light|dark)\.[\w-]+\.css$/.test(pathname)
  ) {
    response.setHeader('Access-Control-Allow-Origin', 'https://giscus.app');
    if (request.method === 'OPTIONS' && request.headers?.origin === 'https://giscus.app') {
      response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      response.setHeader('Access-Control-Allow-Private-Network', 'true');
      response.statusCode = 204;
      response.end();
      return;
    }
  }
  next();
};

export const commentThemeHeadersPlugin = () => ({
  name: 'comment-theme-headers',
  enforce: 'post',
  configureServer(server) {
    // Astro 7 rejects cross-site subresources before Vite. Serve only this exact
    // public CSS allowlist; leave Astro's protection on all other paths intact.
    return () =>
      server.middlewares.stack.unshift({
        route: '',
        handle: async (request, response, next) => {
          const match =
            /^\/src\/themes\/dianchi-dusk\/comments-(light|dark|layout)\.css\?direct$/.exec(
              request.url || '',
            );
          if (!match) return next();
          commentThemeHeaders(request, response, () => {});
          if (request.method === 'OPTIONS') return;
          if (!['GET', 'HEAD'].includes(request.method)) return next();
          try {
            const base = new URL('../themes/dianchi-dusk/', import.meta.url);
            const layout = await readFile(new URL('comments-layout.css', base), 'utf8');
            const css = (await readFile(new URL(`comments-${match[1]}.css`, base), 'utf8')).replace(
              "@import './comments-layout.css';",
              layout,
            );
            response.setHeader('Content-Type', 'text/css; charset=utf-8');
            response.setHeader('Cache-Control', 'no-store');
            response.end(request.method === 'HEAD' ? undefined : css);
          } catch (error) {
            next(error);
          }
        },
      });
  },
  configurePreviewServer(server) {
    server.middlewares.stack.unshift({ route: '', handle: commentThemeHeaders });
  },
});
