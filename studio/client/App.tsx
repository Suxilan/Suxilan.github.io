import { stageImage } from './stage-image';
import { hasLocalAssets, imageReferences, replaceImageUrl } from '../shared-assets';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { api, bootstrap, jsonRequest } from './api';
import { useReaderPreview } from './hooks/useReaderPreview';
import { useDraftStorage } from './hooks/useDraftStorage';
import { useWorkspacePreferences } from './hooks/useWorkspacePreferences';
import { PaneDivider } from './components/PaneDivider';
import { DocumentOutline } from './components/DocumentOutline';
import { WritingStatus } from './components/WritingStatus';
import { AssetPanel } from './components/AssetPanel';
import { EditorToolbar } from './components/EditorToolbar';
import { MarkdownEditor } from './components/MarkdownEditor';
import { MetadataForm } from './components/MetadataForm';
import { PreviewPane } from './components/PreviewPane';
import { LifecyclePanel } from './components/LifecyclePanel';
import type { NoteSummary, StudioDraft, StudioMetadata, Taxonomy } from './types';
import type { EditorHandle } from './editor/types';

type StudioSurface = 'split' | 'source' | 'review' | 'metadata';

type Status = {
  node: string;
  astro: { available: boolean; url: string };
  git: { available: boolean; branch: string; dirty: boolean; changes: string[] };
  piclist: { available: boolean; uploadReady: boolean; verifiedPresets: string[]; result: string };
};

const emptyTaxonomy: Taxonomy = { categories: [], series: [], tags: [] };
const draftFingerprint = (draft?: StudioDraft) =>
  draft ? JSON.stringify([draft.id, draft.body, draft.metadata]) : '';

