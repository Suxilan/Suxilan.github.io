# 第一主题与档案核心收口

> Status: technically validated; owner visual approval and PicList upload pending
> Started: 2026-08-31
> Scope: Dianchi joint review, Photography, Archive Core, legacy content capabilities

## 本轮边界

本轮完成四件事：

1. 联合审查并收口首页、About、Notes 索引与 Reader；
2. 重建 Photography 索引和摄影详情，接入真实摄影样本；
3. 收口 taxonomy、规范路由、跨内容搜索并删除已失效的 Starlight 依赖；
4. 核对旧 Hugo 内容迁移，稳定公式、代码、表格、Notice、边注、图注和摄影叙事能力。

Authoring Studio、评论、统计、RSS、社交卡片和正式发布演练不进入本轮，作为下一阶段重点。

## Photography 命题

Photography 是开放的影像档案，不是 `World Sample` 展板、主题候选陈列柜或无限瀑布流。索引采用有明确阅读顺序的非对称编辑网格：照片保持原比例，大小和留白形成节奏，标题与元数据退后。已有正文的摄影日志进入统一 Reader；没有正文的照片进入安静的单图详情，不生成虚构故事、地点或日期。

当前批准纳入的五张既有照片只作为真实摄影样本：山城与群山、水面与红色浮标、雪山、红帆、岩岸与海水。它们不进入主题运行时，也不意味着第二主题设计已经开始。

## 资产规则

- 列表默认加载去 EXIF 的网页衍生图；
- 详情图可放大，并在公开高清版本可用时提供原图入口；
- 未确认的地点、日期、设备和故事保持为空；
- PicList 不可用时先使用本地确定性衍生图完成页面，服务恢复后再上传同一批已命名资产并回填公开 URL；
- 不覆盖或删除现有图床文件。

## 验收

- 首页、About、Notes、Photography 在 Light/Dark 和 390×844、768×1024、1440×900、2560×1440 下无页面级横向溢出；
- Photography 索引没有 `World Sample`、`Field Sample` 或虚构说明；
- 摄影日志和单图详情都可达，单图详情支持键盘操作的放大查看；
- Notes 的封面、目录、taxonomy、外部资源、公式、代码、表格、Notice、边注和图注继续通过真实内容验证；
- 分类、系列、标签和跨内容搜索只从内容源生成；
- Starlight 不再是运行依赖；
- 生产构建、渲染审计和内部链接审计通过。

## 2026-08-31 实施结果

- 首页、About、Notes 索引和 Reader 已完成联合技术收口；第一主题仍需用户最终视觉批准，不能据此标记为设计完成。
- Photography 已替换为有序的非对称编辑网格，收录一篇真实摄影日志和五张既有照片；照片保持原比例，日志与单图详情使用不同但同源的内容表面。
- 首页封面纳入主题 manifest 的 1280 / 1920 / 3860 响应式集合；移动端继续使用独立 1440 衍生图。
- canonical、七条历史别名、静态重定向、category / series / tag 路由与跨 Notes / Papers / Photography 搜索已实现；Starlight 已从依赖树清除。
- 旧 Hugo 分支中的十一篇文章均存在于当前内容集合；兼容渲染器和审计覆盖公式、代码、表格、Notice、边注、图注、诗歌块与旧 relref。
- 五张新增摄影图已生成并上传剥离 EXIF 的 1280px preview 与 2400px display WebP。页面不公开原始 JPEG；四个已确认作品链接指向 500px，另外两张等待用户发布后补齐。
