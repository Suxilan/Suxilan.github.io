import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { failuresRoot } from '../server/paths';
import { stageAsset, uploadPlan } from '../server/piclist';

const plan = {
  local: path.join(
    path.dirname(failuresRoot),
    'assets',
    'figures',
    '2026',
    '20261204-120001-002.png',
  ),
  publicUrl:
    'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/imagebed/figures/2026/20261204-120001-002.png',
  remotePath: 'imagebed/figures/2026/20261204-120001-002.png',
  configName: '正文配图',
};
const verificationFile = path.join(path.dirname(failuresRoot), 'piclist-presets.json');
let previousVerification: string | undefined;
let piclistFixture: string;

beforeAll(async () => {
  piclistFixture = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-piclist-'));
  await fs.mkdir(path.join(piclistFixture, 'piclist'));
  await fs.writeFile(
    path.join(piclistFixture, 'piclist', 'data.json'),
    JSON.stringify({
      uploader: {
        github: {
          configList: [
            {
              _configName: plan.configName,
              repo: 'Suxilan/Cloud-Image-alpha',
              branch: 'main',
              path: 'imagebed/figures/2026/',
              webPath: 'imagebed/figures/2026/',
            },
          ],
        },
      },
    }),
  );
  vi.stubEnv('APPDATA', piclistFixture);
  try {
    previousVerification = await fs.readFile(verificationFile, 'utf8');
  } catch {}
  await fs.mkdir(path.join(path.dirname(verificationFile), 'assets'), { recursive: true });
  await fs.mkdir(path.dirname(verificationFile), { recursive: true });
  await fs.writeFile(verificationFile, JSON.stringify({ verified: ['正文配图', '博客封面'] }));
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await fs.unlink(path.join(piclistFixture, 'piclist', 'data.json'));
  await fs.rmdir(path.join(piclistFixture, 'piclist'));
  await fs.rmdir(piclistFixture);
  if (previousVerification === undefined) await fs.rm(verificationFile, { force: true });
  else await fs.writeFile(verificationFile, previousVerification);
});

const records = async () => {
  try {
    return await fs.readdir(failuresRoot);
  } catch {
    return [];
  }
};

afterEach(() => vi.unstubAllGlobals());

test('allocates Shanghai timestamps per role and keeps colliding names and image bytes distinct', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2040-12-31T16:00:00.017Z'));
  const localFiles: string[] = [];
  try {
    const buffer = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    for (const [role, ending] of [
      ['cover', 'covers/2041/20410101-000000-017.svg'],
      ['figures', 'figures/2041/20410101-000000-017.svg'],
      ['figures', 'figures/2041/20410101-000000-017-02.svg'],
    ] as const) {
      const asset = await stageAsset({ id: 'papers/test', role, filename: '结构.svg', buffer });
      localFiles.push(asset.local);
      expect(asset.remotePath).toBe('imagebed/' + ending);
      expect(await fs.readFile(asset.local)).toEqual(buffer);
    }
  } finally {
    vi.useRealTimers();
    await Promise.all(localFiles.map((file) => fs.unlink(file)));
  }
});

describe('PicList failure containment', () => {
  test('does not accept an offline uploader', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(uploadPlan(plan)).rejects.toThrow('offline');
  });

  test('records ambiguous partial success for manual review', async () => {
    const before = new Set(await records());
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 404 }))
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true, result: ['one.png', 'two.png'] }), {
            status: 200,
          }),
        ),
    );
    await expect(uploadPlan(plan)).rejects.toThrow('one verified upload result');
    const created = (await records()).filter((file) => !before.has(file));
    expect(created).toHaveLength(1);
    const record = JSON.parse(await fs.readFile(path.join(failuresRoot, created[0]), 'utf8'));
    expect(record.action).toContain('did not insert a URL or delete a remote object');
    await fs.rm(path.join(failuresRoot, created[0]), { force: true });
  });

  test('records public verification failure instead of claiming success', async () => {
    const before = new Set(await records());
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 404 }))
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ success: true, result: [plan.publicUrl] }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(new Response('missing', { status: 503 })),
    );
    await expect(uploadPlan(plan)).rejects.toThrow('Public verification failed');
    const created = (await records()).filter((file) => !before.has(file));
    expect(created).toHaveLength(1);
    await fs.rm(path.join(failuresRoot, created[0]), { force: true });
  });
});
