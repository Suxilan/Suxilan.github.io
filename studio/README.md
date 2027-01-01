# Authoring Studio

## 换设备

1. 在旧设备上保存，点击底栏的同步状态，等到「草稿已同步」。如果显示「文字已同步 · 图片仅本机」，对应草稿文字已保存，图片需在原设备的「图片管理」中另行处理。关闭 Studio 再切换设备。
2. 第一次换机之前，在本人终端执行 `npm run studio:key`，将显示的 43 位随机恢复口令存入密码管理器。请避开终端录制、共享屏幕和日志。不要把口令放到命令参数或聊天里。丢失全部本地口令和备份后，单靠 GitHub 登录无法解密。
3. 安装 Git、Node.js 24 LTS，按[主 README](../README.md#换设备继续写作)克隆项目。终端进入根目录执行 `npm run studio:resume`，Windows 也可双击 `studio.cmd`。按提示粘贴恢复口令并回车，输入时没有回显。按 Git 凭据管理器提示登录具有主站写权限的 GitHub 账号。发布文章还需配置本机 Git 的 `user.name` 和 `user.email`。
4. 打开文章库核对已发布文章和草稿。默认地址为 http://127.0.0.1:4331/，端口占用时以终端输出为准。以后在这份克隆里继续用同一个启动命令。

### 核对历史副本

恢复时，未发布的新文章与基于当前版本的改稿会进入草稿列表。与主站内容相同的副本由主站恢复。若改稿基于另一个版本，Studio 会保留当前文章，把改稿放进 `.studio/cloud/history/`。同步状态中的「历史副本」计数可帮助核对。

1. 先在新设备打开文章库，检查最近写过的文章、未发布草稿和配图。保留旧设备上的工作目录，直到核对完毕。
2. 如果改稿没有出现在列表中，在本机编辑器中打开 `.studio/cloud/history/`，按文章标识查找 `文章标识.内容指纹.json`。有多份时，比较 `updatedAt`、`body` 和 `metadata`。文件包含明文草稿，请勿上传或提交。
3. 在 Studio 打开当前文章，对照历史副本合并要保留的文字和元数据，预览、保存后再同步。不要直接用历史 JSON 覆盖当前草稿。若图像仍指向旧设备的暂存文件，请回到原设备处理。

### 命令与故障恢复

| 命令 | 用途 |
| --- | --- |
| `npm run studio:resume` | 联网更新主站，检查依赖锁文件和 Node 环境，必要时安装依赖、Chromium、摄影预览，再恢复并打开 Studio。项目有未处理改动且远端已前进时会停下 |
| `npm run studio:setup` | 首次安装或修复中断的安装。Linux 缺少系统库时可运行 `npx playwright install --with-deps chromium` |
| `npm run studio:local` | 本次禁用同步和主站更新，本地写作和预览。首次安装和缺少摄影缓存时仍需联网 |
| `npm run studio` | 使用现有依赖启动，已连接的克隆会同步草稿，跳过主站更新 |
| `npm run studio:connect` | 已安装依赖的克隆单独连接，检查口令和 Git 写权限，恢复后退出 |
| `npm run studio:sync` | 先关闭 Studio，再手动双向同步或重试。遇到错误时保留本地笔记 |
| `npm run studio:init` | 仅仓库从未建立草稿分支时用一次。已有分支时拒绝覆盖。若首次推送失败，检查网络与登录后重试 |

Studio 先写入 `.studio/drafts/`。已连接的设备在启动时拉取草稿，保存后停止编辑约 30 秒会尝试加密推送，点击底栏可立即同步。断网时先保存本地，联网后再点同步。底栏显示「仅本机」时不会上传。已经打开文章后，检测到远端有变动会要求关闭 Studio 再同步，避免改写正在编辑的文件。

首次安装会从两个公开来源下载摄影预览并核对文件大小与 SHA-256。两处都失败时会自动重试两轮。若仍有报错，请恢复网络后重新运行 `npm run studio:resume`。已完成的依赖安装和已校验的摄影预览可复用。

同一公开仓库的 `studio-drafts` 分支仅包含 `studio.bin`。每次使用随机 nonce 和 AES-256-GCM 加密整个草稿集合，提交时间和密文大小可见。密文保留在 Git 历史中。恢复口令只存在当前克隆的 Git 元数据内，Windows 用当前用户的 DPAPI 保护，其他系统用仅当前用户可读写的文件。删除旧克隆前请先备份口令。请勿推送本地 Git 元数据或复制整个 `.studio/`。

正文、元数据、编辑基线、时间和图片引用参与同步。与已提交版本一致的副本由主站恢复。未提交的分类表修改、图片文件、回收站、浏览器偏好和登录状态留在本机。新分类需先在目标机补齐才能发布。移入回收站后，同步会更新云端当前草稿列表，原设备可恢复。正式发布仍需单独审阅。手动把带有 `draft: true` 的 Markdown 提交到公开主分支会公开源码。

**遇到冲突**时先关闭两台设备的 Studio。再次执行 `npm run studio:sync`，检查提示中的文章和 `.studio/cloud/history/` 下带内容指纹的 JSON 备份。同一篇两端都改过时，双方副本均保留。可在干净克隆运行 `npm run studio:connect` 获取云端版本，在该克隆中合并本机改动并同步。保留旧目录直到确认合并完成。来源文章已更新的历史副本只存入 history，避免抢占新版文章。若提示锁占用，先确认没有同步进程，再移走遗留的 `.studio/cloud/sync.lock`。

### 在新设备启用图床

公开图像的浏览、缓存和写作预览无需 PicList。需要上传时按[图片规范](../docs/ASSET-STRATEGY.md)操作。

1. 安装 PicList，在应用内配置并选中 GitHub 上传器，目标为 `Suxilan/Cloud-Image-alpha` 的 `main`，在本机配置令牌。Windows 默认读取 `%APPDATA%/piclist/data.json`，其他位置设置环境变量 `PICLIST_CONFIG_FILE` 指向实际配置文件。
2. 退出 PicList 后运行 `npm run studio:presets`，在本机备份配置并创建或更新「博客封面」「正文配图」「摄影作品」三个预设。摄影目录默认使用 `dianchi-dusk`，可用 `npm run studio:presets -- work-slug` 指定作品。跨年后重新检查年份。配置备份也含凭据，只留在本机。
3. 运行 `npm run studio:piclist` 检查上传器和各项目标，若指定了作品则附加相同的 `-- work-slug`。启动 PicList 并启用本机 HTTP 服务 `127.0.0.1:36677`。进入 Studio「图片管理」检查预设，核对两张验证图的完整路径再决定是否确认上传。验证标记不能跨机复制。每批正文或封面上传另行确认。
4. 公开资源排查可执行 `npm run build` 和 `npm run audit:cloud`。前者校验摄影预览字节，后者在线核对产物引用的图床路径是否存在，不写入图床。

## 统一文章库

所有文章位于 `src/content/articles/<slug>.md`，网址为 `/notes/<slug>/`。新建时选择笔记、论文阅读、随笔或摄影手记；文章库支持类型筛选。《关于旷野》在摄影手记中，照片记录通过 `article: wilderness` 关联。编译预览不会上传图片；本地暂存和上传确认仍分离。

## 写作语法与预览

工具栏修改 Markdown 源码；默认 Live Markdown 随编辑更新，正式 Production Reader 仍需点击编译。

- 标题、加粗、斜体、删除线、引用 `>`、有序/无序/待办列表、链接、图片、代码、公式、表格、分隔线和脚注均有入口。
- 有序列表即使被块级公式隔断，也保留作者写下的 `2.`、`3.` 编号；阅读器的自定义计数器沿用 Markdown 的 `start`。
- Notice 支持 `note / info / tip / warning / danger`。开闭标记各占一行，正文紧接标记也可识别；旧结尾 `{{</ notice >}}` 兼容。支持引用内部和嵌套提示块。
- 行内 `{{< sidenote >}}注释{{< /sidenote >}}` 保持行内注释；开闭标记独占一行时支持多段块级注释、公式与列表。块级注释在正文流内显示，不是 Hugo 页边浮动布局。
- 「诗歌 / 散文诗」按钮将选中文字包入 `{{< poem >}}` 块，保留分节。Live 与正式 Reader 复用 `.field-poem` 样式；随笔按 `kind: essay` 使用相同阅读规则。
- 脚注自动寻找未使用的数字编号，定义附加在文章末尾；代码示例里的短代码不会被转换。
- 缺少配对的标记不会被猜测补齐。任意 MDX 组件、所有 Hugo shortcode 和其他编辑器的数学分隔符不在通用兼容承诺内。

本地运行的文章写作台。使用 `npm run studio` 或 Windows 的 `scripts/run-studio.ps1` 启动。

## 日常操作与菜单

| 位置 | 用途 | 是否影响线上 |
| --- | --- | --- |
| 编辑与预览 / 源码 | 写作，自动保存本地 Studio 草稿 | 否 |
| 预览网页 | 用正式 Reader 编译校验排版 | 否，也不上传图片 |
| 信息与资源 | 标题、分类、系列、标签、封面 | 否 |
| 文章管理 | 显式写入本地项目、检查草稿移除范围 | 否 |
| 顶部「发布上线」 | 审阅文件与词表清单，确认后检查、提交、部署 | 确认后影响线上 |
| 图片管理 | 查看整篇文章的图片，检查并逐批入库 | 图片需另行确认 |
| 高级工具 | 词表与高级 Git 工具 | 否 |
| 顶部「回收站」 | 恢复本地移除的草稿和暂存图片 | 否 |

文章库中的「项目正式稿」仅表示本地 `draft: false`，不是已上线的证明。发布任务确认部署成功后才显示「已上线」。关闭发布窗口仍可从任务栏查看进度；刷新浏览器可恢复本会话任务。网络查询失败时先重试进度或打开部署详情，不要盲目重复推送。同一确认清单重复请求只复用原任务。

发布清单只携带当前文章用到的新增词表项，不夹带其他草稿的新增项；修改、删除已有词表项或站点代码改动需单独同步。源码对照默认折叠，确认前可检查完整文件范围。图片上传仍有独立清单确认，不与文章发布合并授权。

Shortcuts: Ctrl/⌘+B bold, +I italic, +K link template, +Shift+H highlight, +Shift+M display formula, +Alt+2/3 headings, +F search, +Z undo, +S isolated draft save. Toolbar link/image buttons offer URL forms. Unsupported custom authoring constructs remain lossless source; their rendering is owned by the public pipeline.

## Writing a new Note

Open the left **文章库** panel and click the small **＋** beside the title. Choose the content kind,
then enter the **文章标识（slug）**. The form now explains the rule: the slug becomes the Markdown
filename and the public URL `/notes/<slug>/`; it accepts only lowercase letters, digits, `-` and
`_`, and cannot be changed after creation. Use something stable and readable such as `adaln`, not a
temporary label like `sd` or `1`. The title is entered separately in **信息与资源**, where the
identifier is also shown read-only with the same explanation.

Create a draft from the library, then fill its title in **Metadata & resources** (new drafts open
there first). Category and series selectors read the project registry rather than a fixed UI list.
Use **＋ 新增分类、系列或标签** below Tags to check a display name and URL slug, then explicitly
confirm. The new term is selected for the current draft. This confirmation changes
`src/data/taxonomy.ts`; the publication review automatically includes only new terms used by that article.

The toolbar **图片 URL** button opens the image form with URL, alt and an optional **图注** field.
Filling the caption makes Studio write the site's `标签 || caption=图注` image title, so the Reader
shows a real `figcaption` that the image viewer also reuses. Leaving it empty keeps the plain
`![alt](url)` form. Captions are plain text: `||`, `;` and quotes are normalized so the title stays
valid. This button never uploads or downloads images; the URL must be browser-accessible and
external hosts may still block hotlinking. Local staging and upload confirmation remain in the
separate **图片** resource panel.

## 草稿移除与恢复

在「文章管理 → 移除草稿」先检查范围。界面显示文章、路径、暂存图片数量和站内引用；输入文章标识后可「移入回收站」。无需再输入英文命令或接受重复弹窗。检查后内容变化时会阻止移除，需重新检查。

回收记录保存在忽略的 `.studio/trash/`，保存正文和暂存图片原字节。顶部「回收站」支持恢复；出现同名新内容时不会覆盖。正式文章不能在草稿管理中移除，这里也不提供线上撤稿或远程图床删除。仅将本地状态改为草稿，不等于线上文章下线。

## Workspace layout

- Drag either divider; arrow keys resize and double-click/Enter restores its default.
- Sidebar switches between the library and source heading outline. Select a heading to jump to its source.
- Focus mode hides the sidebar, preview and management tools; exit returns to the previous writing view.
- Source status includes cursor position, character count, undo/redo, search/replace and font size.
- Preview `fit` uses available pane width; mobile/tablet/desktop retain exact test widths.
- Layout/font settings are local to this browser. Reset them from the shortcuts panel.
- `高级工具` reveals secondary operations; ordinary writing does not require that panel.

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

## v1.5 图片与实时预览

右侧默认 **Live Markdown**：打字后短暂防抖更新，复用数学、Notice、sidenote、高亮与 Reader 样式，可切换双向比例滚动同步。它不执行文章脚本或 MDX 组件；**Production Reader** 与 Ctrl/⌘+Enter 才是正式排版校对。生产预览重编译时保留阅读位置。

### 图片管理与发布

打开文章后点击「图片管理」查看封面、正文、外链和已有图床地址。也可以直接点击「发布上线」，有暂存图片或 HTTPS 外链时先进入图片检查。粘贴、拖入、替换、编译和检查清单均不上传。原件保存在 `.studio/assets/staging/<id>/`。

1. 勾选要转存的外链。默认选中本篇的第三方 HTTPS 图片，取消勾选会保留原地址。点「检查待上传图片」下载所选外链到本地，核对缩略图、尺寸、脱敏和目标路径。下载失败时可重试、替换或保留外链。检查不会改写正文引用。
2. Windows 可点「启动 PicList」或手动启动后刷新。首次点「检查预设」查看供两个预设验证的独立 8×8 PNG 清单。只有明确确认后才写入图床，测试图会保留。真实图片上传另行确认。
3. 点击「确认上传 … 张并替换链接」。相同字节合并为一项，已由本机 Studio 验证的图片优先复用，复用前再次检查公开字节。保留原始文件和图注，无需脱敏时不重编码。逐项保存已成功的链接，失败后重新检查剩余图片。
4. 从发布流程进入时，处理完点击「继续发布审阅」。发布仍需独立确认。未解决的本地引用会阻止写入。Studio 不自动删除远端文件。

Windows 启动器会在未指定 HTTPS_PROXY 时读取已启用的本机回环代理。外链下载仅对指定的 Google 缩略图主机使用此代理，其他站点保持公网地址检查和直连。

发布前需先同步站点代码和分类表；文章发布清单只包含当前文章，不夹带项目修改。`.studio/publications/` 保存发布记录。服务重启后的中断记录需通过部署详情核对，不会自动重复推送。新图片的真实上传仍受 PicList 预设验证与逐批确认约束。
