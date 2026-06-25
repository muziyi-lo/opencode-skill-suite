---
description: 结束会话，回顾补记 learnings，保存状态，git commit
---

会话即将结束。执行以下步骤：

1. 先读 `.opencode/learnings/session-state.json`，获取 `activeLearnings`（已记录 learning ID）和 `taskCalls`（本次所有 task() 调用记录）。然后：
     a. 遍历 `taskCalls`，逐条检查每条记录的 `conclusion` 是否已被至少一条 `activeLearnings` 覆盖。判断规则：
        - `conclusionType` 为 `架构发现`/`缺陷确认`/`决策驳回` → **必须**有对应 learning
        - `conclusionType` 为 `验证通过` → 可选
     b. 对未被覆盖的 task 结论，调用 `learnings.mjs add` 补记
     c. 完成后，回顾会话中其他非 task() 来源的知识点是否有遗漏（用户陈述、工具直接输出等），同样补记
2. 审视 `pendingDecisions`，逐条判断：上下文是否仍然有效？涉及的文件/配置是否还存在？决策是否已被其他操作（如文件删除）自然解决？移除失效条目
3. 运行审计脚本，检查 LEARNINGS.md 完整性：
    ```bash
     node .opencode/skills/opencode-self-improve/scripts/maintain-learnings.mjs
    ```
     如审计发现 Scope 缺失或 ID 重复，先修复再继续。如有 handled=covered 归档候选条目，执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs archive --by-handled covered --dry-run` 预览，确认后执行 `archive --by-handled covered` 归档。
4. 创建/更新 `.opencode/learnings/session-state.json`，保存当前会话摘要：
    ```json
    {
      "lastTopic": "当前会话主要议题",
      "lastUpdate": "ISO-8601 时间戳",
      "pendingDecisions": ["待定决策列表"],
      "activeLearnings": ["本次新增的 LEARNINGS ID"],
      "taskCalls": [
        {
          "subagent": "子代理类型（thinker/explore/worker/critic 等）",
          "task": "任务描述",
          "conclusion": "该 task 的核心结论",
          "conclusionType": "架构发现|验证通过|缺陷确认|决策驳回",
          "timestamp": "ISO-8601"
        }
      ],
      "usedSkills": ["本次使用到的技能名"],
      "unfinishedTasks": ["未完成的任务"],
      "checkpoint": ""  // 保留现有 checkpoint（读取当前 session-state.json 中的值原样写入），不清除。仅当用户明确要求"清除 checkpoint"时置 null
    }
    ```
    `taskCalls` 上限 100 条，超出时按 FIFO 淘汰最旧记录。
5. git commit 当前改动（含 `.opencode/learnings/session-state.json` 更新）
6. 告知 commit hash 及审计摘要
