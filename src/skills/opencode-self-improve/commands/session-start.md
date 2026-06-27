---
description: 初始化当前工作区，恢复上下文，确认就绪
---

开始新会话。执行以下步骤：

1. **恢复上下文** — 读 `.opencode/learnings/session-state.json`，提取：
   - `lastTopic` — 上次会话主要议题
   - `activeLearnings` — 活跃知识清单
   - `pendingDecisions` — 待决决策列表

   结构化展示待办：

   - **上次话题**: {lastTopic}
   - **活跃知识**: {activeLearnings.length} 条
   - **待决决策**:
     1. {pendingDecisions[0]}
     2. {pendingDecisions[1]}
        ...

2. **汇报就绪状态**：
   ```
   📋 已就绪 — 新会话已初始化。待决决策 N 条。
   ```

其它能力（agent/skill 索引）由 system prompt 和按需触发替代，不在启动时批量加载。记忆召回由 self-improve 技能的触发条件自动识别后执行。
