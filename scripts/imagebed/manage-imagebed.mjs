import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const command = args[0] ?? 'plan';
const manifestArg =
  args.find((arg, index) => index > 0 && !arg.startsWith('--')) ??
  'scripts/imagebed/imagebed-migration-manifest.json';
const trustUserConfirmedRotation = args.includes('--trust-user-confirmed-rotation');
const cleanupConfirmed = args.includes('--confirm-owner-approved-cleanup');
const migratedSourceCleanupConfirmed = args.includes('--confirm-migrated-source-cleanup');
const quarantineCleanupConfirmed = args.includes('--confirm-quarantine-cleanup');
const manifest = JSON.parse(await readFile(resolve(manifestArg), 'utf8'));
const [owner, repository] = manifest.repository.split('/');
const branch = manifest.branch;
const retiredTargets = new Set(
  (manifest.quarantineCleanupCandidates ?? [])
    .filter((item) => item.ownerApproved)
    .map((item) => item.path),
);
const activeMoves = manifest.moves.filter((move) => !retiredTargets.has(move.target));

if (!owner || !repository || !branch) throw new Error('Manifest repository or branch is invalid.');

const apiBase = `https://api.github.com/repos/${owner}/${repository}`;
const publicHeaders = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'Suxilan-Imagebed-Migration',
};

async function request(path, options = {}, token = '') {
  const headers = { ...publicHeaders, ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${apiBase}${path}`, { ...options, headers });
  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    const message =
      typeof body === 'object' && body?.message ? body.message : `HTTP ${response.status}`;
    throw new Error(`GitHub API request failed (${response.status}): ${message}`);
  }
  return body;
}

async function getTree(token = '', revision = branch) {
  const body = await request(`/git/trees/${encodeURIComponent(revision)}?recursive=1`, {}, token);
  if (body.truncated) throw new Error('Incomplete GitHub tree.');
  return new Map(
    body.tree.filter((entry) => entry.type === 'blob').map((entry) => [entry.path, entry]),
  );
}

async function readCredential({ trustUserConfirmation = false } = {}) {
  const appData = process.env.APPDATA;
  if (!appData) throw new Error('APPDATA is unavailable.');
  const directory = join(appData, 'piclist');
  const managePath = join(directory, 'manage.json');
  const manage = JSON.parse(await readFile(managePath, 'utf8'));
  const manager = Object.values(manage.picBed ?? {}).find(
    (entry) => entry?.picBedName === 'github',
  );
  if (!manager?.token && command === 'copy') {
    const config = JSON.parse(await readFile(join(directory, 'data.json'), 'utf8'));
    const uploader = config.picBed?.github;
    if (
      config.picBed?.current !== 'github' ||
      uploader?.repo !== manifest.repository ||
      (uploader.branch || 'main') !== branch ||
      !uploader.token
    )
      throw new Error('No active GitHub uploader matches the frozen repository and branch.');
    for (const file of await readdir(directory)) {
      if (!file.startsWith('manage.json.backup-')) continue;
      const old = JSON.parse(await readFile(join(directory, file), 'utf8'));
      if (Object.values(old.picBed ?? {}).some((entry) => entry?.token === uploader.token))
        throw new Error(
          'Uploader matches a historical management credential. Rotate it in PicList.',
        );
    }
    return uploader.token;
  }
  if (!manager?.token) throw new Error('PicList GitHub manager token is missing.');

  // The owner may explicitly confirm rotation without allowing the migration
  // tooling to inspect or compare historical credentials.
  if (trustUserConfirmation) return manager.token;

  const backups = (await readdir(directory))
    .filter((name) => name.startsWith('manage.json.backup-'))
    .sort()
    .reverse();
  if (!backups.length)
    throw new Error('Cannot prove credential rotation: no pre-repair manage.json backup exists.');
  const backup = JSON.parse(await readFile(join(directory, backups[0]), 'utf8'));
  const previous = Object.values(backup.picBed ?? {}).find(
    (entry) => entry?.picBedName === 'github',
  );
  if (previous?.token === manager.token) {
    throw new Error(
      'Remote mutation blocked: the PicList token has not been rotated since exposure.',
    );
  }
  return manager.token;
}

function validateSources(tree) {
  const errors = [];
  for (const move of manifest.moves) {
    const source = tree.get(move.source);
    const target = tree.get(move.target);
    if (!source) errors.push(`missing source: ${move.source}`);
    else if (source.sha !== move.sha || source.size !== move.size)
      errors.push(`source changed: ${move.source}`);
    if (target && target.sha !== move.sha) errors.push(`target collision: ${move.target}`);
  }
  return errors;
}

function validateMigratedSourceCleanup(tree) {
  const errors = [];
  for (const move of manifest.moves) {
    const source = tree.get(move.source);
    const target = tree.get(move.target);
    if (!source) errors.push(`missing source: ${move.source}`);
    else if (source.sha !== move.sha || source.size !== move.size)
      errors.push(`source changed: ${move.source}`);
    if (!target) errors.push(`missing recovery target: ${move.target}`);
    else if (target.sha !== move.sha || target.size !== move.size)
      errors.push(`recovery target changed: ${move.target}`);
  }
  return errors;
}

async function createCommit(token, entries, message, expectedParent) {
  const ref = await request(`/git/ref/heads/${encodeURIComponent(branch)}`, {}, token);
  const parentSha = ref.object.sha;
  if (expectedParent && parentSha !== expectedParent)
    throw new Error('Branch changed during preflight; retry.');
  const parent = await request(`/git/commits/${parentSha}`, {}, token);
  const tree = await request(
    '/git/trees',
    {
      method: 'POST',
      body: JSON.stringify({ base_tree: parent.tree.sha, tree: entries }),
      headers: { 'Content-Type': 'application/json' },
    },
    token,
  );
  const commit = await request(
    '/git/commits',
    {
      method: 'POST',
      body: JSON.stringify({ message, tree: tree.sha, parents: [parentSha] }),
      headers: { 'Content-Type': 'application/json' },
    },
    token,
  );
  await request(
    `/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: false }),
      headers: { 'Content-Type': 'application/json' },
    },
    token,
  );
  return { parentSha, commitSha: commit.sha };
}

