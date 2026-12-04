# Design and Theme System

The active first-theme art direction is maintained in [`FIRST-THEME-ART-DIRECTION.md`](./FIRST-THEME-ART-DIRECTION.md). Theme contracts may share code, but art direction is defined independently for every theme.

## 双层系统

全站共享稳定的 Archive Core；每个主题是受控的完整美术包。主题可以定义封面、明暗色板、字体角色、材质、动效、响应式焦点和特殊页面变体，但不能改变内容模型、规范路由、分类语义或 Notes 正文规则。

访客只能在未来的低干扰设置入口切换 `published` 主题。主题控制不得进入沉浸式首页封面。主题与明暗模式是独立偏好；草稿与候选封面不进入生产清单。

## 已确定主题

### Dianchi Dusk

暮紫、余晖、湖墨与旧纸；地平线和立杆派生栅格与档案标记。保留照片真实性，减少遮罩和落地页式按钮堆叠。

### Second-cover candidate: Pelagic Marker

蓝色水纹与朱红浮标照片已被选择为第二主题候选封面，但主题设计尚未开始。第二主题必须独立从照片重新提案，不默认复用 Dianchi Dusk 的首页布局、组件层次、材质或动效。

## 阅读边界

Notes 正文的字宽、层级、公式、代码、表格、引用和图片规则跨主题稳定。主题只影响外围壳、桥接表面、链接强调和有限章节标记。

## 公共页面容器

普通档案页、Notes 索引、Photography 索引、About 与全站导航使用主题提供的同一水平容器。Notes 阅读页可以为目录和上下文边栏保留独立栅格，但外缘必须与公共容器对齐；正文行宽仍由专业阅读规则独立控制。

索引封面和文章头图不使用强制裁切。不同宽高比通过最大宽高边界与自然比例适配，图片存在与否不能改变档案的内容顺序或制造空占位。

索引图像负责进入内容，不在列表页触发放大。文章封面负责建立阅读开场，可以略宽于正文，但不携带灯箱交互。图片查看器属于正文证据图与 Photography detail 的查看层：全幅暗场、原比例适配、可缩放与拖拽、安静工具栏、图注和原图入口；它不能被设计成另一张卡片，也不能遮挡图片或破坏键盘焦点。

Reader 的封面阶段可以临时使用正文与目录两列的完整宽度；跨过封面后，正文回到稳定阅读字宽，目录与可点击 taxonomy 才进入右栏。无封面文章从开场即提供目录。列表中的第一条记录只有时间顺序意义，不自动获得更大的标题或封面。

Reader 右栏内部继续分层：Contents 的链接区域可以独立滚动并隐藏滚动条，文章的 Category、Series 与 Tags 是其下方常驻的独立记录，不参与目录滚动。封面宽度由 Reader opening stage 的真实容器决定，不再通过正文、gap 和 sidebar 的手工相加推断。

技术档案顶部只承担快速定位职责：按当前公开内容的出现频率分别选择少量 Category、Series 与 Tag，并显示记录数量；完整 taxonomy 仍由各归档路由维护。列表内标签始终可点击，但不能用嵌套链接破坏文章标题与封面的导航语义。
