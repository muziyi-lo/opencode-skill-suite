---
description: 记录 learning 到 LEARNINGS.md，含去重/Scope/晋升/归档
---

回顾当前会话，把值得记录的 learnings 写入 LEARNINGS.md。

步骤：
1. 准备 JSON 数据，用变量赋值后管道传给 `learnings.mjs add`（避免 here-string 直接管道导致 PowerShell 解析错误）：
   ```powershell
   $json = @'
   [{
     "title": "条目标题",
     "patternKey": "规范化抽象键",
     "scope": "project-specific|cross-project|opencode-self",
     "priority": "medium",
     "status": "new",
     "summary": "摘要",
     "details": "详情",
     "relatedFiles": "相关文件路径（用逗号分隔多个）"
   }]
   '@
   $json | node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add --stdin
   ```
2. 脚本自动处理：准入门校验（至少满足来源/文件/事件/行动四个锚点之一，否则拒绝写入）、去重（Pattern-Key 碰撞则递增 Recurrence-Count）、ID 生成、Scope 标注
3. 查看脚本输出确认新增/更新结果。如需查看晋升建议（Recurrence≥2 或 Priority=high 的条目建议写入对应文档）或归档检查，执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs report`：
    - **晋升**：将摘要/解决方案写入对应 skill/SKILL.md 常见陷阱表、agent .md 或命令 .md
    - **自动化预防**：Recurrence≥3 的条目设计 lint/guard/test 从机制上拦截
    - **归档检查**：执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs archive --by-handled covered --dry-run` 预览归档候选。确认后执行 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs archive --by-handled covered` 将 handled=covered 的条目移入 ARCHIVED_LEARNINGS.md
4. 汇报写入结果与晋升/归档建议（如有）
