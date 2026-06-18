---
description: 结束会话，回顾补记 learnings，保存状态，git commit
---

会话即将结束。执行以下步骤：

1. 回顾本次会话全程，对尚未记录的 learnings 调用 `learnings.mjs add` 补记（格式同 `/session-learn`）
2. 审视 `pendingDecisions`，逐条判断：上下文是否仍然有效？涉及的文件/配置是否还存在？决策是否已被其他操作（如文件删除）自然解决？移除失效条目
3. 运行审计脚本，检查 LEARNINGS.md 完整性：
   ```bash
    node .opencode/skills/opencode-self-improve/scripts/maintain-learnings.mjs
   ```
   如审计发现 Scope 缺失或 ID 重复，先修复再继续。
4. 创建/更新 `.opencode/learnings/session-state.json`，保存当前会话摘要：
    ```json
    {
      "lastTopic": "当前会话主要议题",
      "lastUpdate": "ISO-8601 时间戳",
      "pendingDecisions": ["待定决策列表"],
      "activeLearnings": ["本次新增的 LEARNINGS ID"],
      "usedSkills": ["本次使用到的技能名"],
      "unfinishedTasks": ["未完成的任务"],
      "checkpoint": {
        "step": null,
        "completedSteps": [],
        "pendingSteps": [],
        "contextNote": null
      }
    }
    ```
5. git commit 当前改动（含 session-state.json 更新）
6. 告知 commit hash 及审计摘要
