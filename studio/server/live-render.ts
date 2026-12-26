import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
// @ts-expect-error Shared production plugin is JavaScript.
import remarkLegacyHugo from '../../src/plugins/remark-legacy-hugo.mjs';
// @ts-expect-error Shared production plugin is JavaScript.
import rehypeReadingAssets from '../../src/plugins/rehype-reading-assets.mjs';
// @ts-expect-error Shared production plugin is JavaScript.
import rehypeListStart from '../../src/plugins/rehype-list-start.mjs';
const processor = createMarkdownProcessor({
  remarkPlugins: [remarkLegacyHugo, remarkMath],
  rehypePlugins: [rehypeKatex, rehypeReadingAssets, rehypeListStart],
});
export async function renderLive(body: string) {
  if (typeof body !== 'string' || body.length > 2_000_000)
    throw new Error('Draft is too large to preview.');
  const rendered = await (await processor).render(body);
  return { html: rendered.code };
}
