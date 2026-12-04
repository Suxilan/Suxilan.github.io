import { randomBytes } from 'node:crypto';
import path from 'node:path';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import {
  applyTaxonomy,
  auditDeletion,
  compileDraft,
  conflictReport,
  createDraft,
  deleteContent,
  ensureStudioDirectories,
  listNotes,
  proposeTaxonomy,
  readNote,
  saveDraft,
  taxonomySnapshot,
  validateDraft,
  writeDraftToProject,
} from './content.ts';
import { commitBatch, gitDiff, gitStatus } from './git.ts';
import { picListHealth, stageAsset, uploadPlan } from './piclist.ts';
import type { StudioDraft } from './types.ts';
import { optionalStatus } from './status.ts';

const port = Number(process.env.STUDIO_API_PORT || 4311);
const uiPort = Number(process.env.STUDIO_UI_PORT || 4331);
const astroPort = Number(process.env.STUDIO_ASTRO_PORT || 4321);
const expectedOrigin = `http://127.0.0.1:${uiPort}`;
const token = randomBytes(32).toString('hex');
const app = Fastify({
  logger: { redact: ['req.headers.x-studio-token'] },
  bodyLimit: 32 * 1024 * 1024,
});

const waitForPreview = async (revision: string) => {
  const url = `http://127.0.0.1:${astroPort}/__studio/preview?slot=${encodeURIComponent(revision)}&expected=${encodeURIComponent(revision)}`;
  let diagnostic = 'Astro did not acknowledge the render mirror.';
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return { ready: true, diagnostic: '' };
      diagnostic = (await response.text()).slice(0, 500);
    } catch (error) {
      diagnostic = error instanceof Error ? error.message : 'Preview request failed.';
    }
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  return { ready: false, diagnostic };
};

const waitForAstro = async () => {
  for (let attempt = 0; attempt < 150; attempt += 1) {
    try {
      if ((await fetch(`http://127.0.0.1:${astroPort}/`)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Astro preview server did not become ready.');
};

await app.register(multipart, { limits: { files: 1, fileSize: 30 * 1024 * 1024 } });
await ensureStudioDirectories();

app.addHook('onRequest', async (request, reply) => {
  if (!request.url.startsWith('/api/') || ['/api/health', '/api/bootstrap'].includes(request.url)) {
    return;
  }
  const origin = request.headers.origin;
  if (origin && origin !== expectedOrigin)
    return reply.code(403).send({ error: 'Origin rejected.' });
  if (request.headers['x-studio-token'] !== token) {
    return reply.code(401).send({ error: 'Studio session token is missing or invalid.' });
  }
});

app.setErrorHandler((error, _request, reply) => {
  const status = error.message === 'SOURCE_CONFLICT' ? 409 : 400;
  reply.code(status).send({ error: error.message });
});

app.get('/api/health', async () => ({ ok: true }));
app.get('/api/bootstrap', async () => {
  await waitForAstro();
  return { token, astroPort };
});
app.get('/api/status', async () => ({
  node: process.version,
  astro: { available: true, url: `http://127.0.0.1:${astroPort}` },
  git: await optionalStatus(async () => ({ ...(await gitStatus()), available: true }), {
    available: false,
    branch: '',
    dirty: false,
    changes: [] as string[],
  }),
  piclist: await optionalStatus(picListHealth, {
    available: false,
    uploadReady: false,
    verifiedPresets: [],
    result: 'PicList unavailable',
  }),
}));
app.get('/api/notes', async () => listNotes());
app.get<{ Params: { '*': string } }>('/api/notes/*', async (request) =>
  readNote(request.params['*']),
);
app.post<{
  Body: { section: 'notes' | 'papers'; slug: string; kind: StudioDraft['metadata']['kind'] };
}>('/api/notes', async (request) =>
  createDraft(request.body.section, request.body.slug, request.body.kind),
);
app.put<{ Params: { '*': string }; Body: StudioDraft }>('/api/drafts/*', async (request) => {
  if (request.params['*'] !== request.body.id) throw new Error('Draft identifier mismatch.');
  const saved = await saveDraft(request.body);
  return { ...saved, validation: validateDraft(saved) };
});
app.post<{ Params: { '*': string }; Body: StudioDraft }>('/api/preview/*', async (request) => {
  if (request.params['*'] !== request.body.id) throw new Error('Draft identifier mismatch.');
  const compiled = await compileDraft(request.body);
  const preview = await waitForPreview(compiled.previewRevision);
  return {
    ...compiled,
    previewReady: preview.ready,
    previewDiagnostic: preview.diagnostic,
  };
});
app.get<{ Params: { '*': string } }>('/api/conflicts/*', async (request) =>
  conflictReport(request.params['*']),
);
app.post<{ Body: StudioDraft }>('/api/validate', async (request) => validateDraft(request.body));
app.post<{ Params: { '*': string }; Body: { publicationCandidate?: boolean } }>(
  '/api/write/*',
  async (request) =>
    writeDraftToProject(request.params['*'], Boolean(request.body.publicationCandidate)),
);
app.get('/api/taxonomy', async () => taxonomySnapshot());
app.post<{
  Body: { kind: 'categories' | 'series' | 'tags'; label: string; slug: string; confirm?: boolean };
}>('/api/taxonomy', async (request) =>
  request.body.confirm
    ? applyTaxonomy(request.body.kind, request.body.label, request.body.slug)
    : proposeTaxonomy(request.body.kind, request.body.label, request.body.slug),
);
app.post('/api/assets/plan', async (request) => {
  const fields: Record<string, string> = {};
  let image: { filename: string; buffer: Buffer } | undefined;
  for await (const part of request.parts()) {
    if (part.type === 'file') image = { filename: part.filename, buffer: await part.toBuffer() };
    else fields[part.fieldname] = String(part.value);
  }
  if (!image) throw new Error('Choose one image.');
  if (!['cover', 'figures'].includes(fields.role)) throw new Error('Invalid image role.');
  return stageAsset({
    id: fields.id,
    role: fields.role as 'cover' | 'figures',
    filename: image.filename,
    buffer: image.buffer,
  });
});
app.post<{ Body: Parameters<typeof uploadPlan>[0] & { confirm: boolean } }>(
  '/api/assets/upload',
  async (request) => {
    if (!request.body.confirm) throw new Error('Exact upload plan confirmation is required.');
    return uploadPlan(request.body);
  },
);
app.post<{ Body: { paths: string[] } }>('/api/git/diff', async (request) => ({
  diff: await gitDiff(request.body.paths),
}));
app.post<{
  Body: { paths: string[]; message: string; batch: string; createBranch: boolean };
}>('/api/git/commit', async (request) => commitBatch(request.body));
app.get<{ Params: { '*': string } }>('/api/delete-audit/*', async (request) =>
  auditDeletion(request.params['*']),
);
app.delete<{ Params: { '*': string }; Body: { confirmation: string } }>(
  '/api/notes/*',
  async (request) => deleteContent(request.params['*'], request.body.confirmation),
);

await app.listen({ host: '127.0.0.1', port });
console.log(`[studio-api] http://127.0.0.1:${port}`);
