---
description: 初始化当前工作区，加载技能，确认状态
---

开始新会话。执行以下步骤（按优先级排序，停止风险高的步骤提前）：

1. **检查 checkpoint 恢复** — 读 `.opencode/learnings/session-state.json`，若 `checkpoint.step` 非空：
   - 输出恢复摘要（`completedSteps` → `pendingSteps`）
   - 从 `pendingSteps[0]` 继续执行，不重复已完成步骤
   - 清洗完成后将 checkpoint 重置为 `{step: null, completedSteps: [], pendingSteps: [], contextNote: null}`
   
   若无 checkpoint，恢复上次上下文（lastTopic, activeLearnings, pendingDecisions）
2. **检查 `AGENTS.md`，逐条复述核心约束表**（P0 — 必须在输出截断前完成）
3. **执行 `node .opencode/skills/opencode-self-improve/scripts/session-brief.mjs`，一次性读取结构化简报**（P0 — 替代原本步骤 3-6，节省 ~97% 读取开销）。输出结构如下：
    ```json
    {
      "learnings": { "total": 171, "recent": [{"id":"LRN-...","title":"...","priority":"high","status":"new"}] },
      "skills": [{"name":"scaffold","description":"...","version":"2.10.0"}],
      "agents": [{"name":"thinker","description":"..."}],
      "commands": [{"name":"session-start","description":"..."}],
      "constraints": ["文档参照","全局审视",...]
    }
    ```
    在汇报中展开为可读格式。**技能按需加载**——system prompt 已有 name+description 索引，AI 在需要时自行调用 `skill()`，不在启动时批量加载。
4. **主动记忆召回**：从用户消息中推断本次会话可能的任务，执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<描述>" --brief`。输出格式：
    ```
    [记忆] 找到 N 条相关经验：
      - [LRN-xxx] 标题（高/中/低相关）
    ⚠️ 注意：以下问题反复出现：
      - 标题 — 第 N 次出现
    ```
    `--brief` 只返回 ID/标题/相关度。若需详情再单独调用不加 `--brief`。若用户消息无明确任务，尝试从 session-state 的 lastTopic 推断，仍无则跳过。
5. 汇报就绪状态：
    ```
    📋 就绪简报：技能 N 个 / 命令 M 个 / 最近知识 N 条 / 预警 N 个 / 约束 N 条
    ```
    （含步骤 3 的简报摘要 + 步骤 4 的记忆简报）
6. 若任务模糊/复杂（需求不清、不熟悉代码库、跨 3+ 文件），执行校准工作流见 `references/calibration-workflow.md`
