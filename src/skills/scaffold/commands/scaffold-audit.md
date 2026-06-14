---
description: 审计已有项目的 opencode 骨架健康状态（AGENTS.md + .opencode/ 结构 + 配置完整性）
---

收到 `scaffold audit [目标路径]` 后执行以下流程。

## 核心规则

**只读操作，不改写任何文件。** 报告骨架状态，由用户决定是否修复。

## 审计范围

| 检查项 | 说明 |
|--------|------|
| AGENTS.md | 存在性、核心约束表完整性 |
| `.opencode/` 目录 | 基础结构是否存在 |
| `opencode.json` | 存在性、JSON 合法性、`skills` 字段 |
| `learnings/` | LEARNINGS.md + ERRORS.md 存在性 |
| `commands/` | 目录存在性（内容由 installer 负责） |
| `skills/` | 目录存在性（内容由 installer 负责） |

## 流程

### 1. 解析参数

- 缺目标路径 → 询问
- 目标必须存在，非空目录

### 2. 执行审计

```powershell
node .opencode/skills/scaffold/scripts/scaffold.mjs audit "<目标路径>"
```

脚本输出 JSON，含每个检查项的 `pass`/`fail` 状态。

### 3. 汇报

Markdown 表格展示审计结果：

| 检查项 | 状态 | 说明 |
|--------|:----:|------|
| AGENTS.md | ✅/❌ | 路径、约束条目数 |
| .opencode/ 结构 | ✅/❌ | 缺失子目录 |
| opencode.json | ✅/❌ | 格式、技能数 |
| learnings/ | ✅/❌ | LEARNINGS + ERRORS |
| commands/ | ✅/❌ | 目录存在 |
| skills/ | ✅/❌ | 目录存在 |

逐项给出修复建议（仅建议，不自动修复）。
