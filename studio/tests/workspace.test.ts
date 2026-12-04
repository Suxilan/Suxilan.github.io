import { describe, expect, it } from 'vitest';
import { documentOutline } from '../client/editor/outline';
import { normalizeWorkspace } from '../client/hooks/useWorkspacePreferences';

describe('writing workspace', () => {
  it('extracts source positions without treating code as headings', () => {
    const source =
      '# Title\n\n```md\n## Not a heading\n```\n\nSection\n-------\n\n### Detail ###\n';
    expect(documentOutline(source)).toEqual([
      { text: 'Title', level: 1, from: 0, line: 1 },
      { text: 'Section', level: 2, from: source.indexOf('Section'), line: 7 },
      { text: 'Detail', level: 3, from: source.indexOf('### Detail'), line: 10 },
    ]);
  });

  it('bounds restored preferences and rejects nonfinite values', () => {
    expect(normalizeWorkspace({ libraryWidth: 999, split: -1, fontSize: NaN })).toEqual({
      sidebar: true,
      libraryWidth: 380,
      split: 30,
      fontSize: 15,
    });
    expect(normalizeWorkspace({ sidebar: false, fontSize: 18 }).sidebar).toBe(false);
  });
});
