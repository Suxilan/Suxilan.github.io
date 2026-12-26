import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { atomicWrite } from './atomic-write.ts';
import { assetsRoot, assertNoteId, assertRealPathInside, failuresRoot, inside } from './paths.ts';

const endpoint = process.env.PICLIST_ENDPOINT || 'http://127.0.0.1:36677';
const presetVerificationFile = path.join(path.dirname(assetsRoot), 'piclist-presets.json');
const allowedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif']);

const verifiedPresets = async () => {
  try {
    const record = JSON.parse(await fs.readFile(presetVerificationFile, 'utf8')) as {
      verified?: string[];
    };
    return [
      ...new Set(record.verified?.filter((name) => ['博客封面', '正文配图'].includes(name)) || []),
    ];
  } catch {
    return [];
  }
};

export const picListHealth = async () => {
  try {
    const response = await fetch(`${endpoint}/heartbeat`, { signal: AbortSignal.timeout(1500) });
    const body = (await response.json()) as { success?: boolean; result?: string };
    const verified = await verifiedPresets();
    return {
      available: response.ok && body.success === true,
      uploadReady: response.ok && body.success === true && verified.length === 2,
      verifiedPresets: verified,
      result: body.result || '',
    };
  } catch (error) {
    return {
      available: false,
      uploadReady: false,
      verifiedPresets: [] as string[],
      result: error instanceof Error ? error.message : 'Unavailable',
    };
  }
};

export const stageAsset = async ({
  id,
  role,
  filename,
  buffer,
}: {
  id: string;
  role: 'cover' | 'figures';
  filename: string;
  buffer: Buffer;
}) => {
  const noteId = assertNoteId(id);
  const planId = randomUUID();
  const extension = path.extname(filename).toLowerCase();
  if (!allowedExtensions.has(extension)) throw new Error('Unsupported image format: ' + extension);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  const stamp = `${parts.year}${parts.month}${parts.day}-${parts.hour}${parts.minute}${parts.second}-${parts.fractionalSecond}`;
  const bucket = role === 'cover' ? 'covers' : 'figures';
  const directory = inside(assetsRoot, path.join(assetsRoot, bucket, parts.year));
  await fs.mkdir(assetsRoot, { recursive: true });
  await assertRealPathInside(assetsRoot, directory);
  await fs.mkdir(directory, { recursive: true });
  let name = stamp + extension;
  for (let suffix = 2; ; suffix++) {
    try {
      await fs.writeFile(path.join(directory, name), buffer, { flag: 'wx' });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      name = stamp + '-' + String(suffix).padStart(2, '0') + extension;
    }
  }
  const local = path.join(directory, name);
  let metadata: Record<string, unknown> = {};
  if (path.extname(name).toLowerCase() !== '.svg') {
    const image = await sharp(buffer).metadata();
    metadata = {
      width: image.width,
      height: image.height,
      format: image.format,
      bytes: buffer.byteLength,
      exifPresent: Boolean(image.exif || image.xmp),
    };
  }
  const remotePath = `imagebed/${bucket}/${parts.year}/${name}`;
  const publicUrl = `https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/${remotePath}`;
  return {
    planId,
    id: noteId,
    role,
    filename: name,
    local,
    remotePath,
    publicUrl,
    configName: role === 'cover' ? '博客封面' : '正文配图',
    metadata,
    markdown:
      role === 'cover'
        ? publicUrl
        : `![${path.basename(filename, path.extname(filename))}](${publicUrl})`,
  };
};

