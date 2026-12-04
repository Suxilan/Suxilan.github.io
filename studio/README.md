# Authoring Studio

## 写作语法与预览

工具栏修改 Markdown 源码；右侧正式 Reader 需要点击编译，草稿自动保存不会自动刷新预览。

- 标题、加粗、斜体、删除线、引用 `>`、有序/无序/待办列表、链接、图片、代码、公式、表格、分隔线和脚注均有入口。
- Notice 支持 `note / info / tip / warning / danger`。开闭标记各占一行，正文紧接标记也可识别；旧结尾 `{{</ notice >}}` 兼容。支持引用内部和嵌套提示块。
- 行内 `{{< sidenote >}}注释{{< /sidenote >}}` 保持行内注释；开闭标记独占一行时支持多段块级注释、公式与列表。块级注释在正文流内显示，不是 Hugo 页边浮动布局。
- 脚注自动寻找未使用的数字编号，定义附加在文章末尾；代码示例里的短代码不会被转换。
- 缺少配对的标记不会被猜测补齐。任意 MDX 组件、所有 Hugo shortcode 和其他编辑器的数学分隔符不在通用兼容承诺内。

Local, repository-owned Notes editor. Run `npm run studio` (or `scripts/run-studio.ps1` on Windows). It does not deploy the website.

## Everyday workflow

1. Select a Note. Edit Markdown/MDX in CodeMirror; changes autosave to ignored `.studio/drafts/`.
2. Use the formatting toolbar for headings, emphasis, lists, links, image URLs, tables, code, equations, Notice and sidenotes. Image URLs render in the Reader after compilation.
3. Click **Compile & review** or press **Ctrl/⌘+Enter**. The iframe uses the public Astro renderer, fonts, theme and interactions. Further typing does not refresh it.
4. Switch between **Edit & preview**, **Source**, **Review**, or edit metadata separately. A stale badge means the visible preview is not the latest source.
5. Explicitly write a repository draft or publication candidate when ready. Neither action pushes or deploys.

Shortcuts: Ctrl/⌘+B bold, +I italic, +K link template, +Shift+H highlight, +Shift+M display formula, +Alt+2/3 headings, +F search, +Z undo, +S isolated draft save. Toolbar link/image buttons offer URL forms. Unsupported custom authoring constructs remain lossless source; their rendering is owned by the public pipeline.

## Writing a new Note

Create a draft from the library, then fill its title in **Metadata & resources** (new drafts open
there first). Category and series selectors read the project registry rather than a fixed UI list.
Use **＋ 新增分类、系列或标签** below Tags to check a display name and URL slug, then explicitly
confirm. The new term is selected for the current draft. This confirmation changes
`src/data/taxonomy.ts`; include that file with the article in a later Git commit.

The image URL button inserts a standalone Markdown image with alt text. Compile to inspect it in
the actual Reader, including its image viewer. There is no upload in this flow; the source URL
must be browser-accessible. External image hosts can still block hotlinking or become unavailable.

## Workspace layout

- Drag either divider; arrow keys resize and double-click/Enter restores its default.
- Sidebar switches between the library and source heading outline. Select a heading to jump to its source.
- Focus mode hides the sidebar, preview and management tools; exit returns to the previous writing view.
- Source status includes cursor position, character count, undo/redo, search/replace and font size.
- Preview `fit` uses available pane width; mobile/tablet/desktop retain exact test widths.
- Layout/font settings are local to this browser. Reset them from the shortcuts panel.
- `资源与管理` reveals secondary operations; ordinary writing does not require that panel.

## Module ownership

- `client/editor`: source commands and editor contracts; no Markdown serializer.
- `client/components/MarkdownEditor`: CodeMirror lifecycle and external-update suppression.
- `client/hooks/useDraftStorage`: ordered storage operations.
- `client/hooks/useReaderPreview`: manual compilation, revision identity and stale state.
- `client/components/PreviewPane`: isolated viewport presentation; no authoring renderer.
- `client/hooks/useWorkspacePreferences`: bounded local workspace settings, no article data.
- `client/editor/outline`: Markdown heading positions; excludes fenced-code headings.
- `client/components/PaneDivider`: pointer/keyboard pane sizing.
- `server/atomic-write`: temporary-file replacement with bounded Windows lock retry.
- `preview/NotePreview.astro`: shared content rendering and `ReadingLayout`.

Advanced taxonomy/Git/deletion tools remain separate from the writing workflow. Remote asset operations still require explicit upload authorization. Normal builds exclude Studio.

## Preview navigation

Footnotes, their return links and contents anchors stay inside the compiled draft, even when its future public URL does not exist yet. Relative images still resolve against that future public URL. If ordinary navigation takes the iframe away, **返回当前预览** reloads the last compiled revision without changing the editor or compiling again.

After changing the shared Markdown plugins, restart `npm.cmd run studio` and compile again: the running Astro process may retain its previous processor.
