import { access, readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

const [command, ...inputs] = process.argv.slice(2);
const endpoint = (process.env.PICLIST_ENDPOINT || 'http://127.0.0.1:36677').replace(/\/$/, '');

function apiUrl(pathname) {
  const url = new URL(pathname, `${endpoint}/`);
  const key = process.env.PICLIST_SERVER_KEY;
  const picbed = process.env.PICLIST_PICBED;
  const configName = process.env.PICLIST_CONFIG_NAME;
  if (key) url.searchParams.set('key', key);
  if (picbed) url.searchParams.set('picbed', picbed);
  if (configName) url.searchParams.set('configName', configName);
  return url;
}

async function parseResponse(response) {
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`PicList returned HTTP ${response.status} with a non-JSON response.`);
  }
  if (!response.ok || data?.success !== true) {
    throw new Error(data?.message || `PicList request failed with HTTP ${response.status}.`);
  }
  return data;
}

async function check() {
  const response = await fetch(apiUrl('/heartbeat'));
  const data = await parseResponse(response);
  console.log(JSON.stringify({ success: true, status: data.result || 'alive' }, null, 2));
}

async function upload(paths) {
  if (paths.length === 0) throw new Error('Provide at least one image path.');
  const allowedConfigs = new Set(['博客封面', '正文配图', '摄影作品']);
  if (process.env.PICLIST_PICBED !== 'github') {
    throw new Error('Set PICLIST_PICBED=github before uploading Suxilan assets.');
  }
  if (!allowedConfigs.has(process.env.PICLIST_CONFIG_NAME || '')) {
    throw new Error('Select one of the three reviewed category presets.');
  }
  const files = paths.map((path) => resolve(path));
  const config = JSON.parse(
    await readFile(join(process.env.APPDATA, 'piclist', 'data.json'), 'utf8'),
  );
  const name = process.env.PICLIST_CONFIG_NAME;
  const preset = config.uploader?.github?.configList?.find((item) => item._configName === name);
  if (!preset || preset.repo !== 'Suxilan/Cloud-Image-alpha' || preset.branch !== 'main')
    throw new Error('The named GitHub preset does not match the expected repository and branch.');
  const work = process.env.PICLIST_WORK;
  const targets = [];
  for (const file of files) {
    await access(file);
    const filename = basename(file);
    let folder;
    if (name === '摄影作品') {
      if (
        !work ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(work) ||
        !/^.+--(?:preview|display|hero|hero-mobile)-\d+\.webp$/.test(filename)
      )
        throw new Error('Specify PICLIST_WORK and a prepared WebP derivative.');
      folder = 'imagebed/photography/' + work + '/';
    } else {
      if (!/^\d{8}-\d{6}-\d{3}(?:-\d{2,})?\.(?:png|jpe?g|webp|gif|svg|avif)$/i.test(filename))
        throw new Error('Use the allocated Shanghai timestamp filename.');
      folder =
        'imagebed/' +
        (name === '博客封面' ? 'covers' : 'figures') +
        '/' +
        filename.slice(0, 4) +
        '/';
    }
    if (preset.path !== folder || preset.webPath !== folder)
      throw new Error('Preset target mismatch.');
    const target = folder + encodeURIComponent(filename);
    if (targets.includes(target)) throw new Error('Duplicate upload target.');
    const existing = await fetch(
      'https://api.github.com/repos/Suxilan/Cloud-Image-alpha/contents/' + target + '?ref=main',
    );
    if (existing.status !== 404) throw new Error('Target occupied or availability unverified.');
    targets.push(target);
  }

  const response = await fetch(apiUrl('/upload'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ list: files }),
  });
  const data = await parseResponse(response);
  if (!Array.isArray(data.result) || data.result.length !== files.length) {
    throw new Error(
      `PicList returned ${data.result?.length ?? 0} URL(s) for ${files.length} file(s).`,
    );
  }
  const urls = [];
  for (const [i, target] of targets.entries()) {
    const canonical = 'https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/' + target;
    const raw = 'https://raw.githubusercontent.com/Suxilan/Cloud-Image-alpha/main/' + target;
    if (![canonical, raw].includes(data.result[i])) throw new Error('Unexpected target returned.');
    const publicImage = await fetch(canonical);
    if (
      !publicImage.ok ||
      !Buffer.from(await publicImage.arrayBuffer()).equals(await readFile(files[i]))
    )
      throw new Error('Published bytes did not verify.');
    urls.push(canonical);
  }
  console.log(JSON.stringify({ success: true, urls }, null, 2));
}

try {
  if (command === 'check') await check();
  else if (command === 'upload') await upload(inputs);
  else throw new Error('Usage: node piclist.mjs check | upload <image-path...>');
} catch (error) {
  console.error(`[suxilan-imagebed] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
