export const studioPreviewIntegration = () => ({
  name: 'suxilan-studio-preview',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({
        pattern: '/__studio/preview',
        entrypoint: new URL('./preview/NotePreview.astro', import.meta.url),
        prerender: false,
      });
    },
  },
});
