# Information Architecture

## 内容世界

- `/`：人工策展首页，只展示少量代表入口。
- `/notes/`：全部文字归档（笔记、论文阅读、随笔、摄影手记）；分类表示主题归属，系列表示问题发展的前后关系，标签用于细粒度交叉检索。
- `/photography/`：摄影故事、相册与独立视觉样本。
- `/about/`：简洁的个人介绍与社交入口，不承担履历、成果或项目数据库。
- 首页 `Timeline`：来自 Notes、论文阅读和 Photography 的近期发布流；它不是个人履历时间线。
- 搜索仅收录可阅读的文章；无正文摄影作品留在摄影馆。

## 内容规则

普通内容默认 Markdown，需要特殊交互或构图时才使用 MDX。所有文章平铺在 `src/content/articles/<slug>.md`，统一生成 `/notes/<slug>/`。`kind` 表示体裁，分类表示主题；二者不决定存储目录。照片元数据独立存于 `src/content/photography/`，通过可选 `article` 字段关联文章。分类与系列来自受控注册表；标签允许新增，但写作工具必须提示重复、大小写和近义项。

2026-12-08 经作者确认取消旧文章路径及重定向映射，不保留 route/permalink 字段。新链接统一由 slug 生成。`/photography/background/` 是独立照片详情，《关于旷野》正文位于 `/notes/wilderness/`。
