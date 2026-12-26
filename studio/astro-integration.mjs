export const studioPreviewIntegration = () => ({
  name: 'suxilan-studio-preview',
  hooks: {
    // The API retries a missing revision once with an explicit content refresh.
    // This also covers dropped watcher events when the dev server starts cold.
    'astro:server:setup': ({ server, refreshContent }) => {
      server.middlewares.use(async (req, res, next) => {
        if (
          req.headers['x-studio-refresh'] !== '1' ||
          req.headers.origin ||
          req.method !== 'GET' ||
          !req.url?.startsWith('/__studio/preview?')
        )
          return next();
        try {
          await refreshContent?.({});
          next();
        } catch {
          res.statusCode = 503;
          res.end();
        }
      });
    },
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({
        pattern: '/__studio/asset/[...path]',
        entrypoint: new URL('./preview/Asset.ts', import.meta.url),
        prerender: false,
      });
      injectRoute({
        pattern: '/__studio/preview',
        entrypoint: new URL('./preview/NotePreview.astro', import.meta.url),
        prerender: false,
      });
    },
  },
});
