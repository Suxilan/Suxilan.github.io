import { readFile, writeFile } from 'node:fs/promises';

const lockPath = new URL('../package-lock.json', import.meta.url);
const packagePath = new URL('../package.json', import.meta.url);
const [lock, manifest] = await Promise.all([
  readFile(lockPath, 'utf8').then(JSON.parse),
  readFile(packagePath, 'utf8').then(JSON.parse),
]);

const packages = lock.packages ?? {};
packages[''].dependencies = manifest.dependencies ?? {};
packages[''].devDependencies = manifest.devDependencies ?? {};
packages[''].optionalDependencies = manifest.optionalDependencies ?? {};

const reachable = new Set(['']);
const queue = [''];

const dependencyNames = (record = {}) =>
  new Set([
    ...Object.keys(record.dependencies ?? {}),
    ...Object.keys(record.devDependencies ?? {}),
    ...Object.keys(record.optionalDependencies ?? {}),
    ...Object.keys(record.peerDependencies ?? {}),
  ]);

const resolvePackage = (parent, name) => {
  const nested = parent ? `${parent}/node_modules/${name}` : `node_modules/${name}`;
  if (packages[nested]) return nested;
  const root = `node_modules/${name}`;
  return packages[root] ? root : undefined;
};

while (queue.length > 0) {
  const current = queue.shift();
  for (const name of dependencyNames(packages[current])) {
    const resolved = resolvePackage(current, name);
    if (!resolved || reachable.has(resolved)) continue;
    reachable.add(resolved);
    queue.push(resolved);
  }
}

let removed = 0;
for (const key of Object.keys(packages)) {
  if (reachable.has(key)) continue;
  delete packages[key];
  removed += 1;
}

await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
console.log(`Pruned ${removed} unreachable package-lock entries.`);
