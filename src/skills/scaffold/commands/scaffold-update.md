---
description: 更新已部署项目中的已有技能到 Factory 当前版本，自动检测已装技能，不涉及安装
---

收到 `scaffold update [目标路径] [过滤器...]` 后执行以下流程。

## 核心规则

**`scaffold update` 只更新目标中已存在的技能。** 脚本自动扫描 `.opencode/skills/` 目录，仅处理匹配 Factory 源的技能。

**职责边界：** scaffold 管骨架（AGENTS.md、.opencode/ 结构、opencode.json）。命令同步、完整性验证归 installer 职责范围。

## 流程

### 1. 解析参数

- 缺目标路径 → 询问
- `[过滤器...]` 可选，用于限制只更新特定技能（如 `scaffold update <path> opencode-creator`）

### 2. 分析（`--dry-run`，不写文件）

```powershell
node .opencode/skills/scaffold/scripts/scaffold.mjs update --dry-run "<目标路径>" [过滤器...]
```

脚本自动检测目标已装技能并分类：

| 状态 | 含义 |
|------|------|
| `update-ready` | 已装且有 Factory 源，可更新 |
| `skipped` | 项目自有技能（无 Factory 源），跳过 |
| `skipped` + reason | 源技能不存在，跳过 |

### 3. 确认

展示分析结果。只有执行会写文件，干跑确认无误后再执行。

### 4. 执行更新

```powershell
node .opencode/skills/scaffold/scripts/scaffold.mjs update "<目标路径>" [过滤器...]
```

脚本自动处理三项：

| 操作 | 说明 |
|------|------|
| 技能复制 | 覆盖目标 `.opencode/skills/<name>/` 为 Factory 最新版 |
| session 命令同步 | 从 opencode-self-improve 的 `commands/` → 目标 `.opencode/commands/` |
| opencode.json 补全 | 缺失注册的已装技能自动追加 `"allow"` |

### 5. 汇报

逐项汇报结果：

| 项目 | 状态 | 版本 |
|------|------|------|
| `<技能名>` | ✅ 更新 / ⏭️ 跳过 | 源 → 目标 |
| session-commands | ✅/⏭️ | — |
| opencode.json 注册 | 新增/无变化 | — |

### 6. 验证

对更新的技能运行 validate：

```powershell
node .opencode/skills/opencode-creator/scripts/validate-skill.mjs "<目标路径>/.opencode/skills/<技能名>"
```

如有 errors 或 warnings，告知用户。
