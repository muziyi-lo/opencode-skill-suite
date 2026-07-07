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
2. 审视 `pendingDecisions`，逐条判断：上下文是否仍然有效？涉及的文件/配置是否还存在？决策是否已被其他操作（如文件删除）自然解决？移除失效条目。然后从本次会话中识别**新增待决决策**——满足以下任一条件的记入 `pendingDecisions`（追加到步骤 4 写入）：
    - 会话中提到但未最终确定的选择（"后续再定""先这样后面再看"等）
    - 受限于外部依赖（等待 PR/issue/上游发版）的决策
    - 跨 session 才能完成的分步决策的上一步结论
    - 讨论后认为需要用户确认才能推进的事项
3. 运行审计脚本，检查 LEARNINGS.md 完整性：
    ```bash
     node .opencode/skills/opencode-self-improve/scripts/maintain-learnings.mjs
    ```
     如审计发现 Scope 缺失或 ID 重复，先修复再继续。如有 handled=covered 归档候选条目，执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs archive --by-handled covered --dry-run` 预览，确认后执行 `archive --by-handled covered` 归档。记下本次归档的 LEARNINGS ID，下一步排除它们。
4. 创建/更新 `.opencode/learnings/session-state.json`，保存当前会话摘要：
    ```json
    {
      "lastTopic": "当前会话主要议题",
      "lastUpdate": "ISO-8601 时间戳",
      "pendingDecisions": ["待定决策列表"],
      "activeLearnings": ["当前活跃 LEARNINGS ID（追加已有+本次新增，去重，排除步骤 3 已归档条目）"],
      "taskCalls": [
        {
          "subagent": "子代理类型（thinker/explore/worker/critic 等）",
          "task": "任务描述",
          "conclusion": "该 task 的核心结论",
          "conclusionType": "架构发现|验证通过|缺陷确认|决策驳回",
          "timestamp": "ISO-8601"
        }
      ],
      "usedSkills": ["本次使用到的技能名"]
    }
    ```
    `activeLearnings` 写入规则：先合并旧 `session-state.json` 的已有列表 + 本次新增的 LEARNINGS ID → 数组去重 → 排除步骤 3 已归档的 ID → 写入。避免重复和指向已归档条目。
    `taskCalls` 上限 100 条，超出时按 FIFO 淘汰最旧记录。
5. 提交改动：
    ```bash
    git add .opencode/learnings/session-state.json
    git commit -m "session-end: 更新 session-state（pendingDecisions/activeLearnings）"
    ```
    若有其他 learnings 文件变更（LEARNINGS.md 补记、归档等）也一并 `git add`。
6. 告知 commit hash 及审计摘要
