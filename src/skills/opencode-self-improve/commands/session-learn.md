---
description: 记录 learning 到 LEARNINGS.md，含去重/Scope/晋升/归档
---

回顾当前会话，把值得记录的 learnings 写入 LEARNINGS.md。

步骤：
1. 写前 grep `Pattern-Key` — 命中则递增 `Recurrence-Count`（不另起条目），未命中则新建
2. 标注 `Scope`（project-specific / cross-project / opencode-self）
3. 如 Recurrence ≥ 2 或 Priority=high → 晋升。根据 learning 领域路由到对应目标：
   - 与某 skill 相关 → 该 skill 的 SKILL.md 常见陷阱表
   - 与某 agent 相关 → 该 agent 的 .md 文件
   - 与某命令相关 → 该命令的 .md 文件
   - 跨领域/通用 → grep AGENTS.md 确认未被覆盖，再决定是否加注
4. 如 Recurrence ≥ 3 → 设计自动化预防（lint/guard/test）
5. 检查 LEARNINGS.md 是否超 25 条 → 触发归档到 ARCHIVED_LEARNINGS.md

完成后汇报写入结果。
