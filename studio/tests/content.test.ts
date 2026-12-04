import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import {
  hasSourceConflict,
  proposeTaxonomy,
  serializeContent,
  splitContent,
} from '../server/content';
import { assertNoteId } from '../server/paths';

describe('Studio content round trip', () => {
  test('preserves body text while updating frontmatter', () => {
    const source = `---\n# retained comment\ntitle: Old\ntags: [Attention]\n---\n\nBody with $x^2$ and **meaning**.\n`;
    const parsed = splitContent(source);
    const output = serializeContent(
      source,
      { ...parsed.metadata, title: 'New', resources: [], featured: false, draft: true },
      parsed.body,
    );
    expect(output).toContain('# retained comment');
    expect(output).toContain('title: New');
    expect(output).toContain('Body with $x^2$ and **meaning**.');
    expect(splitContent(output).metadata.draft).toBe(true);
  });

  test('rejects paths outside Notes and Papers', () => {
    expect(assertNoteId('notes/valid-entry')).toBe('notes/valid-entry');
    expect(() => assertNoteId('../profile/owner')).toThrow();
    expect(() => assertNoteId('photography/entry')).toThrow();
  });

  test('detects controlled taxonomy collisions', () => {
    expect(() => proposeTaxonomy('tags', ' ', 'valid')).toThrow();
    expect(() => proposeTaxonomy('tags', 'New\nName', 'valid')).toThrow();
    expect(() => proposeTaxonomy('tags', 'Attention', 'new-attention')).toThrow();
    expect(proposeTaxonomy('tags', 'Representation Learning', 'representation-learning')).toEqual({
      kind: 'tags',
      label: 'Representation Learning',
      slug: 'representation-learning',
      affectedRoutes: ['/tags/representation-learning/'],
    });
  });

  test('blocks changed and unexpectedly removed sources', () => {
    const hash = createHash('sha256').update('original').digest('hex');
    expect(hasSourceConflict(hash, 'original')).toBe(false);
    expect(hasSourceConflict(hash, 'changed')).toBe(true);
    expect(hasSourceConflict(hash, null)).toBe(true);
    expect(hasSourceConflict(null, null)).toBe(false);
  });
});
