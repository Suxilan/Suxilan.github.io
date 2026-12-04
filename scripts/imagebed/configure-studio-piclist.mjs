import { randomUUID } from 'node:crypto';
import { copyFile, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [command = 'inspect', work = 'dianchi-dusk'] = process.argv.slice(2);
if (!['apply', 'inspect'].includes(command) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(work))
  throw new Error('Usage: configure-studio-piclist.mjs [inspect|apply] [work-slug]');
const configPath = join(process.env.APPDATA, 'piclist', 'data.json');
const original = await readFile(configPath, 'utf8');
const config = JSON.parse(original);
const presets = config.uploader?.github?.configList;
const repo = 'Suxilan/Cloud-Image-alpha';
const source = presets?.find((p) => p.repo === repo && p.token && (p.branch || 'main') === 'main');
if (!source) throw new Error('No matching main-branch GitHub uploader in PicList.');
const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Shanghai' }).format(
  new Date(),
);
const targets = [
  ['博客封面', 'imagebed/covers/' + year + '/'],
  ['正文配图', 'imagebed/figures/' + year + '/'],
  ['摄影作品', 'imagebed/photography/' + work + '/'],
];
const skipProcessExtList = 'png,jpg,jpeg,webp,gif,svg,avif';
const buildIn = (config.buildIn ??= {});
const settings = (buildIn.list ??= []);
for (const [name, path] of targets) {
  const matches = presets.filter((p) => p._configName === name);
  if (matches.length > 1) throw new Error('Duplicate preset name: ' + name);
  let preset = matches[0];
  if (command === 'apply') {
    if (preset && preset.repo !== repo)
      throw new Error('Preset belongs to a different repository.');
    if (!preset) {
      preset = { ...source, _id: randomUUID(), _configName: name };
      presets.push(preset);
    }
    if (presets.some((p) => p !== preset && p._id === preset._id))
      throw new Error('Shared preset ID: ' + name);
    Object.assign(preset, {
      path,
      webPath: path,
      repo,
      branch: 'main',
      customUrl: 'https://cdn.jsdelivr.net/gh/' + repo + '@main',
    });
    // The exact timestamp filename is allocated before the upload is confirmed.
    const policy = {
      id: preset._id,
      autoRename: false,
      manualRename: false,
      rename: { enable: false, format: '{filename}' },
      skipProcess: { skipProcessExtList },
      compress: {
        quality: 100,
        isConvert: false,
        isReSize: false,
        isReSizeByPercent: false,
        isRotate: false,
        isFlip: false,
        isFlop: false,
        isRemoveExif: false,
      },
      watermark: { isAddWatermark: false },
    };
    const i = settings.findIndex((s) => s.id === preset._id);
    if (i === -1) settings.push(policy);
    else settings[i] = policy;
    if (config.picBed.github?._id === preset._id) config.picBed.github = { ...preset };
  }
  const policy = settings.find((s) => s.id === preset?._id);
  console.log(
    JSON.stringify({
      name,
      path,
      matches: preset?.path === path && preset?.webPath === path,
      uniqueId: !!preset?._id && presets.filter((p) => p._id === preset._id).length === 1,
      preserveBytes: policy?.skipProcess?.skipProcessExtList === skipProcessExtList,
      preserveName: policy?.rename?.enable === false && !policy.autoRename && !policy.manualRename,
    }),
  );
}
if (command === 'apply' && JSON.stringify(config) !== JSON.stringify(JSON.parse(original))) {
  const backup = configPath + '.backup-library-' + Date.now();
  if ((await readFile(configPath, 'utf8')) !== original)
    throw new Error('PicList configuration changed during inspection.');
  await copyFile(configPath, backup);
  const temp = configPath + '.' + randomUUID() + '.tmp';
  await writeFile(temp, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await rename(temp, configPath);
  console.log('Backup: ' + backup);
}
