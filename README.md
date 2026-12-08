# Suxilan's Personal Digital Archive

A long-lived personal homepage and archive connecting technical study, photography, and personal trajectory. Astro is the implementation base; the site's identity and page system are owned by this repository rather than by a documentation theme.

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

- `src/pages/` - archive-owned routes for Home, About, Notes, Papers, Photography, search, taxonomy, and historical aliases.
- `src/content/articles/` - Markdown/MDX technical notes and paper readings.
- `src/content/photography/` - photography journals and standalone photograph records.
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

Studio 源码、测试、启动器和共享 Schema 都随本仓库同步；自动保存、渲染镜像、图片暂存和会话恢复位于忽略的 `.studio/`。只有显式“写入项目”才会修改 `src/content`；本地批次提交不会 push 或部署。

The current project keeps npm cache in `.npm-cache/`, which is ignored by Git.

## vNext direction

- Astro remains the static, Git-native foundation.
- Public Notes routes use the archive-owned Reader; Starlight is no longer a runtime or dependency.
- A controlled theme-package contract supports reviewed, visitor-selectable themes.
- Historical Hugo syntax is handled by an explicit compatibility plugin while canonical Astro routes remain stable.
