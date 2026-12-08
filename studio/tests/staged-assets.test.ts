import { describe, expect, test } from 'vitest';
import { imageReferences, replaceImageUrl, hasLocalAssets } from '../shared-assets';
import { publicAddress, fetchExternalImage } from '../server/external-image';
import { renderLive } from '../server/live-render';
describe('draft image semantics', () => {
  test('replaces image destinations without editing prose, alt text or code', () => {
    const url = 'https://example.com/image.png';
    const body = `${url}\n\n![${url}](${url})\n\n\`![x](${url})\`\n\n![ref][a]\n\n[a]: ${url}\n\n<img src="${url}">`;
    expect(imageReferences(body)).toHaveLength(3);
    const replaced = replaceImageUrl(body, url, '/new.png');
    expect(replaced).toContain(`![${url}](/new.png)`);
    expect(replaced).toContain(`\`![x](${url})\``);
    expect(replaced).toContain('[a]: /new.png');
    expect(replaced).toContain('<img src="/new.png">');
  });
  test('blocks unresolved or staged publication references', () => {
    expect(hasLocalAssets('![x](__studio_pending_abc__)')).toBe(true);
    expect(hasLocalAssets('', '/__studio/asset/staging/a/x.png')).toBe(true);
    expect(hasLocalAssets('![x](https://example.com/image.png)')).toBe(false);
  });
  test('external import excludes private and link-local destinations', async () => {
    for (const ip of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '192.168.1.1', '::1'])
      expect(publicAddress(ip)).toBe(false);
    expect(publicAddress('1.1.1.1')).toBe(true);
    await expect(fetchExternalImage('http://example.com/x.png')).rejects.toThrow('HTTPS');
    await expect(fetchExternalImage('https://127.0.0.1/x.png')).rejects.toThrow('Private');
  });
  test('live renderer shares math, notices and semantic diagrams', async () => {
    const { html } = await renderLive(
      '## Heading\n\n$x^2$\n\n{{< notice note >}}\n\nHello\n\n{{< /notice >}}\n\n![Architecture](/x.png)',
    );
    expect(html).toContain('katex');
    expect(html).toContain('field-notice');
    expect(html).toContain('data-figure-kind="diagram"');
  });
});
