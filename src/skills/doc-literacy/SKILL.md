---
name: doc-literacy
slug: doc-literacy
version: 0.1.0
description: "读写结构化文档，通过头部元数据管理文档间双链，支持逐步阅读和元数据快速查找。文档必须包含 UUID 头部元数据。"
---

## 何时使用

- 读写文档时
- 需要快速检索或定位文档时
- 需要建立文档间关联时

## 核心规则

### 1. 文档元数据

每个文档必须包含 YAML frontmatter 头部元数据：

```yaml
---
uuid: a1b2c3d4-e5f6-7890-abcd-ef1234567890
title: 文档标题
description: 文档核心内容的一句话概括
created: <YYYY-MM-DD>
tags: [标签1, 标签2]
links: []  # 出站双链 UUID 列表
---
```

- `uuid` — 全局唯一标识，用于双链引用
- `description` — 文档概要，元数据查找时参与匹配
- `links` — 出站引用索引，记录本文档引用的所有文档 UUID

### 2. UUID 双链

双链接入有两层，各司其职：

| 层 | 位置 | 用途 | 读取方式 |
|---|---|---|---|
| 索引层 | frontmatter `links` | 全文引用清单，快速扫描出站链接 | 读 frontmatter 时即知 |
| 上下文层 | 正文 `[text](file.md#uuid)` | 标记具体引用位置和原因 | 读相关章节时获知 |

```markdown
---
links: [b2c3d4e5-..., c3d4e5f6-...]  # 索引层（仅 UUID）
---

参考[相关研究](./target.md#b2c3d4e5-e6f7-7890-abcd-ef1234567890)的结论。  # 上下文层（路径 + UUID）
```

规则：

- 文档间引用使用 UUID（不用路径或标题），UUID 不变则引用不失效
- **正文引用格式**：标准 markdown 链接 `[text](file.md#uuid)`，路径用于人类点击跳转，`#uuid` 用于 AI 提取关联
- **索引层只记 UUID**：`links` 只存 UUID，不含路径（路径易变，UUID 不变）
- **写入时双向同步**：正文每添加一个 `[text](file.md#uuid)`，同时将该 UUID 追加到 `links`（如已存在则跳过）
- **读取时按层利用**：读 frontmatter 时通过 `links` 了解出站范围；读正文时通过 `#uuid` 定位具体引用上下文
- 若目标文档无 UUID 或未加载，生成 UUID 后写入双方 `links`

### 3. 逐步读取

读取文档按以下顺序，不一次性加载全文：

1. **头部元数据** — 读取 frontmatter，了解文档属性、标签、关联文档
2. **结构目录** — 读取章节标题/大纲，了解文档结构
3. **相关章节** — 根据当前需求只读相关章节，无关章节跳过

### 4. 元数据查找

需要查找文档时，优先搜索元数据字段而非全文：

- 按 `uuid` 精确匹配
- 按 `title` 模糊匹配
- 按 `description` 关键词匹配
- 按 `tags` 交集匹配
- 按 `created` 时间范围匹配

全文搜索作为最后手段。

### 5. 旧文档迁移

存量文档无元数据时不批量重写，采用**按需惰性迁移**：

| 时机 | 触发条件 | 操作 |
|---|---|---|
| 读取时 | 读取到无 frontmatter 或缺失 `uuid` 的文档 | 生成 UUID 注入 frontmatter，不修改正文 |
| 引用时 | 旧文档被 `doc://uuid` 引用且自身无 `uuid` | 生成 UUID 注入 frontmatter 并追加 `links` |
| 显式要求 | 用户说"重置/迁移/统一" | 批量扫描目录，对无 UUID 文档执行惰性迁移 |

迁移仅补充元数据字段（uuid / links），不改变正文内容。`created` 字段设为文件系统时间或首个 commit 时间。

### 6. 文档拆分与合并的数据契约

本技能不定义拆分/合并的工作流，只定义操作前后元数据必须遵守的约束：

| 操作 | 约束 |
|---|---|
| **拆分**（一分为 n） | 原文档保留 UUID，每个新文档生成独立 UUID 并在各自 `links` 中记录原文档 UUID |
| **合并**（n 合一） | 保留主文档 UUID，被合并文档的 UUID 全部记入主文档 `links` 并标注 `merged:` 前缀（`links: [merged:b2c3..., merged:c3d4...]`） |
| **剪貼**（章节移到另一文档） | 源文档 UUID 不变；目标文档若为新文档则生成新 UUID，`links` 中记录源文档 UUID；若为已有文档则在其 `links` 中追加源文档 UUID |

## 数据存储

文档以 markdown 文件形式存储在用户指定位置。本技能不额外创建文件。

## 所需权限

| 权限 | 用途 |
|------|------|
| `filesystem.read` | 读取文档 |
| `filesystem.write` | 写入/更新文档 |
| `grep` | 元数据字段搜索 |

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 一次性加载全文 | AI 默认行为是读完整文件 | 强制走逐步读取流程：frontmatter → 目录 → 相关章节 |
| UUID 重复 | 手动复制粘贴导致 | 使用 `crypto.randomUUID()` 或 `uuid` 库生成 |
| 只写 links 不写正文引用 | 索引层有记录但上下文层缺失 | 写 `links` 时同时在正文插入 `doc://uuid` 标记 |
| 只写正文引用不更新 links | 上下文层有标记但索引层缺失 | 正文添加 `doc://uuid` 后同步追加到 `links` |
| 用标题/路径代替 UUID | 习惯用人类可读标识而非 UUID | 双链只用 UUID，标题只作显示用 |
| **拆分/合并后未维护双链** | 文档拆合后原 UUID 丢失或 links 未同步 | 操作前参照 §6 数据契约核对 UUID 和 links 的完整性 |
| **外来文档先导入再格式化** | 收到外部文件/内容时直接加 frontmatter，绕过 doc-importer 导入流程 | 外来内容先调用 doc-importer（采集 → 注入来源追踪 → 输出带元数据的 markdown），再走本技能格式化 |

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
