---
description: 初始化当前工作区，加载技能，确认状态
---

开始新会话。执行以下步骤：

1. 检查 `.opencode/learnings/session-state.json`（如有），恢复上次上下文
2. 读取 `.opencode/learnings/LEARNINGS.md` 最近 5 条条目，快速了解已知问题与最佳实践
3. 扫描 `.opencode/agents/`，列出可用 agent
4. 扫描 `.opencode/commands/`，列出可用命令
5. 扫描 `.opencode/skills/`，加载可用技能
6. 检查 `AGENTS.md`，逐条复述核心约束表
7. 汇报 workspace 结构 + 就绪状态
