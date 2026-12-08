import { EventEmitter } from 'node:events';
import { expect, test, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ lookup: vi.fn(), get: vi.fn() }));
vi.mock('node:dns', () => ({ promises: { lookup: mocks.lookup } }));
vi.mock('node:https', () => ({ get: mocks.get }));
import { fetchExternalImage } from '../server/external-image';
test('downloads public image bytes with a pinned public DNS address', async () => {
  mocks.lookup.mockResolvedValue([{ address: '1.1.1.1', family: 4 }]);
  mocks.get.mockImplementation((_url, options, callback) => {
    expect(options.family).toBe(4);
    options.lookup('example.com', {}, (_error: unknown, address: string) =>
      expect(address).toBe('1.1.1.1'),
    );
    const request = new EventEmitter() as EventEmitter & {
      setTimeout: () => void;
      destroy: (e: Error) => void;
    };
    request.setTimeout = () => {};
    request.destroy = (e) => request.emit('error', e);
    const response = new EventEmitter() as EventEmitter & { statusCode: number; headers: object };
    response.statusCode = 200;
    response.headers = { 'content-type': 'image/png' };
    queueMicrotask(() => {
      callback(response);
      response.emit('data', Buffer.from('image-bytes'));
      response.emit('end');
    });
    return request;
  });
  expect((await fetchExternalImage('https://example.com/photo.png')).toString()).toBe(
    'image-bytes',
  );
  expect(mocks.get).toHaveBeenCalledTimes(1);
});
