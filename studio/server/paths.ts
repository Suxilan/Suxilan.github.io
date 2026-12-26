import path from 'node:path';
import { promises as fs } from 'node:fs';

export const projectRoot = path.resolve(import.meta.dirname, '..', '..');
export const contentRoot = path.join(projectRoot, 'src', 'content', 'articles');
// Playwright runs during a real publication, sometimes beside an open editor.
export const testWorkspace = 'test-results/studio-workspace';
export const studioDirectory = process.env.STUDIO_E2E === '1' ? testWorkspace : '.studio';
export const studioRoot = path.join(projectRoot, studioDirectory);
export const draftsRoot = path.join(studioRoot, 'drafts');
// The preview mirror must stay in the glob declared by Astro's content loader.
export const renderRoot = path.join(projectRoot, '.studio', 'render', 'articles', '__studio__');
export const assetsRoot = path.join(studioRoot, 'assets');
export const failuresRoot = path.join(studioRoot, 'failures');

export const assertNoteId = (id: string) => {
  const normalized = id.replaceAll('\\', '/').replace(/^\/+|\/+$/g, '');
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(normalized)) {
    throw new Error('Invalid Notes identifier.');
  }
  if (normalized.split('/').includes('..')) throw new Error('Path traversal is not allowed.');
  return normalized;
};

export const inside = (root: string, candidate: string) => {
  const relative = path.relative(path.resolve(root), path.resolve(candidate));
  if (!relative || (!relative.startsWith('..') && !path.isAbsolute(relative))) return candidate;
  throw new Error('Resolved path is outside the allowed workspace.');
};

export const assertRealPathInside = async (root: string, candidate: string) => {
  inside(root, candidate);
  const resolvedRoot = await fs.realpath(root);
  let cursor = path.resolve(candidate);
  while (true) {
    try {
      cursor = await fs.realpath(cursor);
      break;
    } catch {
      const parent = path.dirname(cursor);
      if (parent === cursor) throw new Error('Cannot resolve a safe parent path.');
      cursor = parent;
    }
  }
  inside(resolvedRoot, cursor);
  return candidate;
};

export const noteSourcePath = (id: string, extension: '.md' | '.mdx' = '.md') =>
  inside(contentRoot, path.join(contentRoot, `${assertNoteId(id)}${extension}`));

export const draftPath = (id: string) =>
  inside(draftsRoot, path.join(draftsRoot, `${assertNoteId(id)}.json`));
