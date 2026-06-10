---
description: 记录 learning 到 LEARNINGS.md，含去重/Scope/晋升/归档
---

回顾当前会话，把值得记录的 learnings 写入 LEARNINGS.md。

步骤：
1. 写前 grep `Pattern-Key` — 命中则递增 `Recurrence-Count`（不另起条目），未命中则新建
2. 标注 `Scope`（project-specific / cross-project / opencode-self）
3. 如 Recurrence ≥ 2 或 Priority=high → 晋升到 AGENTS.md 关键踩坑表
4. 如 Recurrence ≥ 3 → 设计自动化预防（lint/guard/test）
5. 检查 LEARNINGS.md 是否超 25 条 → 触发归档到 ARCHIVED_LEARNINGS.md

完成后汇报写入结果。