const markerPermit = Symbol('verified marker');
export const uploadPlan = async (
  plan: {
    local: string;
    publicUrl: string;
    remotePath: string;
    configName: string;
  },
  permit?: typeof markerPermit,
) => {
  inside(assetsRoot, plan.local);
  if (!['博客封面', '正文配图'].includes(plan.configName)) {
    throw new Error('PicList configuration is not a canonical Studio preset.');
  }
  if (permit !== markerPermit && !(await verifiedPresets()).includes(plan.configName)) {
    throw new Error(
      `${plan.configName} is not activated. Authorize and verify its harmless marker upload first.`,
    );
  }
  const bucket = plan.configName === '博客封面' ? 'covers' : 'figures';
  const relative = path.relative(assetsRoot, plan.local).split(path.sep).join('/');
  const name = path.basename(plan.local);
  const expectedPath = `imagebed/${bucket}/${name.slice(0, 4)}/${name}`;
  if (
    !/^\d{8}-\d{6}-\d{3}(?:-\d{2,})?\.[a-z0-9]+$/.test(name) ||
    !allowedExtensions.has(path.extname(name)) ||
    'imagebed/' + relative !== expectedPath ||
    plan.remotePath !== expectedPath ||
    plan.publicUrl !== 'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/' + expectedPath
  )
    throw new Error('The staged image does not match its confirmed upload target.');
  await assertRealPathInside(assetsRoot, plan.local);
  const configPath =
    process.env.PICLIST_CONFIG_FILE ||
    (process.env.APPDATA && path.join(process.env.APPDATA, 'piclist', 'data.json'));
  if (!configPath) throw new Error('请设置 PICLIST_CONFIG_FILE 指向本机 PicList 的 data.json。');
  let config;
  try {
    config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  } catch {
    throw new Error('无法读取 PicList 配置，请检查 data.json。');
  }
  const presets = config.uploader?.github?.configList || [];
  const preset = presets.find((p: { _configName: string }) => p._configName === plan.configName);
  const policy = config.buildIn?.list?.find((p: { id: string }) => p.id === preset?._id);
  if (
    config.picBed?.current !== 'github' ||
    !preset?._id ||
    !preset.token ||
    presets.filter(
      (p: { _id: string; _configName: string }) =>
        p._id === preset._id || p._configName === plan.configName,
    ).length !== 1 ||
    !policy ||
    policy.autoRename ||
    policy.manualRename ||
    policy.rename?.enable !== false ||
    !policy.skipProcess?.skipProcessExtList?.split(',').includes(path.extname(name).slice(1))
  )
    throw new Error('请检查 PicList 的 GitHub 上传器、独立预设与保留原名、原图设置。');
  const folder = path.posix.dirname(expectedPath) + '/';
  if (
    !preset ||
    preset.repo !== 'Suxilan/Cloud-Image-alpha' ||
    preset.branch !== 'main' ||
    preset.path !== folder ||
    preset.webPath !== folder
  )
    throw new Error(
      'PicList preset no longer matches the confirmed folder. Check the configured year.',
    );
  const existing = await fetch(
    'https://api.github.com/repos/Suxilan/Cloud-Image-alpha/contents/' + expectedPath + '?ref=main',
    { signal: AbortSignal.timeout(10000) },
  );
  if (existing.ok) {
    // A prior upload can finish before the CDN propagates. Never overwrite it.
    const published = await fetch(plan.publicUrl, { signal: AbortSignal.timeout(10000) });
    if (
      published.ok &&
      Buffer.from(await published.arrayBuffer()).equals(await fs.readFile(plan.local))
    )
      return { success: true, returned: plan.publicUrl, publicUrl: plan.publicUrl };
  }
  if (existing.status !== 404)
    throw new Error(
      existing.ok
        ? 'Target already exists. Stage the image again.'
        : 'Cannot verify target availability.',
    );
  const key = process.env.PICLIST_SERVER_KEY;
  const url = new URL('/upload', endpoint);
  url.searchParams.set('picbed', 'github');
  url.searchParams.set('configName', plan.configName);
  if (key) url.searchParams.set('key', key);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ list: [plan.local] }),
    signal: AbortSignal.timeout(60000),
  });
  const body = (await response.json()) as { success?: boolean; result?: string[] };
  if (!response.ok || !body.success || body.result?.length !== 1) {
    if (body.result?.length)
      await recordUnresolved(plan, body.result, 'partial-or-ambiguous-response');
    throw new Error('PicList did not return one verified upload result.');
  }
  const returned = body.result[0];
  const expectedTail = plan.remotePath.split('/').map(encodeURIComponent).join('/');
  if (
    returned !==
      'https://raw.githubusercontent.com/Suxilan/Cloud-Image-alpha/main/' + expectedTail &&
    returned !== plan.publicUrl
  ) {
    await recordUnresolved(plan, [returned], 'target-mismatch');
    throw new Error('PicList 返回地址与确认清单不一致，未替换链接。');
  }
  const publicResponse = await fetch(plan.publicUrl, { signal: AbortSignal.timeout(10_000) });
  if (!publicResponse.ok) {
    await recordUnresolved(plan, [returned], `public-verification-${publicResponse.status}`);
    throw new Error(`Public verification failed with ${publicResponse.status}.`);
  }
  const published = Buffer.from(await publicResponse.arrayBuffer());
  if (!published.equals(await fs.readFile(plan.local))) {
    await recordUnresolved(plan, [returned], 'public-bytes-differ');
    throw new Error('Published bytes differ from the staged file.');
  }
  return { success: true, returned, publicUrl: plan.publicUrl };
};

