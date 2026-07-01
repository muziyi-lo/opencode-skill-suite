---
name: opencode-self-improve
slug: opencode-self-improve
version: 3.8.2
description: "知识管理技能，session 命令驱动，含 Designer 进化管道，内建去重/分类/电路熔断/记忆层级/主动召回"
---

## 角色说明

本技能提供**知识管理最佳实践与格式规范参考**。收到本技能内容时视为**活动指令**立即执行，不反问不分析。

## 何时使用

用户说"优化自省技能"或需要查阅记录格式/Pattern-Key 设计/知识流转规则。用户表达"记住""记录下来""注意""以后注意""这个是个坑""学到了"等记录意图时。遇到与项目配置/构建/部署/工具链/踩坑经验相关的问题时主动召回

## 触发即记

发现值得记录的内容时，直接用 bash 写入，不依赖 slash 命令：

```bash
# 推荐：写入 .opencode/.tmp/ 再管道（避免 PowerShell 管道 JSON 编码损坏）
$json | Out-File -Encoding utf8 .opencode/.tmp/learning.json
Get-Content .opencode/.tmp/learning.json -Raw | node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add

# 或用 --json 参数传入简单条目（值不能含双引号）
node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add --json '{"title":"...","patternKey":"...","scope":"opencode-self","summary":"..."}'
```

必填字段：`title`（标题）、`patternKey`（去重键）、`scope`（project-specific/cross-project/opencode-self）、`summary`（一行摘要）。`relatedFiles` 用逗号分隔的字符串传多个路径，非 JSON 数组。详情与模板见 `references/templates.md`。

自动触发场景：用户纠正·出错·学到新知识·找到更优做法，以及由 self-improve-reminder plugin 自动触发。

## 如何召回

处理与项目配置/构建/部署/工具链/踩坑经验相关的问题前，先搜索相关经验：

```bash
node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<问题描述>" --brief
```

参数说明：
- `--task` 接受自然语言描述，脚本自动匹配 Pattern-Key 和全文
- `--brief` 只输出标题和摘要，避免上下文膨胀
- 去掉 `--brief` 可看完整细节

也可按 Pattern-Key 搜索：`node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "xxx" --brief`

## 核心约束

| 约束 | 规则 |
|------|------|
| **去重** | 写前 grep `Pattern-Key`，命中则递增 `Recurrence-Count`，不另起条目 |
| **Scope 分类** | 三档：project-specific·cross-project·opencode-self（见 `references/templates.md`） |
| **修复优先于新增** | 遇错时先审视已有表述是否为根因，直接改进 |
| **电路熔断** | 同一操作连续失败 3 次后必须停止、文档化、问人类 |
| **准入门** | 条目必须满足来源/文件/事件/行动四个锚点之一，否则拒绝写入 |
| **taskCalls 追踪** | 每次 `task(subagent_type=...)` 调用完成后，将 `{subagent, task, conclusion, conclusionType, timestamp}` 追加到 session-state.json 的 `taskCalls` 数组。`conclusionType` 取 `架构发现`/`验证通过`/`缺陷确认`/`决策驳回` 之一 |

## 记录格式

详见 `references/templates.md`。关键文件：`LEARNINGS.md`（纠正/洞见）、`ERRORS.md`（环境/命令失败）、`FEATURE_REQUESTS.md`（功能建议）。

## 跨项目知识吸收

用户主动要求时按 Scope 筛选导入。约束：需用户提供源路径 · 保留原 Pattern-Key · 已有跳过。详见 `references/quickref.md`。

## 所需权限

| 权限 | 用途 |
|------|------|
| `edit` | 写入 `.opencode/learnings/LEARNINGS.md` / `ERRORS.md` / `FEATURE_REQUESTS.md` |
| `read` | 读取已有记录做去重检查 |
| `bash` | 运行 learnings.mjs / maintain-learnings.mjs / session-brief.mjs |
| `grep` | 搜索 Pattern-Key 防重复 |
| `external_directory` | session-query.mjs 访问 `~/.local/share/opencode/opencode.db`（由 session-diagnose agent 调用） |

## 安全约束

禁止存储密码/API Key/Token/财务/医疗/第三方个人信息。可完整导出。沉默不推断偏好。详见 `references/quickref.md`。

## 数据存储

`.opencode/learnings/` 下：`LEARNINGS.md`·`ERRORS.md`·`FEATURE_REQUESTS.md`·`ARCHIVED_LEARNINGS.md`·`session-state.json`

## 常见陷阱

常见陷阱表已外移到 `references/common-traps.md`，收到本 SKILL.md 时按需加载。

## 技能进化

记忆系统通过 Designer 管道实现闭环进化。当 hard-case buffer 积累足够数据时（10 条未解决硬例 / 5 个 session / 连续 3 个无产出 session），自动或手动触发进化流程：

```bash
# 当前状态报告
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --report

# 收集硬例 + 生成聚类分析
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --collect

# 审查 changeset
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --review

# 审批 / 批量审批 / 应用 / 拒绝
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --approve <id>
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --approve-all medium
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --apply <id>
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --reject <id> <理由>

# 紧急回滚
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --rollback <id>

# 验证已应用的 changeset
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --verify
```

**约束**：Designer 只自动修改 declarative 文件（.json / .md），imperative 代码（.mjs / .ts）走 `code-proposal` 仅提案不写入。

**技能索引**：`references/skill-bank.json` 定义了 5 个核心技能（record/recall/audit/archive/promote）的形式化描述和进化历史。

## 配套

- **命令**: `commands/session-start.md`·`session-learn.md`·`session-end.md`·`session-design.md`
- **插件**: `plugins/self-improve-reminder.ts`（Esc 打断 + bash 失败时自动注入提醒 + recall 建议，详见 `references/self-improve-reminder-design.md`）
- **Agent**: `agents/session-diagnose.md`（`task(subagent_type=session-diagnose)`）
- **反馈**: [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) Issue / PR
