import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const args = process.argv.slice(2);
const usernameIndex = args.indexOf('--username');
const username = usernameIndex >= 0 ? args[usernameIndex + 1]?.trim() : '';

if (!username || !/^[A-Za-z0-9-]+$/.test(username)) {
  console.error(
    'Usage: node scripts/imagebed/repair-piclist-manager.mjs --username <github-username>',
  );
  process.exit(1);
}

const appData = process.env.APPDATA;
if (!appData) throw new Error('APPDATA is not available.');

const configPath = join(appData, 'piclist', 'manage.json');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupPath = `${configPath}.backup-${stamp}`;
const source = await readFile(configPath, 'utf8');
const config = JSON.parse(source);
const managers = Object.values(config.picBed ?? {});
const githubManagers = managers.filter((entry) => entry?.picBedName === 'github');

if (githubManagers.length === 0) throw new Error('No GitHub manager exists in manage.json.');

for (const manager of githubManagers) {
  manager.githubUsername = username;
  if (!manager.itemsPerPage) manager.itemsPerPage = 50;
}

await copyFile(configPath, backupPath);
await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

console.log(
  JSON.stringify(
    {
      repaired: githubManagers.length,
      username,
      backupPath,
      tokenPresent: githubManagers.every((entry) => Boolean(entry.token)),
      restartRequired: true,
    },
    null,
    2,
  ),
);
