import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { assertNoteId } from './paths.ts';
import type { StudioDraft } from './types.ts';

export type Snapshot = Map<string, StudioDraft>;
const header = Buffer.from('SUXILAN-STUDIO-1\n');
export const newCode = () => randomBytes(32).toString('base64url');
function key(code: string) {
  const bytes = Buffer.from(code, 'base64url');
  if (bytes.length !== 32 || bytes.toString('base64url') !== code)
    throw new Error('需要完整的 43 位 Studio 恢复口令。');
  return bytes;
}

// Only these fields travel. Never include preview caches, file paths supplied by a client,
// PicList settings, or a directory listing in the archive.
export function portable(draft: StudioDraft): StudioDraft {
  const { id, extension, metadata, baseHash, body, updatedAt } = draft;
  if (
    assertNoteId(id) !== id ||
    !['.md', '.mdx'].includes(extension) ||
    (baseHash !== null && !/^[a-f0-9]{64}$/.test(baseHash)) ||
    typeof body !== 'string' ||
    typeof updatedAt !== 'string' ||
    !metadata ||
    typeof metadata !== 'object' ||
    !Array.isArray(metadata.tags) ||
    !Array.isArray(metadata.resources) ||
    typeof metadata.title !== 'string'
  )
    throw new Error('草稿格式异常，已停止同步。');
  return {
    id,
    extension,
    sourcePath: 'src/content/articles/' + id + extension,
    baseHash,
    metadata,
    body,
    updatedAt,
  };
}

export function seal(snapshot: Snapshot, code: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(code), nonce);
  cipher.setAAD(header);
  const payload = JSON.stringify([...snapshot.values()].map(portable));
  if (Buffer.byteLength(payload) > 24 * 1024 * 1024)
    throw new Error('草稿超过 24 MiB，请先检查内嵌图片。');
  return Buffer.concat([
    header,
    nonce,
    cipher.update(payload, 'utf8'),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
}

export function openSnapshot(bytes: Buffer, code: string): Snapshot {
  try {
    if (!bytes.subarray(0, header.length).equals(header)) throw new Error();
    const start = header.length + 12;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key(code),
      bytes.subarray(header.length, start),
    );
    decipher.setAAD(header);
    decipher.setAuthTag(bytes.subarray(-16));
    const json = Buffer.concat([decipher.update(bytes.subarray(start, -16)), decipher.final()]);
    const records: StudioDraft[] = JSON.parse(json.toString('utf8'));
    const result: Snapshot = new Map();
    for (const item of records.map(portable)) {
      if (result.has(item.id)) throw new Error();
      result.set(item.id, item);
    }
    return result;
  } catch {
    throw new Error('口令不匹配或云端密文损坏，未覆盖任何草稿。');
  }
}

// The recovery code itself is random, never a user-selected password.
// Keep it per checkout, outside both the work tree and the Git object database.
function protect(value: string, decrypt: boolean) {
  if (process.platform !== 'win32') return Promise.resolve(value);
  const script =
    'Add-Type -AssemblyName System.Security; $ErrorActionPreference="Stop"; ' +
    '$b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); ' +
    '$v=[Security.Cryptography.ProtectedData]::' +
    (decrypt ? 'Unprotect' : 'Protect') +
    '($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); ' +
    '[Console]::Write([Convert]::ToBase64String($v))';
  return new Promise<string>((resolve, reject) => {
    const child = execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { windowsHide: true, timeout: 10000 },
      (error, out) => {
        if (error || !out) reject(new Error('Windows 无法访问本机口令，请使用原用户登录。'));
        else resolve(Buffer.from(out, 'base64').toString('base64url'));
      },
    );
    child.stdin?.on('error', () => {});
    child.stdin?.end(Buffer.from(value, 'base64url').toString('base64'));
  });
}

export const codeFile = (gitDir: string) => path.join(gitDir, 'studio-recovery');
export async function remember(gitDir: string, code: string) {
  key(code);
  await fs.writeFile(codeFile(gitDir), await protect(code, false), { flag: 'wx', mode: 0o600 });
}
export async function recall(gitDir: string) {
  const code = await protect(await fs.readFile(codeFile(gitDir), 'utf8'), true);
  key(code);
  return code;
}
