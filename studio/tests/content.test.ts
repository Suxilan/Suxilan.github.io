import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import {
  assertDraftDeletionEligible,
  draftDeletionConfirmation,
  hasSourceConflict,
  proposeTaxonomy,
  serializeContent,
  splitContent,
} from '../server/content';
import { assertNoteId } from '../server/paths';
import type { StudioDraft } from '../server/types';

describe('Studio content round trip', () => {
  test('normalizes pasted Windows line endings for cross-device publication', () => {
    const { metadata } = splitContent('---\ntitle: Note\n---\n');
    const source = serializeContent(undefined, metadata, 'One\r\n\r\nTwo\r\n');
    expect(source).toMatch(/One\n\nTwo\n$/);
    expect(source).not.toContain('\r');
  });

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

  test('rejects nested and unsafe article identifiers', () => {
    expect(assertNoteId('valid-entry')).toBe('valid-entry');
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

  test('only isolated drafts can be deleted and confirmation is id-bound', () => {
    const makeDraft = (draft: boolean): StudioDraft => ({
      id: 'untitled-1',
      extension: '.md',
      sourcePath: 'src/content/articles/untitled-1.md',
      baseHash: null,
      metadata: {
        title: '',
        kind: 'technical-note',
        tags: [],
        resources: [],
        featured: false,
        draft,
      },
      body: '',
      updatedAt: '2026-12-10T00:00:00.000Z',
    });
    expect(() => assertDraftDeletionEligible(makeDraft(true), true)).toThrow(/project/);
    expect(() => assertDraftDeletionEligible(makeDraft(false), false)).toThrow(/Only drafts/);
    expect(() => assertDraftDeletionEligible(makeDraft(true), false)).not.toThrow();
    expect(draftDeletionConfirmation('untitled-1')).toBe('DELETE DRAFT untitled-1');
  });
});
