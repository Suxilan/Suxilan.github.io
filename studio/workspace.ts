// Keep test compiles out of the author's live article collection.
export const testWorkspace = 'test-results/studio-workspace';
export const studioDirectory = process.env.STUDIO_E2E === '1' ? testWorkspace : '.studio';
export const articleMirror = studioDirectory + '/render/articles';
