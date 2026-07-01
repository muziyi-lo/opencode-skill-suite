# 快速参考

| 任务 | 操作 |
|------|------|
| 加载技能 | `skill: opencode-self-improve` |
| 初始化 | `/session-start` |
| 记录 learning | `/session-learn` |
| 技能进化 (Designer) | `/session-design` |
| 查看/分析会话 | `task(subagent_type=session-diagnose)` |
| 结束会话 | `/session-end` |
| 记录模板 | `references/templates.md` |
| 诊断方法论 | `references/session-diagnosis.md` |
| 去重 | grep Pattern-Key 后追加 Recurrence-Count |
| Pattern-Key 设计 | 规范化抽象键，弃用原文（见 templates.md 指南） |
| Scope 分类 | project-specific（计入限额） / cross-project（不限） / opencode-self（不限） |
| 生命周期状态 | new → fixed → verified → recurrent / archived |
| 自动化预防 | Recurrence≥3 时加 lint/guard/test 从机制上拦截 |
