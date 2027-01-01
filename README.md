# Suxilan's Personal Digital Archive

A long-lived personal homepage and archive connecting technical study, photography, and personal trajectory. Astro is the implementation base; the site's identity and page system are owned by this repository rather than by a documentation theme.

## 换设备继续写作

`git clone` 取回已推送到 `main` 的站点、文章和 Studio。首次启动时用独立口令恢复加密草稿。换机用 `studio:resume`，无需重新初始化草稿分支。

**离开旧设备前**，等编辑器底栏显示「草稿已同步」，也可以点击底栏立即同步。若提示「图片仅本机」，先在「图片管理」逐批确认要发布的图片。首次换机前，在旧设备自己的终端执行 `npm run studio:key`，把独立恢复口令保存到密码管理器。不要发到聊天、提交到 Git 或放进脚本。

**新设备**安装 Git 和 Node.js 24 LTS，准备好主仓库的 GitHub 写权限。在终端运行以下命令。Windows 也可以执行前两行后双击 `studio.cmd`。

```bash
git clone --single-branch --branch main https://github.com/Suxilan/Suxilan.github.io.git
cd Suxilan.github.io
npm run studio:resume
```

启动器快进更新主站，按需安装锁定依赖、Chromium 和摄影预览，首次恢复时在隐藏输入行粘贴口令。之后每次切换设备，关闭旧会话，在要用的电脑上双击 `studio.cmd` 或运行 `npm run studio:resume`。请避免两台设备同时改同一篇文章。

**清理旧电脑前**，在新设备打开最近的草稿并预览配图。如果对应的已发表文章已更新，旧改稿会保存在历史目录，文章库优先显示新版。请按 [核对历史副本](studio/README.md#核对历史副本) 检查后再继续编辑。

| 内容 | 从哪里恢复 |
| --- | --- |
| 站点、Studio、公开文章、头像、标志、图床管理工具 | 本仓库 `main` |
| 未发布草稿和对已发布文章的改稿 | 同仓库 `studio-drafts` 分支的加密文件，独立于 Pages 发布 |
| 公开封面、正文配图、摄影作品 | `Suxilan/Cloud-Image-alpha`。摄影预览按校验清单重建，已发布文章封面的列表缩略图自动生成 |
| 暂存图片、回收站、私人原片、Git 和 PicList 凭据、预设验证 | 留在本机，不会自动上传 |

**只想本地体验**可运行 `npm run studio:local`，无需恢复口令。发布文章前请配置 Git 身份。上传新图片前请按 [Studio 换机与故障恢复](studio/README.md#换设备) 配置 PicList。站点单独部署可运行 `npm ci`、`npm run build`，静态产物位于 `dist/`。

### 写作与预览

手机上打开文章默认进入单栏源码，点「预览网页」可编译当前版本。「预览」页签可以切换到实时 Markdown 或查看上次编译的阅读器。编译失败会保留上个可用版本，错误提示显示在预览区。桌面端可用 Ctrl/⌘+Enter 编译。保存到本机、加密同步与确认上线是三个独立步骤。

新设备首次运行 `npm run studio:setup` 可以只安装和预热资源。日常启动和站点构建会复用缓存。若列表封面需要重建，运行 `npm run assets:covers -- --refresh`。此命令只读取已发布文章使用的公共图床封面。暂存图在 Studio 中生成本地预览，不随文字草稿换机。

## Product and design references

- [Project vision](docs/PROJECT-VISION.md)
- [Information architecture](docs/INFORMATION-ARCHITECTURE.md)
- [Design and theme system](docs/DESIGN-SYSTEM.md)
- [First-theme art direction](docs/FIRST-THEME-ART-DIRECTION.md)
- [Content operations](docs/CONTENT-OPERATIONS.md)
- [Image asset strategy](docs/ASSET-STRATEGY.md)
- [Living roadmap](docs/ROADMAP.md)
- [Decision log](docs/DECISIONS.md)
- [Implementation log](docs/IMPLEMENTATION-LOG.md)

## Structure

- `src/pages/` - archive-owned routes for Home, About, Notes, Photography, search and taxonomy.
- `src/content/articles/` - Markdown/MDX notes, paper readings, essays and photo journals.
- `src/content/photography/` - photograph records and optional article links.
- `src/content/profile/` - validated owner-maintained profile facts.
- `src/components/reading/` and `src/layouts/ReadingLayout.astro` - the stable professional Reader.
- `src/themes/` - the published theme contract and independently art-directed theme packages.
- `src/styles/` - shared tokens, surfaces, homepage, archive, and reading styles.
- `astro-public/` - small public identity assets such as the favicon and avatar.
- `scripts/` - lifecycle-grouped build audits, asset preparation, image-bed operations, and historical migrations; see `scripts/README.md`.
- `studio/` - repository-owned Notes authoring workspace, loopback API, production Reader preview adapter, and tests. It is tracked and portable; it only runs locally.
- `skills/` - project-pinned operating skills for art direction and image-bed management.
- `artifacts/` - ignored local design studies and source/fallback images; never a deployment dependency.
- `backup/` - ignored local Hugo recovery copy; never a deployment dependency.

Large photography and article derivatives live in `Suxilan/Cloud-Image-alpha/imagebed`; private masters and generated design studies do not belong in this repository. The ignored `backup/` directory is a local recovery copy, not a portable project dependency.

## Commands

Use Node.js 22.12 or newer. For a fresh checkout:

```bash
npm ci
npx playwright install chromium
npm run dev
npm run studio
npm run build
npm run verify
```

All 23 photographs across Horizons, Encounters and Footprints use public web derivatives. A fresh checkout builds the complete gallery. See the [image asset strategy](docs/ASSET-STRATEGY.md) for the publication workflow.

Windows 上如果当前 PowerShell 找不到 `npm`，可在 Codex 工作区直接运行：

```powershell
.\dev.cmd
```

脚本会优先使用系统 Node.js，并在 Codex 桌面环境中自动使用随附的 Node.js 运行时。

同一环境下启动 Notes Studio：

```powershell
.\scripts\run-studio.ps1
```

Studio 先将自动保存、渲染镜像、图片暂存和会话恢复数据写入忽略的 `.studio/`。已连接设备只同步加密的草稿内容。显式「写入项目」保存本地稿。「发布上线」会先写入正式稿并展示清单，确认后运行完整检查、提交当前文章和所需的新增词条并推送 main，随后显示 Pages 部署状态。本地高级批次提交不会 push。图片先在「待入图床」中按清单单独确认。

发布依赖本机 Git 凭证助手及与线上一致的 HEAD。网络需要代理时，可在启动 Studio 前设置 `STUDIO_GIT_PROXY`；GitHub 状态查询使用运行环境的网络连接。状态查询失败时可打开部署详情核对，不会误报上线成功。发布期间保持 Studio 服务运行；页面刷新可恢复本会话中的发布进度。

The current project keeps npm cache in `.npm-cache/`, which is ignored by Git.

## vNext direction

- Astro remains the static, Git-native foundation.
- Public Notes routes use the archive-owned Reader; Starlight is no longer a runtime or dependency.
- A controlled theme-package contract supports reviewed, visitor-selectable themes.
- Historical Hugo syntax is handled by an explicit compatibility plugin while canonical Astro routes remain stable.
