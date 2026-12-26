import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { failuresRoot } from '../server/paths';
import { stageAsset, uploadPlan, presetCheck, picListHealth } from '../server/piclist';

// Never activate a real Studio installation during a test.
vi.mock('../server/paths.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../server/paths')>();
  const root = real.studioRoot + '/cache/piclist-test-' + crypto.randomUUID();
  return { ...real, assetsRoot: root + '/assets', failuresRoot: root + '/failures' };
});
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

let piclistFixture: string;

beforeAll(async () => {
  piclistFixture = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-piclist-'));
  await fs.mkdir(path.join(piclistFixture, 'piclist'));
  await fs.writeFile(
    path.join(piclistFixture, 'piclist', 'data.json'),
    JSON.stringify({
      picBed: { current: 'github' },
      buildIn: {
        list: [
          { id: 'fixture', rename: { enable: false }, skipProcess: { skipProcessExtList: 'png' } },
        ],
      },
      uploader: {
        github: {
          configList: [
            {
              _configName: plan.configName,
              _id: 'fixture',
              token: 'test',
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

  await fs.mkdir(path.join(path.dirname(verificationFile), 'assets'), { recursive: true });
  await fs.mkdir(path.dirname(verificationFile), { recursive: true });
  await fs.writeFile(verificationFile, JSON.stringify({ verified: ['正文配图', '博客封面'] }));
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await fs.unlink(path.join(piclistFixture, 'piclist', 'data.json'));
  await fs.rmdir(path.join(piclistFixture, 'piclist'));
  await fs.rmdir(piclistFixture);
  const root = path.dirname(verificationFile);
  if (
    path.basename(root).startsWith('piclist-test-') &&
    path.dirname(root) === path.resolve('.studio/cache')
  )
    await fs.rm(root, { recursive: true, force: true });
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
      const asset = await stageAsset({ id: 'test', role, filename: '结构.svg', buffer });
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

test('first-use verification requires the reviewed IDs and confirms exact marker bytes', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
  try {
    await fs.writeFile(verificationFile, JSON.stringify({ verified: ['博客封面', '博客封面'] }));
    let posted = 0;
    let stored: Buffer | undefined;
    let publicUrl = '';
    vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
      const url = new URL(input);
      if (url.pathname === '/heartbeat') return Response.json({ success: true });
      if (url.hostname === 'api.github.com') return new Response(null, { status: 404 });
      if (url.pathname === '/upload') {
        expect(url.searchParams.get('configName')).toBe('正文配图');
        const file = JSON.parse(String(init?.body)).list[0];
        stored = await fs.readFile(file);
        posted++;
        return Response.json({ success: true, result: [publicUrl] });
      }
      expect(url.href).toBe(publicUrl);
      return new Response(new Uint8Array(stored!));
    });
    expect((await picListHealth()).uploadReady).toBe(false);
    const list = await presetCheck();
    expect(list).toHaveLength(1);
    publicUrl = 'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/' + list[0].remotePath;
    await expect(presetCheck(['wrong'])).rejects.toThrow('清单');
    expect(posted).toBe(0);
    await presetCheck(list.map((m) => m.planId));
    expect(posted).toBe(1);
    expect((await picListHealth()).uploadReady).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
