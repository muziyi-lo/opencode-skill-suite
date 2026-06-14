# 文档模板

## 标准文档

```markdown
---
uuid: <crypto.randomUUID()>
title: 文档标题
description: 文档核心内容的一句话概括
created: <YYYY-MM-DD>
tags: []
links: []
---
```

## 知识笔记（双链示例）

```markdown
---
uuid: a1b2c3d4-e5f6-7890-abcd-ef1234567890
title: 双链笔记示例
description: 展示 UUID 双链的基本用法
created: 2026-06-11
tags: [示例, 双链]
links:
  - b2c3d4e5-f6a7-8901-bcde-f12345678901
  - c3d4e5f6-a7b8-9012-cdef-123456789012
---

引用其他文档时，正文用标准 markdown 链接，目标 UUID 同步写入 links 字段。

```markdown
参考[相关研究](./target.md#b2c3d4e5-f6a7-8901-bcde-f12345678901)的结论。
```
```
