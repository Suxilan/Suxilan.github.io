import { expect, test } from 'vitest';
import { optionalStatus } from '../server/status';

test('missing Git becomes unavailable rather than a failed status request', async () => {
  const fallback = { available: false, branch: '' };
  await expect(
    optionalStatus(async () => {
      throw new Error('spawn git ENOENT');
    }, fallback),
  ).resolves.toEqual(fallback);
});

test('healthy integrations retain their actual status', async () => {
  await expect(
    optionalStatus(async () => ({ available: true }), { available: false }),
  ).resolves.toEqual({ available: true });
});