const recordUnresolved = async (
  plan: { local: string; publicUrl: string; remotePath: string; configName: string },
  returned: string[],
  reason: string,
) => {
  await fs.mkdir(failuresRoot, { recursive: true });
  const record = {
    recordedAt: new Date().toISOString(),
    reason,
    expectedRemotePath: plan.remotePath,
    expectedPublicUrl: plan.publicUrl,
    configName: plan.configName,
    returned,
    action: 'Manual review required. Studio did not insert a URL or delete a remote object.',
  };
  await fs.writeFile(
    path.join(failuresRoot, `piclist-${Date.now()}-${randomUUID()}.json`),
    `${JSON.stringify(record, null, 2)}\n`,
    'utf8',
  );
};

// Only server-generated test PNGs can exercise a preset before activation.
type Marker = Awaited<ReturnType<typeof stageAsset>>;
let markers: Marker[] = [];
let verifying = false;
export async function presetCheck(confirmIds?: string[]) {
  if (verifying) throw new Error('预设验证正在进行中。');
  verifying = true;
  try {
    const status = await picListHealth();
    if (!status.available) throw new Error('请先启动 PicList 并开启本地服务。');
    const bytes = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#315b4b' },
    })
      .png()
      .toBuffer();
    if (confirmIds === undefined) {
      for (const role of ['cover', 'figures'] as const) {
        const name = role === 'cover' ? '博客封面' : '正文配图';
        if (!status.verifiedPresets.includes(name) && !markers.some((m) => m.role === role))
          markers.push(
            await stageAsset({ id: 'studio-check', role, filename: 'check.png', buffer: bytes }),
          );
      }
      return markers.map(({ planId, configName, remotePath }) => ({
        planId,
        configName,
        remotePath,
      }));
    }
    if (
      !markers.length ||
      JSON.stringify(confirmIds) !== JSON.stringify(markers.map((m) => m.planId))
    )
      throw new Error('验证清单已过期，请重新检查。');
    const verified = new Set(status.verifiedPresets);
    for (const marker of [...markers]) {
      await assertRealPathInside(assetsRoot, marker.local);
      if (!bytes.equals(await fs.readFile(marker.local)))
        throw new Error('测试文件已变更，验证终止。');
      await uploadPlan(marker, markerPermit);
      verified.add(marker.configName);
      await atomicWrite(presetVerificationFile, JSON.stringify({ verified: [...verified] }));
      markers = markers.filter((m) => m !== marker);
    }
    return [];
  } finally {
    verifying = false;
  }
}
export async function startPicList() {
  if ((await picListHealth()).available) return;
  if (process.platform !== 'win32') throw new Error('请手动启动 PicList，再刷新连接。');
  await promisify(execFile)(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      String.raw`
    $ErrorActionPreference='Stop'
    $links=Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs","$env:ProgramData\Microsoft\Windows\Start Menu\Programs" -Filter 'PicList.lnk' -Recurse -ErrorAction SilentlyContinue
    foreach($link in $links){
      $exe=(New-Object -ComObject WScript.Shell).CreateShortcut($link.FullName).TargetPath
      if ($exe -match '^[A-Z]:\\.+\\PicList\.exe$' -and (Test-Path -LiteralPath $exe -PathType Leaf)) {
        Start-Process -FilePath $exe -WindowStyle Hidden
        exit 0
      }
    }
    exit 1
  `,
    ],
    { windowsHide: true, timeout: 8000 },
  ).catch(() => {
    throw new Error('未找到 PicList 开始菜单快捷方式，请手动启动后刷新。');
  });
}
