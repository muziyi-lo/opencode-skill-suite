---
name: opencode-self-improve
slug: opencode-self-improve
version: 3.3.3
description: "知识管理技能，session 命令驱动，内建去重/分类/电路熔断/记忆层级，含安全约束/checkpoint 恢复/AI 主动召回"
---

## 角色说明

本技能提供**知识管理最佳实践与格式规范参考**，涵盖去重、Scope 分类、修复优先、触发即记等规则。流程由 `/session-*` 命令驱动。

收到本技能内容时视为**活动指令**立即执行（无论通过 `skill()` 工具注入还是用户输入 `/self-improve`），不反问不分析，不提"加载技能"。

## 何时使用

- 用户说"优化自省技能" → 按本 SKILL.md 审查并改进自身
- 需要查阅记录格式、Pattern-Key 设计或知识流转规则

## 触发即记

以下情况自动调用 `/session-learn`，不等用户开口：

| 触发条件 | 识别方式 |
|---------|---------|
| 用户纠正 | "不对"、"应该这样"、"你错了" |
| 错误/崩溃 | MCP 报错、401/403/5xx、超时 |
| 学到新知识 | 预期不符、框架/工具怪癖、沉没成本 |
| 更好的做法 | 连续 2+ 次用非标准操作绕问题 |
| 会话结束 | `/session-end` 中自动触发 |

## 核心约束

| 约束 | 规则 |
|------|------|
| **去重** | 写前 grep `Pattern-Key`，命中则递增 `Recurrence-Count`，不另起条目。使用**规范化抽象键**（去掉具体路径/端口/版本号，只保留错误本质） |
| **Scope 分类** | 三档（见 `references/templates.md` §Scope 分类）：project-specific（计入限额，可归档）· cross-project（不限，永不归档）· opencode-self（不限，永不归档） |
| **修复优先于新增** | 遇错时先审视已有表述是否为根因，直接改进 |
| **电路熔断** | 同一操作连续失败 3 次后必须停止、文档化失败序列、问人类。禁止无界重试烧 token |


## 记录格式

详见 `references/templates.md`。各文件结构有别：

| 文件 | 用途 | 关键字段 | 生命周期 |
|------|------|---------|---------|
| `.opencode/learnings/LEARNINGS.md` | 纠正 / 洞见 / 最佳实践 | Status + Scope + Pattern-Key | new → fixed → verified → recurrent/archived |
| `.opencode/learnings/ERRORS.md` | 环境/命令/MCP 失败 | Exit-Code + Reproducible | 手动清理 |
| `FEATURE_REQUESTS.md` | 用户提出的缺失功能 | Complexity Estimate | 可选 |

所有 LEARNINGS 条目标注 `Scope`，详见 `references/templates.md` §Scope 分类。

Session 内知识检索由 `/session-start` 命令驱动，规则见本 SKILL.md §核心约束。

## 跨项目知识吸收

用户主动要求导入时执行（不自动同步）：
- **批量导入**："把 [项目] 的 cross-project 知识导过来" → 读取源项目 LEARNINGS.md，筛选 `Scope=cross-project` 条目写入
- **指定导入**："把 [项目] 关于 [主题] 的知识搬过来" → 按标题/Pattern-Key/摘要匹配，确认后写入

约束：需用户提供源路径（跨目录需授权）· 保留原 Pattern-Key/Recurrence-Count · 已有 Pattern-Key 跳过

快速参考见 `references/quickref.md`。

## 所需权限

| 权限 | 用途 |
|------|------|
| `write` | 写入 `.opencode/learnings/LEARNINGS.md` / `ERRORS.md` / `FEATURE_REQUESTS.md` |
| `read` | 读取已有记录做去重检查 |
| `bash` | 运行 learnings.mjs / diagnose.mjs / maintain-learnings.mjs |
| `grep` | 搜索 Pattern-Key 防重复 |
| `external_directory` | diagnose.mjs 访问 `~/.local/share/opencode/opencode.db` |

## 安全约束

### 禁止存储
密码、API Key、Token、财务信息、医疗信息、第三方个人身份信息

### 透明度要求
- "记住了什么" → 可完整导出
- 每条 Learning 标注来源和时间
- "忘记 X" → 从所有层级删除（确认后执行）