function encodeRepositoryPath(path) {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

async function verifyPublicTargets() {
  const failures = [];
  let verified = 0;
  for (const move of activeMoves) {
    const url = `https://cdn.jsdelivr.net/gh/${owner}/${repository}@${branch}/${encodeRepositoryPath(move.target)}`;
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (response.ok) verified += 1;
    else failures.push({ path: move.target, status: response.status });
  }
  return { checked: activeMoves.length, verified, failures };
}

if (command === 'plan') {
  const tree = await getTree();
  const errors = [];
  for (const move of manifest.moves) {
    const source = tree.get(move.source);
    const target = tree.get(move.target);
    if (source && (source.sha !== move.sha || source.size !== move.size))
      errors.push(`source changed: ${move.source}`);
    if (target && target.sha !== move.sha) errors.push(`target collision: ${move.target}`);
    if (!source && !target && !retiredTargets.has(move.target))
      errors.push(`source and target both missing: ${move.source}`);
  }
  const sourcesPresent = manifest.moves.filter(
    (move) => tree.get(move.source)?.sha === move.sha,
  ).length;
  const targetsPresent = manifest.moves.filter(
    (move) => tree.get(move.target)?.sha === move.sha,
  ).length;
  console.log(
    JSON.stringify(
      {
        repository: manifest.repository,
        branch,
        sourceObjects: manifest.moves.length,
        sourcesPresent,
        targetsPresent,
        activeTargets: activeMoves.length,
        retiredTargets: retiredTargets.size,
        approvedCleanupObjects: (manifest.cleanupCandidates ?? []).filter(
          (item) => item.ownerApproved,
        ).length,
        errors,
        credentialRead: false,
      },
      null,
      2,
    ),
  );
  if (errors.length) process.exitCode = 1;
} else if (command === 'copy') {
  const token = await readCredential({ trustUserConfirmation: trustUserConfirmedRotation });
  const head = (await request('/git/ref/heads/' + encodeURIComponent(branch), {}, token)).object
    .sha;
  const tree = await getTree(token, head);
  const errors = validateSources(tree);
  if (errors.length) throw new Error(`Copy preflight failed:\n${errors.join('\n')}`);
  const pending = manifest.moves.filter((move) => !tree.has(move.target));
  if (!pending.length) {
    console.log(JSON.stringify({ copied: 0, status: 'all-targets-already-verified' }, null, 2));
  } else {
    const result = await createCommit(
      token,
      pending.map((move) => ({
        path: move.target,
        mode: '100644',
        type: 'blob',
        sha: move.sha,
      })),
      `Reorganize imagebed assets (${pending.length} verified copies)`,
      head,
    );
    console.log(JSON.stringify({ copied: pending.length, ...result }, null, 2));
  }
} else if (command === 'verify') {
  const tree = await getTree();
  const failures = activeMoves
    .filter(
      (move) =>
        tree.get(move.target)?.sha !== move.sha || tree.get(move.target)?.size !== move.size,
    )
    .map((move) => move.target);
  console.log(
    JSON.stringify(
      { checked: activeMoves.length, verified: activeMoves.length - failures.length, failures },
      null,
      2,
    ),
  );
  if (failures.length) process.exitCode = 1;
} else if (command === 'verify-public') {
  const result = await verifyPublicTargets();
  console.log(JSON.stringify(result, null, 2));
  if (result.failures.length) process.exitCode = 1;
} else if (command === 'verify-cleanup') {
  const tree = await getTree();
  const approved = manifest.cleanupCandidates.filter((item) => item.ownerApproved);
  const stillPresent = approved.filter((item) => tree.has(item.path)).map((item) => item.path);
  console.log(
    JSON.stringify(
      { checked: approved.length, removed: approved.length - stillPresent.length, stillPresent },
      null,
      2,
    ),
  );
  if (stillPresent.length) process.exitCode = 1;
} else if (command === 'preflight-migrated-source-cleanup') {
  const tree = await getTree();
  const errors = validateMigratedSourceCleanup(tree);
  console.log(
    JSON.stringify(
      {
        checked: manifest.moves.length,
        ready: manifest.moves.length - errors.length,
        recoveryCommit: '10a3b21d83069afe6b0d255267088a97e625e3c8',
        errors,
      },
      null,
      2,
    ),
  );
  if (errors.length) process.exitCode = 1;
} else if (command === 'cleanup-migrated-sources') {
  if (!migratedSourceCleanupConfirmed) {
    throw new Error(
      'Migrated source cleanup requires the exact --confirm-migrated-source-cleanup flag.',
    );
  }
  const token = await readCredential({ trustUserConfirmation: trustUserConfirmedRotation });
  const tree = await getTree(token);
  const errors = validateMigratedSourceCleanup(tree);
  if (errors.length)
    throw new Error(`Migrated source cleanup preflight failed:\n${errors.join('\n')}`);
  const result = await createCommit(
    token,
    manifest.moves.map((move) => ({
      path: move.source,
      mode: '100644',
      type: 'blob',
      sha: null,
    })),
    `Remove ${manifest.moves.length} verified legacy imagebed source paths`,
  );
  console.log(
    JSON.stringify({ removed: manifest.moves.map((move) => move.source), ...result }, null, 2),
  );
} else if (command === 'verify-migrated-source-cleanup') {
  const tree = await getTree();
  const stillPresent = manifest.moves
    .filter((move) => tree.has(move.source))
    .map((move) => move.source);
  const targetFailures = activeMoves
    .filter((move) => tree.get(move.target)?.sha !== move.sha)
    .map((move) => move.target);
  console.log(
    JSON.stringify(
      {
        checkedSources: manifest.moves.length,
        removedSources: manifest.moves.length - stillPresent.length,
        stillPresent,
        checkedTargets: activeMoves.length,
        verifiedTargets: activeMoves.length - targetFailures.length,
        targetFailures,
      },
      null,
      2,
    ),
  );
  if (stillPresent.length || targetFailures.length) process.exitCode = 1;
} else if (command === 'cleanup-quarantine-approved') {
  if (!quarantineCleanupConfirmed) {
    throw new Error('Quarantine cleanup requires the exact --confirm-quarantine-cleanup flag.');
  }
  const approved = (manifest.quarantineCleanupCandidates ?? []).filter(
    (item) => item.ownerApproved,
  );
  if (!approved.length) throw new Error('No approved quarantine cleanup candidates exist.');
  const token = await readCredential({ trustUserConfirmation: trustUserConfirmedRotation });
  const tree = await getTree(token);
  const errors = [];
  for (const item of approved) {
    const current = tree.get(item.path);
    if (!current) errors.push(`already absent: ${item.path}`);
    else if (current.sha !== item.sha || current.size !== item.size)
      errors.push(`quarantine object changed: ${item.path}`);
  }
  if (errors.length) throw new Error(`Quarantine cleanup preflight failed:\n${errors.join('\n')}`);
  const result = await createCommit(
    token,
    approved.map((item) => ({
      path: item.path,
      mode: '100644',
      type: 'blob',
      sha: null,
    })),
    `Remove ${approved.length} owner-approved quarantined imagebed object`,
  );
  console.log(JSON.stringify({ removed: approved.map((item) => item.path), ...result }, null, 2));
} else if (command === 'verify-quarantine-cleanup') {
  const tree = await getTree();
  const approved = (manifest.quarantineCleanupCandidates ?? []).filter(
    (item) => item.ownerApproved,
  );
  const stillPresent = approved.filter((item) => tree.has(item.path)).map((item) => item.path);
  console.log(
    JSON.stringify(
      { checked: approved.length, removed: approved.length - stillPresent.length, stillPresent },
      null,
      2,
    ),
  );
  if (stillPresent.length) process.exitCode = 1;
} else if (command === 'cleanup-approved') {
  if (!cleanupConfirmed) {
    throw new Error('Cleanup requires the exact --confirm-owner-approved-cleanup flag.');
  }
  const approved = manifest.cleanupCandidates.filter((item) => item.ownerApproved);
  const token = await readCredential({ trustUserConfirmation: trustUserConfirmedRotation });
  const tree = await getTree(token);
  const errors = [];
  for (const item of approved) {
    const current = tree.get(item.path);
    if (!current) errors.push(`already absent: ${item.path}`);
    else if (!item.sha || current.sha !== item.sha)
      errors.push(`cleanup SHA mismatch: ${item.path}`);
    if (item.duplicateOf && tree.get(item.duplicateOf)?.sha !== item.sha) {
      errors.push(`duplicate recovery object mismatch: ${item.duplicateOf}`);
    }
  }
  if (errors.length) throw new Error(`Cleanup preflight failed:\n${errors.join('\n')}`);
  const result = await createCommit(
    token,
    approved.map((item) => ({
      path: item.path,
      mode: '100644',
      type: 'blob',
      sha: null,
    })),
    `Remove ${approved.length} owner-approved redundant imagebed objects`,
  );
  console.log(JSON.stringify({ removed: approved.map((item) => item.path), ...result }, null, 2));
} else {
  throw new Error(`Unknown command: ${command}`);
}
