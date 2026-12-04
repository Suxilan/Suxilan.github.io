# Studio 前置：架构质量与资源边界加固

> Status: technically validated; owner visual approval remains open  
> Scope: Archive Core quality, assets, and joint visual verification  
> Started: 2026-09-01

## 目的

在 Authoring Studio 进入设计与实现前，把现有公开站点整理成可以持续扩展的可靠基线。本轮不增加 Studio 功能，也不改变已确认的访客文案；重点是让主题、内容、页面、组件、样式和资源各自拥有清晰责任，并用自动化检查保护这些边界。

## 质量原则

- Astro 页面采用组件组合、纯函数和经过校验的内容模型，不为了套用后端式 OOP 而引入无意义的类层级。
- 内容模型表达语义；内容访问层读取和筛选集合；组件表达稳定展示单元；页面只负责路由与编排；主题包拥有视觉 token、字体和明暗模式。
- 公共行为保持不变。结构重构必须通过构建、类型、格式、链接、Notes 渲染和远程图片审计。
- 大型摄影资产继续在公共图床保存经过审查的网页衍生图；私有原图不进入本仓库或公共图床；500px 只作为明确的作品外部出口。
- 视觉实现通过技术检查不等于用户批准。第一主题、Notes Reader 与 Photography 在联合复核后仍保持 `visual draft`，直到用户验收。

## 工作包

### A. 工具链与质量门

- 收紧 TypeScript/Astro 检查范围，排除 `backup/`、`artifacts/` 和构建产物。
- 增加 `astro check` 与 Prettier；将检查纳入 `npm run verify` 和 CI。
- 增加源码架构审计，阻止布局直接依赖具体主题、页面绕过内容访问层以及主题缺少明暗模式契约。
- 格式化被压缩的样式和配置，使差异可审查。

### B. 依赖方向与职责

- 主题包自包含 manifest、字体预载与 CSS；公共布局只依赖主题 contract 和选中的已发布主题。
- 集合读取集中到内容访问模块；页面不重复筛选、排序和统计。
- 为组件 Props 建立明确类型，避免模板边界上的隐式 `any`。
- 合并重复的 Notes/Papers 路由准备逻辑和 taxonomy 数据准备逻辑，但保留有意义的公开 URL 与内容语义。

### C. 资源边界

- 再次审计 tracked raster、ignored review/source 资产、远程 URL 与构建引用。
- `红帆` 与 `水面标记` 使用与 `岩岸` 相同的已确认 500px 作品出口；各自的网页衍生图和来源标识保持独立。
- 不进行远程上传、移动、覆盖或删除。

### D. 联合视觉复核

- 第一主题：首页封面、阈值、档案板块、明暗层级、页脚和响应式。
- Notes：索引、带/不带封面的 Reader、目录/分类侧栏、公式、代码、宽表格、正文图片与灯箱。
- Photography：索引秩序、不同宽高比、详情页、500px 出口、明暗模式与移动端。
- 视口：1440×900、2560×1440、390×844、768px 平板；检查溢出、焦点、键盘、减弱动效和图片加载。

## 出口条件

- `npm run verify` 同时覆盖格式、Astro 类型/模板检查、架构审计、生产构建和现有三项产物审计。
- 页面不再直接读取内容集合或直接依赖具体主题实现。
- 仓库中没有新增摄影原图或无声明的大型运行时资产。
- 三类公开表面完成联合技术与视觉复核，发现的问题已修正或明确记入后续项。
- Roadmap、Decision Log 与 Implementation Log 如实记录状态；仅在用户批准后标记视觉完成。

## 后续边界

本轮完成后才开始 Authoring Studio 的独立规划。Studio 必须消费同一内容 schema 和生产渲染器，不能反向污染公开站点的页面职责。

## 2026-09-01 验证结论

- 主题 CSS 与字体预载由 Dianchi 包拥有，公共布局只依赖主题 contract 与已发布默认主题。
- 集合读取集中到 `src/lib/notes.ts` 与 `src/lib/photography.ts`；页面、页脚和 taxonomy 路由不再直接读取集合。
- 新增 Prettier、Astro check、Vitest 与源码架构审计；`npm run verify` 对 51 个页面完整通过。
- 升级到 Astro 7.2.10 与官方 Markdown 集成 7.3.0；`npm audit` 为 0 项已知漏洞。
- 四档视口完成 Home、Notes index、带封面 Reader 与 Photography 联合复核，无页面级横向溢出；Light/Dark 表面、封面阶段目录、移动端信息重排和三个共享 500px 出口按 contract 工作。
- 修复全局 `img { max-width: 100% }` 对 PhotoSwipe 内部图像的错误约束；正文灯箱恢复按自然尺寸适配，文章封面仍不进入灯箱。
- 只修正 RoPE 一处 Markdown 强调边界，不改变正文文字或技术含义。
- 本轮没有上传、移动、覆盖或删除任何远程资产，也没有把摄影原图加入仓库。

结论仅为实现完成与技术验证。第一主题、Notes Reader 与 Photography 的最终视觉批准仍由用户给出。
