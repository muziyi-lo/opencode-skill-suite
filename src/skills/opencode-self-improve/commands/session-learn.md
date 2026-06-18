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
2. 脚本自动处理：去重（Pattern-Key 碰撞则递增 Recurrence-Count）、ID 生成、Scope 标注
3. 解析脚本输出的 JSON 报告，检查 `promotions`（Recurrence≥2 或 Priority=high 需晋升）和 `archive`（归档条件）字段。如有晋升或归档建议，手动执行：
   - **晋升**：将摘要/解决方案写入对应 skill/SKILL.md 常见陷阱表、agent .md 或命令 .md
   - **自动化预防**：Recurrence≥3 的条目设计 lint/guard/test 从机制上拦截
   - **归档**：执行 `node .opencode/skills/opencode-self-improve/scripts/maintain-learnings.mjs`
4. 汇报写入结果与晋升/归档建议（如有）
