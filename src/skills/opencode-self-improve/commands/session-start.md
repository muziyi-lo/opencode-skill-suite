---
description: 初始化当前工作区，恢复 checkpoint，确认就绪
---

开始新会话。执行以下步骤：

1. **检查 checkpoint 恢复** — 读 `.opencode/learnings/session-state.json`，若 `checkpoint.step` 非空：
   - 输出恢复摘要（`completedSteps` → `pendingSteps`）
   - 从 `pendingSteps[0]` 继续执行，不重复已完成步骤
   - 清洗完成后将 checkpoint 重置为 `{step: null, completedSteps: [], pendingSteps: [], contextNote: null}`
   
   若无 checkpoint，恢复上次上下文（lastTopic, activeLearnings, pendingDecisions）

2. **汇报就绪状态**：
   ```
   📋 已就绪 — checkpoint 已恢复 / 新会话已初始化。约束表 4 条已加载。
   ```

其它能力（agent/skill 索引）由 system prompt 和按需触发替代，不在启动时批量加载。记忆召回由 self-improve 技能的触发条件自动识别后执行。