export function App() {
  const [astroPort, setAstroPort] = useState(4321);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [taxonomy, setTaxonomy] = useState<Taxonomy>(emptyTaxonomy);
  const [status, setStatus] = useState<Status>();
  const [statusWarning, setStatusWarning] = useState('');
  const [draft, setDraft] = useState<StudioDraft>();
  const persistedDraft = useRef('');
  const currentDraft = useRef(draft);
  currentDraft.current = draft;
  const hasNewEdits = (snapshot: StudioDraft | undefined) =>
    currentDraft.current?.id !== snapshot?.id ||
    currentDraft.current?.body !== snapshot?.body ||
    currentDraft.current?.metadata !== snapshot?.metadata;
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [surface, setSurface] = useState<StudioSurface>('split');
  const [editor, setEditor] = useState<EditorHandle>();
  const { preferences, update: updateWorkspace, reset: resetWorkspace } = useWorkspacePreferences();
  const [sidebarTab, setSidebarTab] = useState<'library' | 'outline'>('library');
  const [toolsOpen, setToolsOpen] = useState(false);
  const openAssets = () => {
    setToolsOpen(true);
    setFocused(false);
    setSurface('split');
    const panel = document.querySelector<HTMLDetailsElement>('[data-assets-panel]');
    if (panel) panel.open = true;
  };
  const [helpOpen, setHelpOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const previousSurface = useRef<StudioSurface>('split');
  const [cursor, setCursor] = useState({ line: 1, column: 1, selected: 0 });
  const toggleFocus = () => {
    if (focused) setSurface(previousSurface.current);
    else {
      previousSurface.current = surface;
      setSurface('source');
    }
    setFocused(!focused);
  };
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [viewport, setViewport] = useState<'fit' | 'mobile' | 'tablet' | 'desktop'>('fit');
  const [message, setMessage] = useState('正在启动写作台…');
  const [validation, setValidation] = useState<{ valid: boolean; issues: string[] }>({
    valid: true,
    issues: [],
  });
  const [diff, setDiff] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [batchIds, setBatchIds] = useState<string[]>([]);
  const [includeTaxonomy, setIncludeTaxonomy] = useState(false);
  const [createBranch, setCreateBranch] = useState(true);
  const [commitMessage, setCommitMessage] = useState('content(notes): curated notes update');
  const [batchName, setBatchName] = useState('curated-update');
  const [newSlug, setNewSlug] = useState('');
  const [newKind, setNewSection] = useState<
    'technical-note' | 'paper-reading' | 'essay' | 'photo-journal'
  >('technical-note');
  const saveGeneration = useRef(0);
  const operationLock = useRef(false);
  const [operationPending, setOperationPending] = useState(false);
  const beginOperation = () => {
    if (operationLock.current) return false;
    operationLock.current = true;
    setOperationPending(true);
    return true;
  };
  const endOperation = () => {
    operationLock.current = false;
    setOperationPending(false);
  };
  const { enqueue, saveSnapshot } = useDraftStorage();

  const refreshLibrary = async () => {
    // Health checks are optional and must not delay or discard a successful content read.
    void api<Status>('/api/status')
      .then((next) => {
        setStatus(next);
        setStatusWarning(
          next.git.available === false ? 'Git 不可用；文章编辑与预览不受影响。' : '',
        );
      })
      .catch(() => {
        setStatus(undefined);
        setStatusWarning('工具状态检查失败；文章编辑与预览不受影响。');
      });
    const [noteData, taxonomyData] = await Promise.all([
      api<NoteSummary[]>('/api/notes'),
      api<Taxonomy>('/api/taxonomy'),
    ]);
    setNotes(noteData);
    setTaxonomy(taxonomyData);
  };

  useEffect(() => {
    bootstrap()
      .then(async ({ astroPort: port }) => {
        setAstroPort(port);
        await refreshLibrary();
        setMessage('本地草稿已就绪。');
      })
      .catch((error) => setMessage(error.message));
  }, []);

  useEffect(() => {
    if (!draft || operationPending || draftFingerprint(draft) === persistedDraft.current) return;
    const generation = ++saveGeneration.current;
    const timer = window.setTimeout(async () => {
      if (generation !== saveGeneration.current) return;
      try {
        const saved = await saveSnapshot(draft);
        persistedDraft.current = draftFingerprint(draft);
        if (generation !== saveGeneration.current) return;
        setBatchIds((ids) => (ids.includes(draft.id) ? ids : [...ids, draft.id]));
        setDraft(
          (current) =>
            current && { ...current, baseHash: saved.baseHash, updatedAt: saved.updatedAt },
        );
        setValidation(saved.validation);
        setMessage(
          !saved.validation.valid ? 'Draft saved with validation issues.' : '已自动保存本地草稿。',
        );
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Autosave failed.');
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [draft?.body, draft?.metadata, draft?.id, operationPending]);

  const { revision, compiling, previewStale, compilePreview } = useReaderPreview(draft, {
    enqueue,
    onValidation: setValidation,
    onMessage: setMessage,
  });

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !draft) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        setFocused(false);
        if (surface === 'source' || surface === 'metadata') setSurface('split');
        void compilePreview();
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveSnapshot(draft)
          .then(() => setMessage('Saved to isolated draft.'))
          .catch((error) => setMessage(error.message));
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [draft, compiling, surface]);

  const filteredNotes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (kindFilter !== 'all' && note.kind !== kindFilter) return false;
      if (filter === 'draft' && !note.draft) return false;
      if (filter === 'published' && note.draft) return false;
      if (!needle) return true;
      return [note.title, note.id, note.category, note.series, ...note.tags]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [notes, query, filter, kindFilter]);

  const openNote = async (id: string) => {
    if (!beginOperation()) return;
    setMessage(`Opening ${id}…`);
    try {
      if (draft && draftFingerprint(draft) !== persistedDraft.current) {
        ++saveGeneration.current;
        await saveSnapshot(draft);
      }
      const next = await api<StudioDraft>(`/api/notes/${id}`);
      if (hasNewEdits(draft)) {
        setMessage('切换期间正文有新修改，已保留当前文章。请稍后再次切换。');
        return;
      }
      persistedDraft.current = draftFingerprint(next);
      setDraft(next);
      setValidation(await api<typeof validation>('/api/validate', jsonRequest('POST', next)));
      setSurface('split');
      setFocused(false);
      if (window.innerWidth < 900) updateWorkspace({ sidebar: false });
      await refreshLibrary();
      setDiff('');
      setMessage('文章已打开；修改仅暂存于本地，确认后才写入项目。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not open note.');
    } finally {
      endOperation();
    }
  };

  const createNote = async () => {
    if (!beginOperation()) return;
    try {
      if (draft && draftFingerprint(draft) !== persistedDraft.current) {
        ++saveGeneration.current;
        await saveSnapshot(draft);
      }
      const next = await api<StudioDraft>(
        '/api/notes',
        jsonRequest('POST', {
          slug: newSlug,
          kind: newKind,
        }),
      );
      if (hasNewEdits(draft)) {
        await refreshLibrary();
        setMessage('新草稿已创建；当前文章有新修改，暂不切换。可从文章库打开新草稿。');
        return;
      }
      setDraft(next);
      setValidation(await api<typeof validation>('/api/validate', jsonRequest('POST', next)));
      setSurface('metadata');
      setCreateOpen(false);
      setFocused(false);
      if (window.innerWidth < 900) updateWorkspace({ sidebar: false });
      setNewSlug('');
      await refreshLibrary();
      setMessage('New isolated draft created.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create draft.');
    } finally {
      endOperation();
    }
  };

  const write = async (publicationCandidate: boolean) => {
    if (!draft) return;
    if (hasLocalAssets(draft.body, draft.metadata.cover)) {
      openAssets();
      setMessage('请先完成图片入库；待处理图片不会写入公开项目。');
      return;
    }
    if (
      publicationCandidate &&
      !confirm('Write this as draft: false after validation? This still does not push or deploy.')
    )
      return;
    if (!beginOperation()) return;
    try {
      ++saveGeneration.current;
      await saveSnapshot(draft);
      const next = await api<StudioDraft>(
        `/api/write/${draft.id}`,
        jsonRequest('POST', { publicationCandidate }),
      );
      setDraft((current) =>
        current?.id !== draft.id
          ? current
          : current.body === draft.body && current.metadata === draft.metadata
            ? next
            : { ...current, baseHash: next.baseHash, updatedAt: next.updatedAt },
      );
      await refreshLibrary();
      setMessage(
        publicationCandidate
          ? 'Publication candidate written to the repository.'
          : 'Repository draft written with draft: true.',
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'SOURCE_CONFLICT') {
        const report = await api<{ diff: string }>(`/api/conflicts/${draft.id}`);
        setDiff(report.diff);
        setMessage(
          'The source changed outside Studio. Writing is blocked; the conflict diff is open below.',
        );
      } else setMessage(error instanceof Error ? error.message : 'Write failed.');
    } finally {
      endOperation();
    }
  };

  const inspectDiff = async () => {
    if (!draft) return;
    try {
      const paths = selectedBatchPaths();
      const result = await api<{ diff: string }>('/api/git/diff', jsonRequest('POST', { paths }));
      setDiff(result.diff || 'No repository change yet.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not read Git diff.');
    }
  };

  const commit = async () => {
    if (!draft) return;
    const paths = selectedBatchPaths();
    if (
      !confirm(
        `Create a local Studio branch and commit only:\n${paths.join('\n')}\n\n${commitMessage}`,
      )
    )
      return;
    try {
      const result = await api<{ commit: string; branch: string }>(
        '/api/git/commit',
        jsonRequest('POST', {
          paths,
          message: commitMessage,
          batch: batchName,
          createBranch,
        }),
      );
      setMessage(`Local commit ${result.commit} created on ${result.branch}. Nothing was pushed.`);
      await refreshLibrary();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Commit failed.');
    }
  };

  const selectedBatchPaths = () => {
    const selected = notes
      .filter((note) => batchIds.includes(note.id))
      .map((note) => note.sourcePath);
    if (draft && batchIds.includes(draft.id) && !selected.includes(draft.sourcePath))
      selected.push(draft.sourcePath);
    if (includeTaxonomy) selected.push('src/data/taxonomy.ts');
    return [...new Set(selected)];
  };

  const toggleBatch = (id: string) =>
    setBatchIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const target = draft ? `/notes/${draft.id}/` : '/notes/';

  return (
    <div
      class={`studio-shell${focused ? ' is-focused' : ''}`}
      style={{
        '--library-width': `${preferences.libraryWidth}px`,
        '--source-share': `${preferences.split}%`,
        '--editor-font-size': `${preferences.fontSize}px`,
      }}
    >
      <header class="studio-header">
        <div class="studio-brand">
          <span class="studio-mark">SA</span>
          <div>
            <strong>Suxilan Archive</strong>
            <span>本地写作台 · Studio</span>
          </div>
        </div>
        <div class="workspace-controls">
          <button
            aria-label="切换侧边栏"
            aria-expanded={preferences.sidebar && !focused}
            onClick={() => {
              setFocused(false);
              updateWorkspace({ sidebar: !preferences.sidebar });
            }}
          >
            侧边栏
          </button>
          <button disabled={!draft} aria-pressed={focused} onClick={toggleFocus}>
            {focused ? '退出专注' : '专注写作'}
          </button>
          <button aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
            快捷键
          </button>
        </div>
        <div class="system-status">
          <span class={status?.astro.available ? 'status-dot is-ok' : 'status-dot'} /> Astro
          <span
            class={
              status?.piclist.uploadReady
                ? 'status-dot is-ok'
                : status?.piclist.available
                  ? 'status-dot is-warn'
                  : 'status-dot'
            }
          />{' '}
          PicList {status?.piclist.available && !status.piclist.uploadReady ? 'plan only' : ''}
          <span
            class={
              !status?.git.available
                ? 'status-dot'
                : status.git.dirty
                  ? 'status-dot is-warn'
                  : 'status-dot is-ok'
            }
          />{' '}
          <span role="status" title={statusWarning}>
            {statusWarning || status?.git.branch || 'Git 状态检查中'}
          </span>
        </div>
      </header>

      {helpOpen && (
        <section class="shortcut-help" aria-label="快捷键帮助">
          <strong>写作快捷键</strong>
          <span>Ctrl/⌘+Enter 编译 · Ctrl/⌘+S 保存草稿 · Ctrl/⌘+F 查找</span>
          <span>Ctrl/⌘+B 加粗 · +I 斜体 · +Shift+H 高亮 · +Shift+M 公式</span>
          <button onClick={resetWorkspace}>重置分栏与字号</button>
          <button onClick={() => setHelpOpen(false)}>关闭帮助</button>
        </section>
      )}
      <main class={`workspace${preferences.sidebar && !focused ? ' is-library-open' : ''}`}>
        <aside class="library-pane" hidden={!preferences.sidebar || focused}>
          <div class="sidebar-tabs">
            <button
              aria-pressed={sidebarTab === 'library'}
              onClick={() => setSidebarTab('library')}
            >
              文章库
            </button>
            <button
              disabled={!draft}
              aria-pressed={sidebarTab === 'outline'}
              onClick={() => setSidebarTab('outline')}
            >
              文章大纲
            </button>
          </div>
          <div class="library-browser" hidden={sidebarTab !== 'library'}>
            <div class="pane-title">
              <span>文章归档</span>
              <button class="icon-button" onClick={() => setCreateOpen(!createOpen)}>
                ＋
              </button>
            </div>
            {createOpen && (
              <div class="new-note">
                <select
                  value={newKind}
                  onChange={(event) => setNewSection(event.currentTarget.value as typeof newKind)}
                >
                  <option value="technical-note">笔记</option>
                  <option value="essay">随笔</option>
                  <option value="photo-journal">摄影手记</option>
                  <option value="paper-reading">论文阅读</option>
                </select>
                <input
                  placeholder="stable-slug"
                  value={newSlug}
                  onInput={(event) => setNewSlug(event.currentTarget.value)}
                />
                <button class="primary-button" disabled={!newSlug} onClick={createNote}>
                  Create isolated draft
                </button>
              </div>
            )}
            <input
              class="library-search"
              aria-label="搜索文章"
              type="search"
              placeholder="搜索标题、路径或分类"
              value={query}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
            <div class="segmented filter-tabs">
              {(['all', 'draft', 'published'] as const).map((item) => (
                <button class={filter === item ? 'is-active' : ''} onClick={() => setFilter(item)}>
                  {item}
                </button>
              ))}
            </div>
            <select
              class="library-search"
              aria-label="文章类型"
              value={kindFilter}
              onChange={(event) => setKindFilter(event.currentTarget.value)}
            >
              <option value="all">全部类型</option>
              <option value="technical-note">笔记</option>
              <option value="paper-reading">论文阅读</option>
              <option value="essay">随笔</option>
              <option value="photo-journal">摄影手记</option>
            </select>
            <div class="note-list">
              {filteredNotes.map((note) => (
                <div class={draft?.id === note.id ? 'note-item is-active' : 'note-item'}>
                  {advancedOpen && (
                    <input
                      class="batch-check"
                      type="checkbox"
                      aria-label={`Include ${note.title} in batch`}
                      checked={batchIds.includes(note.id)}
                      onChange={() => toggleBatch(note.id)}
                    />
                  )}
                  <button class="note-open" onClick={() => openNote(note.id)}>
                    <span class="note-item__meta">
                      {note.id} · {note.studioOnly ? 'STUDIO' : note.draft ? 'DRAFT' : 'PUBLIC'}
                    </span>
                    <strong>{note.title}</strong>
                    <span>
                      {[note.category, note.series].filter(Boolean).join(' / ') || 'Unclassified'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
          {draft && sidebarTab === 'outline' && (
            <DocumentOutline
              source={draft.body}
              editor={editor}
              line={cursor.line}
              onNavigate={() => {
                if (surface === 'review' || surface === 'metadata') setSurface('source');
                if (window.innerWidth < 900) updateWorkspace({ sidebar: false });
              }}
            />
          )}
        </aside>
        {preferences.sidebar && !focused && (
          <PaneDivider
            label="文章库宽度"
            value={preferences.libraryWidth}
            min={200}
            max={380}
            unit="px"
            onChange={(libraryWidth) => updateWorkspace({ libraryWidth })}
            onReset={() => updateWorkspace({ libraryWidth: 248 })}
          />
        )}

        <section class="editor-pane">
          {draft ? (
            <>
              <header class="editor-header">
                <div>
                  <span>{draft.id}</span>
                  <strong>{draft.metadata.title || 'Untitled draft'}</strong>
                </div>
                <div class="editor-actions">
                  <button class="text-button" onClick={openAssets}>
                    待入图床 ·{' '}
                    {draft
                      ? new Set(
                          [
                            ...imageReferences(draft.body).map((r) => r.url),
                            draft.metadata.cover || '',
                          ].filter((url) => url.startsWith('/__studio/asset/')),
                        ).size
                      : 0}
                  </button>
                  <button
                    class="secondary-button"
                    disabled={operationPending}
                    title="保存到项目，保持 draft: true；不会上线"
                    onClick={() => write(false)}
                  >
                    写入项目草稿
                  </button>
                  <button
                    class="secondary-button"
                    title="校验后写入 draft: false；不会自动提交或部署"
                    disabled={!validation.valid || operationPending}
                    onClick={() => write(true)}
                  >
                    准备发布
                  </button>
                  <button
                    class="primary-button"
                    onClick={() => {
                      setSurface('review');
                      void compilePreview();
                    }}
                    disabled={compiling || !validation.valid}
                  >
                    {compiling ? '正在预览…' : '预览网页'}
                  </button>
                </div>
              </header>
              <div class="editor-tabs" aria-label="Writing surface">
                {(
                  [
                    ['split', '编辑与预览'],
                    ['source', '源码'],
                    ['review', '预览'],
                    ['metadata', '信息与资源'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    aria-label={label}
                    class={surface === value ? 'is-active' : ''}
                    onClick={() => {
                      setFocused(false);
                      setSurface(value);
                    }}
                  >
                    {label}
                    {value === 'review' && previewStale && <span class="tab-status">已修改</span>}
                  </button>
                ))}
                <button
                  class="tools-toggle"
                  aria-expanded={toolsOpen}
                  onClick={() => {
                    setFocused(false);
                    if (surface === 'review') setSurface('source');
                    setToolsOpen(!toolsOpen);
                  }}
                >
                  资源与管理
                </button>
              </div>
              <div class="editor-content">
                {surface === 'metadata' ? (
                  <MetadataForm
                    onStageCover={async (file) => {
                      try {
                        const result = await stageImage(draft.id, file, 'cover');
                        setDraft((current) =>
                          current?.id === draft.id
                            ? { ...current, metadata: { ...current.metadata, cover: result.url } }
                            : current,
                        );
                      } catch (e) {
                        setMessage(e instanceof Error ? e.message : 'Cover import failed.');
                      }
                    }}
                    key={draft.id}
                    value={draft.metadata}
                    taxonomy={taxonomy}
                    onTaxonomyApplied={async (item) => {
                      const next = await api<Taxonomy>('/api/taxonomy');
                      setTaxonomy(next);
                      setDraft((current) =>
                        current?.id !== draft.id
                          ? current
                          : {
                              ...current,
                              metadata: {
                                ...current.metadata,
                                ...(item.kind === 'tags'
                                  ? { tags: [...new Set([...current.metadata.tags, item.label])] }
                                  : {
                                      [item.kind === 'categories' ? 'category' : 'series']:
                                        item.label,
                                    }),
                              },
                            },
                      );
                    }}
                    onChange={(metadata: StudioMetadata) => {
                      if (!operationLock.current) setDraft({ ...draft, metadata });
                    }}
                  />
                ) : null}
                <div
                  class={`reader-workspace reader-workspace--${surface}`}
                  hidden={surface === 'metadata'}
                >
                  <div class="writing-surface" hidden={surface === 'review'}>
                    <EditorToolbar key={draft.id} editor={editor} />
                    <MarkdownEditor
                      key={draft.id}
                      value={draft.body}
                      readOnly={operationPending}
                      onStage={async (file) => (await stageImage(draft.id, file)).url}
                      onError={setMessage}
                      onCursor={setCursor}
                      onReady={setEditor}
                      onChange={(body) =>
                        setDraft((current) => (current ? { ...current, body } : current))
                      }
                    />
                    <WritingStatus
                      body={draft.body}
                      {...cursor}
                      editor={editor}
                      fontSize={preferences.fontSize}
                      onFontSize={(fontSize) => updateWorkspace({ fontSize })}
                    />
                  </div>
                  {surface === 'split' && (
                    <PaneDivider
                      label="编辑与预览比例"
                      value={preferences.split}
                      min={30}
                      max={70}
                      unit="%"
                      onChange={(split) => updateWorkspace({ split })}
                      onReset={() => updateWorkspace({ split: 50 })}
                    />
                  )}
                  <div class="reader-workspace__preview" hidden={surface === 'source'}>
                    <PreviewPane
                      split={surface === 'split'}
                      draft={draft}
                      editor={editor}
                      astroPort={astroPort}
                      revision={revision}
                      target={target}
                      mode={mode}
                      viewport={viewport}
                      compiling={compiling}
                      stale={previewStale}
                      canCompile={validation.valid}
                      onCompile={compilePreview}
                      onMode={setMode}
                      onViewport={setViewport}
                    />
                  </div>
                </div>
              </div>
              {surface !== 'review' && (
                <div class="editor-tools" hidden={!toolsOpen || focused}>
                  <AssetPanel
                    key={draft.id}
                    draft={draft}
                    uploadEnabled={Boolean(status?.piclist.uploadReady)}
                    onInsert={(role, url) => {
                      if (role === 'cover')
                        setDraft((current) =>
                          current
                            ? { ...current, metadata: { ...current.metadata, cover: url } }
                            : current,
                        );
                      else if (editor) {
                        editor.view.dispatch(
                          editor.view.state.replaceSelection('![图片说明](' + url + ')'),
                        );
                        editor.focus();
                      }
                    }}
                    onReplace={(oldUrl, url) =>
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              body: replaceImageUrl(current.body, oldUrl, url),
                              metadata: {
                                ...current.metadata,
                                ...(current.metadata.cover === oldUrl ? { cover: url } : {}),
                              },
                            }
                          : current,
                      )
                    }
                    onUpload={async (batchId) => {
                      if (!beginOperation()) throw new Error('Another operation is running.');
                      ++saveGeneration.current;
                      try {
                        await saveSnapshot(currentDraft.current!);
                        const result = await enqueue(() =>
                          api<{
                            draft: StudioDraft;
                            results: { success: boolean; error?: string }[];
                          }>(
                            '/api/assets/upload-batch',
                            jsonRequest('POST', { batchId, confirm: true }),
                          ),
                        );
                        currentDraft.current = result.draft;
                        setDraft(result.draft);
                        return result.results
                          .map((r) => (r.success ? '已验证并替换' : r.error))
                          .join(' · ');
                      } finally {
                        endOperation();
                      }
                    }}
                  />
                  <details
                    class="advanced-tools"
                    open={advancedOpen}
                    onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
                  >
                    <summary>高级管理 · 词表、Git 与删除</summary>
                    <details class="tool-panel" open={Boolean(diff)}>
                      <summary>审阅与本地提交</summary>
                      <div class="tool-panel__body">
                        <div class="button-row">
                          <button
                            class="secondary-button"
                            disabled={!status?.git.available}
                            onClick={inspectDiff}
                          >
                            Refresh diff
                          </button>
                          <button
                            class="primary-button"
                            disabled={!status?.git.available}
                            onClick={commit}
                          >
                            Create branch & commit
                          </button>
                        </div>
                        <div class="batch-form">
                          <label>
                            <span>分支后缀</span>
                            <input
                              value={batchName}
                              onInput={(event) => setBatchName(event.currentTarget.value)}
                            />
                          </label>
                          <label>
                            <span>提交说明</span>
                            <input
                              value={commitMessage}
                              onInput={(event) => setCommitMessage(event.currentTarget.value)}
                            />
                          </label>
                          <label class="inline-check">
                            <input
                              type="checkbox"
                              checked={includeTaxonomy}
                              onChange={(event) => setIncludeTaxonomy(event.currentTarget.checked)}
                            />{' '}
                            Include taxonomy registry
                          </label>
                          <label class="inline-check">
                            <input
                              type="checkbox"
                              checked={createBranch}
                              onChange={(event) => setCreateBranch(event.currentTarget.checked)}
                            />{' '}
                            Create studio/notes-* branch
                          </label>
                          <span>{selectedBatchPaths().length} exact path(s) selected</span>
                        </div>
                        {diff && <pre class="diff-view">{diff}</pre>}
                      </div>
                    </details>
                    <LifecyclePanel
                      id={draft.id}
                      studioOnly={
                        !notes.find((note) => note.id === draft.id) ||
                        Boolean(notes.find((note) => note.id === draft.id)?.studioOnly)
                      }
                      onDeleted={async () => {
                        setDraft(undefined);
                        setBatchIds((current) => current.filter((id) => id !== draft.id));
                        await refreshLibrary();
                        setMessage('Audited content file deleted locally. Nothing was pushed.');
                      }}
                    />
                  </details>
                </div>
              )}
            </>
          ) : (
            <div class="empty-editor">
              <span>01 / SELECT</span>
              <h1>选择一篇文章开始写作。</h1>
              <p>草稿自动保存在本地，确认后才写入项目。</p>
            </div>
          )}
        </section>
      </main>

      <footer class="studio-footer">
        <span>{message}</span>
        {!validation.valid && (
          <span class="validation-message">{validation.issues.join(' · ')}</span>
        )}
        <span>
          {draft ? `Draft saved ${new Date(draft.updatedAt).toLocaleTimeString()}` : status?.node}
        </span>
      </footer>
    </div>
  );
}
