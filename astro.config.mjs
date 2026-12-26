import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import remarkLegacyHugo from './src/plugins/remark-legacy-hugo.mjs';
import rehypeReadingAssets from './src/plugins/rehype-reading-assets.mjs';
import rehypeListStart from './src/plugins/rehype-list-start.mjs';
import { studioPreviewIntegration } from './studio/astro-integration.mjs';
import { commentThemeHeadersPlugin } from './src/integrations/comment-theme-headers.mjs';

export default defineConfig({
  site: 'https://suxilan.github.io',
  publicDir: './astro-public',
  vite: {
    plugins: [commentThemeHeadersPlugin()],
    // The compiled Reader is revision-addressed. An Astro full-reload during
    // content sync would discard its scroll position and race the next frame.
    server: process.env.STUDIO_MODE === '1' ? { hmr: false } : undefined,
  },
  // Give each Studio server a separate dependency cache (Astro's .astro store is still shared).
  ...(process.env.STUDIO_MODE === '1'
    ? { cacheDir: `./.studio/cache/astro-${Number(process.env.STUDIO_ASTRO_PORT) || 4321}` }
    : {}),
  markdown: {
    processor: unified({
      remarkPlugins: [remarkLegacyHugo, remarkMath],
      rehypePlugins: [rehypeKatex, rehypeReadingAssets, rehypeListStart],
    }),
  },
  integrations: process.env.STUDIO_MODE === '1' ? [studioPreviewIntegration()] : [],
});
