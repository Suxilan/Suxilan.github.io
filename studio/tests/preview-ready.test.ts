import { afterEach, expect, test, vi } from 'vitest';
import { waitForPreview } from '../server/preview-ready';

afterEach(() => vi.unstubAllGlobals());

test('an unobserved file refreshes the collection once and only a matching preview is accepted', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response('', { status: 404 }))
    .mockResolvedValueOnce(new Response('', { status: 404 }))
    .mockResolvedValueOnce(new Response('<span data-preview-revision="old"></span>'))
    .mockResolvedValueOnce(new Response('<span data-preview-revision="deadbeef"></span>'));
  vi.stubGlobal('fetch', request);
  expect(await waitForPreview(4421, 'deadbeef')).toEqual({ ready: true, diagnostic: '' });
  expect(request.mock.calls.map(([, init]) => init.headers?.['x-studio-refresh'])).toEqual([
    undefined,
    undefined,
    '1',
    undefined,
  ]);
});
