# Content Operations

## 写作

本地 Authoring Studio 使用生产组件实时渲染 Markdown/MDX，提供元数据表单、桌面/移动宽度、主题/明暗检查、显式保存和线上版本对照。它仅在开发环境开放，保存结果仍是 Git 中可审阅的内容文件。

### 正文图注与列表编号

Studio 顶部工具栏的「图片 URL」弹窗可为正文插图填写「图注（可选）」，生成站点既有的图片 title 语法 `标签 || caption=图注`。阅读器把它渲染为 `figure/figcaption`，图片查看器复用同一图注；caption 仅支持纯文本，`||`、`;` 和引号会被规范化。资源面板只负责暂存和上传，不设置图注。

有序列表即使被块级公式隔断，也保留 `2.`、`3.` 等作者编号。渲染层把 Markdown 的 `start` 写入内联计数器，阅读器不再把所有列表重置为 1。

### 文章标识与草稿删除

文章标识（slug）在 Studio 新建草稿时确定，是 `src/content/articles/<slug>.md` 的文件名，也是 `/notes/<slug>/` 的网址段。只允许小写字母、数字、`-` 和 `_`；创建后不提供就地修改，文章设置中只读显示。更换标识需要删除本地草稿后重建；已写入项目的文章则按文件重命名处理，并须自行检查站内引用。

删除只作用于草稿：本地隔离草稿可经审计、输入 `DELETE DRAFT <id>` 并二次确认后删除；仓库草稿需审计、输入 `DELETE <id>` 并二次确认。`draft: false` 的正式稿不能在 Studio 删除，须先撤稿。任何删除都不会推送、部署或删除图床对象。

### Notes 外部资源

Notes 与论文阅读可以在 frontmatter 中维护可选的 `resources`。文章统一存于 `src/content/articles/`。它们显示在文章标题信息之后，不进入正文，也不需要在页面组件中重复填写：

```yaml
resources:
  - label: "Paper"
    href: "https://arxiv.org/abs/..."
    kind: "paper"
  - label: "Code"
    href: "https://github.com/..."
    kind: "code"
```

允许的 `kind` 为 `paper`、`code`、`repository`、`project`、`demo`、`dataset` 和 `website`。没有资源时不渲染按钮；链接必须是完整的 `https://` URL。

## 摄影资产

原片保存在私有照片库，不进入主页仓库或公开图床。公开图床只保存筛选后的 WebP 网页衍生图及允许公开的元数据。默认剥离 GPS 与未授权 EXIF；地点、日期和设备等字段采用白名单公开。摄影详情的外部作品入口指向 500px 页面，不提供公开原始 JPEG 地址。

公开图床使用 `Suxilan/Cloud-Image-alpha/imagebed`，日常上传继续由 PicList 管理。自动化优先调用本机 PicList HTTP API，让 GitHub 凭据保留在 PicList 配置中；不在命令、源码、文档或提交中传递 Token。

- `covers/<year>/`：文章封面。使用 PicList「博客封面」预设。
- `figures/<year>/`：正文配图。使用「正文配图」预设。文件名采用上海时间 `YYYYMMDD-HHmmss-SSS.ext`，冲突追加 `-02` 起的后缀，跨文章复用同一 URL。
- `photography/<record-slug>/`：Photography 的 `preview` 与 `display` 网页衍生图；文件名保留私有原片的稳定 source ID。
- 页面列表加载 `preview`，详情加载 `display`；“在 500px 查看”指向作品页面，不直接暴露原始文件。
- 新上传先检查隐私信息、用途、命名与目标目录，再核对 PicList 返回的 URL 数量和可访问性。

仓库内维护的 `suxilan-imagebed` skill 与脚本定义这套流程。旧 `suxilan-covers`、`suxilan-notes`、`suxilan-photos` PicList 预设不得用于新上传；文章预设绑定年份，摄影预设绑定具体作品目录。删除、覆盖或批量外部写入必须单独确认。

### 摄影记录

Photography 使用两种稳定格式，而不是为每张图临时写页面：

- `format: journal`：有正文的摄影日志，进入统一 Reader；
- `format: photograph`：单张摄影记录，进入以照片为主体的详情表面。

索引顺序由 `order` 控制。稳定模型使用 `preview`、`display` 和可选 `externalUrl`：前两者是图床衍生图，后者是 500px 作品页。`place`、`date`、`camera`、摘要均可为空；未知信息不会生成占位文案。新增照片先运行 `scripts/assets/prepare-photography-assets.mjs` 按 `ASSET-STRATEGY.md` 生成去 EXIF 的网页衍生图，再经 PicList 上传并回填 URL。

## 发布

Studio 先保存本地副本，已连接设备将草稿正文和元数据加密同步到同仓库 `studio-drafts`。暂存图片、登录凭据和未提交的分类表仍在原机。文章通过发布审阅后，Studio 只提交当前文章和它需要的新增分类词条，推送 main 触发 GitHub Pages。换设备按 [Studio 换机说明](../studio/README.md#换设备) 恢复。

评论通过可替换适配层接入，首个提供方为 Giscus。统计只采集隐私友好的聚合访问数据，并与核心功能解耦。

### Comments integration

The local Giscus implementation is limited to published articles under `/notes/` and About. Drafts, Studio previews, indexes and Photography are excluded. Existing About, Hugo setup, attention and matrix-calculus discussions bind to verified discussion numbers in src/data/comments.ts. New articles use the canonical pathname without its leading slash, matching the previous Hugo convention.

Comments load near the end of the page. Dianchi owns separate light/dark iframe stylesheets and appearance changes synchronize through the documented Giscus message API. Stylesheets must be served with Access-Control-Allow-Origin so the cross-origin iframe can load them; GitHub Pages supports this, and local static previews need the same header. Local browser checks restored the real About comments and verified both modes at 390px and 1440px. The owner approved the local result for publication on 2026-12-05. Comments are outside the article content container so Studio preview and public article content remain identical.
