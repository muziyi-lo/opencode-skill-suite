# 记录模板

## LEARNINGS.md

```
## [LRN-YYYYMMDD-NNN] category

**Logged**: ISO-8601
**Priority**: low | medium | high | critical
**Status**: new | fixed | verified | recurrent | archived

### Summary
一行总结

### Details
上下文、发生了什么、正确做法

### Suggested Action
具体修复（fixed → verified 需描述验证方法）

### Metadata
- Source: conversation | error | user_feedback
- Scope: project-specific | cross-project | opencode-self
- Related Files: 路径
- See Also: 关联条目
- Pattern-Key: 去重键
- Recurrence-Count: 1
```

### Pattern-Key 设计指南

选择**规范化抽象键**而非逐字原文，确保跨 session 去重有效：

| ❌ 差（原文） | ✅ 好（规范化） |
|------|------|
| `bun run test fails with TypeError: cannot read property of undefined` | `bun-test-typeerror-property` |
| `pip install时报错 connection reset by peer` | `pip-network-timeout` |
| `git push 403: unable to access repo URL` | `git-push-permission-denied` |
| `TypeError: Cannot read properties of null (reading 'x')` | `ts-null-ref-error` |

**规则**：去掉具体路径、端口、版本号，只保留错误本质。同一类错误在不同上下文出现时用相同 Pattern-Key。

### Scope 分类

每条 LEARNINGS 必须标注 Scope，决定是否计入限额、是否可归档：

| Scope | 含义 | 计入 25 条限额 | 可归档 |
|-------|------|---------------|--------|
| `project-specific` | 仅限当前项目的技术踩坑 | ✅ 是 | ✅ fixed/verified + ≥30 天 |
| `cross-project` | 多项目协作/通用纪律 | ❌ 否 | ✅ fixed/verified + ≥30 天 |
| `opencode-self` | OpenCode 自身机制改进 | ❌ 否 | ✅ fixed/verified + ≥30 天 |

判断标准：仅影响当前技术栈 → project-specific；跨项目协作纪律/通用模式 → cross-project；自省系统/扩展/模板改进 → opencode-self。

### 准入门标准

每条写入 LEARNINGS.md 的条目必须满足 **四个锚点至少一个**：

| 锚点 | 字段 | 判定条件 |
|------|------|----------|
| **来源锚点** | `source` | 非默认值（不是 `"analysis"`） |
| **文件锚点** | `relatedFiles` | 非空，指向具体文件 |
| **事件锚点** | `summary` | 引用具体命令/错误/配置（如反引号命令、error、路径） |
| **行动锚点** | `suggestedAction` | 非空，指定修复步骤 |

**被拒典型**：纯观点（"我觉得…"）、无来源无文件无事件的空泛总结。被拒后修正补充锚点即可重新提交。

### 去重与晋升规则

| 条件 | 行为 |
|------|------|
| 新事件 → Pattern-Key 不存在 | 新条目，Recurrence-Count = 1 |
| 同 Pattern-Key 再次出现 | 递增 Recurrence-Count，不另起条目 |
| Recurrence ≥ 2 或 Priority=high | 晋升。路由见下方案说明 |
| Priority=critical | 立即晋升，同时保留 LEARNINGS.md 条目 |
| Recurrence ≥ 3 | 晋升 + 触发**自动化预防**（加 lint 规则/guard/测试） |
| project-specific 超 25 条，或 Status=fixed + >30 天（任意 Scope） | 归档到 ARCHIVED_LEARNINGS.md |

同一 Pattern-Key 的条目在晋升后仍保留在 LEARNINGS.md 中，直到被归档驱逐。Priority=high/critical 或 Recurrence≥2 的条目跳过归档（无论 Scope）。
- project-specific 超 25 条时触发批量归档检查
- 任意 Scope 的 fixed/verified 条目 ≥30 天后纳入归档候选
- 归档执行 `learnings.mjs archive --all`，不自动触发

### 记忆层级管理

知识分三层管理，层级决定加载优先级和生命周期：

| 层级 | 位置 | 容量 | 加载策略 | 升降级条件 |
|------|------|------|----------|-----------|
| **HOT** | `LEARNINGS.md` | ≤25 条（project-specific） | 每次 session-start 自动加载 | 晋升条件：Recurrence≥2 或 Priority=high |
| **WARM** | `ARCHIVED_LEARNINGS.md` | 不限 | 需要时 grep 加载 | 降级条件：Status=fixed + >30 天，或 project-specific 超 25 条 |
| **COLD** | 历史归档（手动清理） | 不限 | 仅显式查询时加载 | 归档条件：降级 + 30 天无引用 |

**升降级规则：**
- 同一 Pattern-Key 出现 3 次（Recurrence-Count=3）→ 触发自动化预防（lint 规则/guard/测试）
- Priority=high/critical 或 Recurrence≥2 的条目跳过归档

**晋升路由**：根据 learning 领域将条目写入对应目标文件，而非全局写入 AGENTS.md：
- 与某 skill 相关 → 该 skill 的 SKILL.md 常见陷阱表
- 与某 agent 相关 → 该 agent 的 .md 文件
- 与某命令相关 → 该命令的 .md 文件
- 跨领域/通用 → grep AGENTS.md 确认未被覆盖，再决定是否加注

## ERRORS.md

```
## [ERR-YYYYMMDD-NNN] command_name

**Logged**: ISO-8601
**Priority**: high
**Status**: pending | resolved | wont_fix

### Summary
失败简述

### Error
实际错误

### Context
操作、参数、环境

### Suggested Fix
原因和修复

### Metadata
- Reproducible: yes | no | unknown
- Related Files: 路径
- See Also: 关联条目
- Exit-Code: 退出码（如有）
```

### ERRORS 生命周期

- ERROR 条目**不参与晋升**（不进入 AGENTS.md 踩坑表）
- 无自动归档机制；建议在 Status=resolved 或 wont_fix 后手动清理
- 可复现的 ERROR 需尽快记录 Suggested Fix，避免下次再绕路

### 跨条目关联（See Also）

当条目间存在关联时使用：

| 场景 | 示例 |
|------|------|
| ERROR 与 LEARNINGS 关联 | ERROR：`pip install` 超时 → LEARNINGS：国内网络需配置镜像源 |
| LEARNINGS 互为补充 | 一个记"为什么"，另一个记"怎么做" |
| ERROR 与 FEATURE_REQUEST 关联 | ERROR：某 API 不支持 → FEATURE：需要该能力 |

格式：`[LRN-20260605-001]` / `[ERR-20260605-001]` 直接引用 ID。

## FEATURE_REQUESTS.md

```
## [FEAT-YYYYMMDD-NNN] capability

**Logged**: ISO-8601
**Priority**: medium
**Status**: pending | implemented | declined

### Requested Capability
用户想做什么

### User Context
使用场景

### Complexity Estimate
simple | medium | complex
```

FEATURE_REQUESTS.md 为可选文件，仅在需要追踪用户功能诉求时创建。
