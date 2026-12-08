export const studioPreviewIntegration = () => ({
  name: 'suxilan-studio-preview',
  hooks: {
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