### 隐私边界
- 沉默不推断偏好
- 假设讨论/单次指令不触发记录
- 第三方偏好不记录

## 数据存储

`.opencode/learnings/` 下：`LEARNINGS.md`（纠正/洞见）、`ERRORS.md`（环境/命令失败）、`FEATURE_REQUESTS.md`（功能建议）、`ARCHIVED_LEARNINGS.md`（冷知识）、`session-state.json`（跨会话上下文 + checkpoint 恢复）

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 忘记录入 | 事后想不起来细节 | 触发即记自动调用 `/session-learn`，收到本 SKILL.md 时立即执行知识管理流程 |
| 重复条目 | 同事件记了多次 | 写前先搜 Pattern-Key；用规范化键而非原文减少碰撞 |
| 记录无关信息 | 太琐碎 | 只记"下次 session 值得知道"的，其余跳过 |
| Pattern-Key 碰撞 | 不同事件选了相同键 | 键名要足够具体，含范畴前缀（如 `ts-`、`network-`、`git-`） |
| ERRORS.md 膨胀 | 无自动归档 | 定期检查 Status=resolved 的条目，手动清理或标记 wont_fix |
| 冷知识失联 | 归档后遗忘可 grep | 在本 SKILL.md 常见陷阱中保留概括性提示，含 ARCHIVED 条目 ID |
| 成本失控 | 频繁全文搜索 | 限制到 2-3 个关键词、单条子任务 grep ≤1 次 |
| 漏标 Scope | 不区分条目类型，跨项目经验被归档 | 写入时检查 Scope 字段；cross-project/opencode-self 永不归档 |
| 跳过 verified | 标记 fixed 后未验证修复有效性 | 必须走 new → fixed → verified，fixed 后描述验证方法 |
| **以记录替代修复** | 用户说"修复 X"时直接记录 learning 而非修源码 | 先修源码/配置，再（可选）记录 learning，不可用记录替代修复 |
| **命令步骤描述手动操作** | session-learn 列出 5 步手动流程，但 learnings.mjs add 脚本已全覆盖 | 命令应改为准备 JSON → pipe 给脚本 → 解析报告 → 执行晋升/归档 |
| **命令/agent 文件不同步** | skill 源文件（`commands/`、`agents/`）已修改但 `.opencode/commands/`、`.opencode/agents/` 部署副本未更新，审查时误判为"高严重度问题"实为副本滞后 | 修改源文件后立即同步部署副本（`cpSync`）；考虑由 installer 或 validate 脚本自动检测差异 |
| **无界重试烧 token** | 同一操作反复失败后不停止，继续重试消耗大量 token | 遵循电路熔断约束：连续 3 次失败后停止，文档化，问人类。熔断后自动触发 `/session-learn` 记录失败序列 |
| **误以为 skill() 在 system prompt 中注入全量内容** | session-start 优化时声称节省 91KB 技能加载，但 system prompt 仅含 name+description 索引，91KB 从未进入上下文 | 查阅 `packages/core/src/tool/skill.ts` 和 `packages/opencode/src/session/system.ts` 确认注入范围，不假设加载机制 |
| **session-start 中批量 skill() 加载是反优化** | 在 session-start 步骤 3 加「调用 skill() 加载所有技能」指令，导致 5 个全量 SKILL.md（~30KB）进上下文，抵消了 session-brief 的节省 | 启动时只读元数据目录，技能按需加载——AI 需要时自会调用 skill() |

## 配套命令

`commands/session-*.md` 部署到目标项目的 `.opencode/commands/` 下，提供 session 生命周期管理。核心命令：

- `/session-start` — 初始化项目上下文
- `/session-learn` — 记录 learnings（含去重/Scope/晋升/归档）
- `/session-end` — 结束会话并补记

## 配套插件

`plugins/self-improve-reminder.ts` 部署到目标项目的 `.opencode/plugins/` 下。通过 `tool.execute.after` hook 在 bash 命令失败时自动追加提醒，引导记录学习。安装时由 `opencode-skill-installer` 自动部署。

## 配套 Agent

`agents/session-diagnose.md` 部署到目标项目的 `.opencode/agents/` 下，通过 `task(subagent_type=session-diagnose)` 调用。源文件在技能目录内，workspace 级是部署副本。

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
