# 网站图片资产规范

## 来源与发布边界

私有母本（RAW、大尺寸 JPG 与完整 EXIF）由作者保存在本机或私有备份中。作者选定的 500px 作品页是本站对外欣赏高分辨率作品的入口，使用摄影记录的 `externalUrl`。500px 的展示或下载能力由平台决定。原片和私库路径均不进入公开站点与 GitHub 图床。

站点仓库维护代码、内容元数据、字体、头像、图标和经确认的主题小资产，例如滇池孤鸟 SVG 与 Notes 天光 WebP。公开照片和文章图片通过图床提供。历史 Hugo 备份、本地导出清单与设计验收截图分别保存在忽略的备份或工作目录内。

## 三类图片

| 用途 | 图床路径 | 写入约定 |
| --- | --- | --- |
| 文章封面 | `imagebed/covers/<year>/<YYYYMMDD-HHmmss-SSS>.<ext>` | 保留原字节与格式 |
| 正文配图 | `imagebed/figures/<year>/<YYYYMMDD-HHmmss-SSS>.<ext>` | 保留原字节与格式，多篇引用同一 URL |
| 摄影与主题封面 | `imagebed/photography/<work>/<source-id>--<role>-<size>.webp` | 同一作品集中管理，使用已审核的来源 ID |

文章图片按上海时间分配名称，同毫秒冲突使用 `-02` 起的后缀。Studio 提前分配文件名，让确认时看到的路径与上传时一致。人工拖入 PicList 时先准备好同规则文件名。所有预设保留输入名，避免在上传时产生第二个时间戳。引用统一使用逐路径段编码的 jsDelivr 地址。

## 摄影展示

| 档位 | 新导出长边上限 | WebP 质量 | 使用位置 |
| --- | ---: | ---: | --- |
| preview | 1440 | 86 | 公开派生源；不直接用于手机 Wall/Room 或胶片条 |
| display | 2560 | 91 | 桌面精选、Room、Wall、详情与灯箱 |
| hero | 2560、3860 | 90 | 首页桌面封面 |
| hero-mobile | 1440 | 88 | 首页手机封面，使用单独审核的构图 |

新导出使用 smartSubsample、effort 6，依 EXIF 方向旋正，保留比例，限制长边，不放大小源图，去除元数据。摄影导出目录的 `asset-manifest.json` 记录每档实际宽高与字节数。竖幅的 srcset 描述符使用实际宽度。每次替换先对照浏览器 currentSrc 与显示尺寸，确认从最佳来源导出。新旧同名而字节不同的派生图应使用审核过的新版本路径，不覆写历史对象。

首批七件作品均由私有母本导出 1440 / 2560 两档。滇池主题复用其中的 preview 与 display 作为紧凑档和标准档，另有 3860 桌面封面和 1440 手机封面。最近的浏览器验收已确认 390px 手机与桌面的选图和无裁切展示。

此前清理预检时图床有 58 个文件。[22 项待审清单](plans/IMAGEBED-FINAL-CLEANUP.md)包括 20 个文章旧路径与两档旧封面；全部清理后的目标是 36 个文件（7 个文章封面、13 个正文配图、16 个摄影版本）。

Studio 文章上传先按上海年份与毫秒时间戳暂存，再核验具名预设的仓库、分支、目录及返回字节。摄影发布界面属于后续工作，可复用现有母本导出、作品目录上传和摄影记录三个步骤。

## PicList 与验收

`node scripts/imagebed/configure-studio-piclist.mjs inspect [work]` 检查三个独立 ID 的预设。经授权的 `apply [work]` 会备份并原子替换本机配置，保留原有账户和默认选择。文章预设「博客封面」「正文配图」使用明确年份，跨年后刷新。预设「摄影作品」指向具体作品目录；切换作品时先复核路径。处理开关和跳过处理的扩展名共同保护图片字节。凭证仅在本机使用。

Studio 使用具名预设，真实上传需通过预设实测门禁。人工上传后在云端管理刷新目录，并核对路径、Blob SHA、大小与公网链接。旧路径清理需要单独审批，按精确清单执行。[冻结映射](plans/IMAGEBED-LIBRARY-MAPPING.md) · [细则与验收](plans/IMAGEBED-LIBRARY-RULES.md)

2026-12-05 新增 16 幅摄影作品的 32 个公开 WebP。本站对应记录固定到图床提交 `abae0e55344a4a56ebbfe4059a21b801f1cad9f8`，三个摄影卷共 23 幅。

### Mobile opening delivery correction (2026-12-07)

The Dianchi theme includes one bounded same-origin cover derivative, `src/themes/dianchi-dusk/cover-mobile.webp` (1920 × 1282, 459640 bytes). It is generated from the existing private `src/assets/background.jpg` with Sharp auto-rotation, width 1920 without enlargement, WebP quality 90 and smartSubsample; metadata is stripped. No new crop or colour treatment is applied. This deliberate theme-asset exception prevents the mobile opening from depending on a separate CDN connection and a 3860px download. Desktop photography and gallery masters remain in the image bed. Do not generalize this exception into mirroring the gallery.

### Mobile gallery delivery — 2026-12-07

The previous restriction against gallery deployment copies is superseded for published **preview** variants only. The 23 existing, already-public 1440px WebP previews (5,866,884 bytes total) now ship as generated Pages assets under `/images/gallery/<content-hash>.webp`. This removes the separate CDN connection from mobile Wall/Room and filmstrips; display/full-size URLs and private masters remain unchanged.

`src/data/photography-delivery.json` records the exact approved source URL, SHA-256 and byte count. `npm run assets:gallery` verifies or downloads only those bytes; clean builds fail if a required preview is missing or mismatched. Verified source copies remain byte-identical. Generated source copies and delivery derivatives are ignored by Git and can be rebuilt from public sources. New or changed works require updating the manifest from their already-reviewed published previews. No remote image upload, replacement or deletion is part of this process.

### 手机与胶片条交付规范（2026-12-07 修订）

远端摄影 preview（1440px/q86）与 display（2560px/q91）保持不变；本轮不操作远端图床。构建脚本先校验公开 preview 的 SHA-256，再从公开字节派生去元数据的同源 WebP：

- `mobile/`：从校验过的公开 preview 导出 AVIF，q64、effort 5，保持来源完整尺寸、不放大。现有 preview 是长边 1440px，竖图不保证宽 1440px。
- `thumb/`：高度上限 160px、q76、smartSubsample、effort 6，保持比例、不放大。
- AVIF 节省比例和缩略图大小按实际测量汇报，不保证固定压缩率或弱网秒开。原 preview WebP 保留原字节作为旧内核兜底，避免再次有损压缩。
- 手机（<=720px）Wall/Room 优先 mobile AVIF，WebP 同源兜底；胶片条只用 thumb；灯箱按需请求 display。私有母本不进入交付目录。
- 首帧（或手记）eager/high、第二帧 eager，其余 lazy。手机切帧立即更新选中态与画面占位，150ms 后才显示加载提示；过期请求不得覆盖当前选择。
- 图片使用真实比例占位，预取相邻帧；单列重排仅在断点改变时批量执行。弱网验收须报告真实耗时，不承诺首帧秒开，也不以模拟浏览器替代微信真机验收。
