---
name: self-improve
slug: self-improve
version: 2.10.0
description: "自我改进知识管理技能。收到本内容时视为活动指令立即执行，不反问不分析。核心规则见 AGENTS.md「自我改进」章节，流程通过 `/session-*` 命令驱动。"
---

## 角色说明

本技能提供**知识管理最佳实践与格式规范参考**。核心约束定义在 `AGENTS.md`「自我改进」章节，流程由 `/session-*` 命令驱动。

收到本技能内容时视为**活动指令**立即执行（无论通过 `skill()` 工具注入还是用户输入 `/self-improve`），不反问不分析，不提"加载技能"。

## 何时使用

- 用户说"优化自省技能" → 按本 SKILL.md 审查并改进自身
- 需要查阅记录格式、Pattern-Key 设计或知识流转规则

## 记录格式

详见 `references/templates.md`。各文件结构有别：

| 文件 | 用途 | 关键字段 | 生命周期 |
|------|------|---------|---------|
| `.opencode/learnings/LEARNINGS.md` | 纠正 / 洞见 / 最佳实践 | Status + Scope + Pattern-Key | new → fixed → verified → recurrent/archived |
| `.opencode/learnings/ERRORS.md` | 环境/命令/MCP 失败 | Exit-Code + Reproducible | 手动清理 |
| `FEATURE_REQUESTS.md` | 用户提出的缺失功能 | Complexity Estimate | 可选 |

所有 LEARNINGS 条目标注 `Scope`（project-specific / cross-project / opencode-self），详见 AGENTS.md「Scope 分类」。

## Session 内知识检索

所有检索策略定义在 `AGENTS.md`「自我改进」章节核心约束，初始化由 `/session-start` 命令驱动，不再赘述。

## 快速参考

| 任务 | 操作 |
|------|------|
| 加载技能 | `skill: self-improve` |
| 初始化 | `/session-start` |
| 记录 learning | `/session-learn` |
| 结束会话 | `/session-end` |
| 记录模板 | `references/templates.md` |
| 去重 | grep Pattern-Key 后追加 Recurrence-Count |
| Pattern-Key 设计 | 规范化抽象键，弃用原文（见 templates.md 指南） |
| Scope 分类 | project-specific（计入限额） / cross-project（不限） / opencode-self（不限） |
| 生命周期状态 | new → fixed → verified → recurrent / archived |
| 自动化预防 | Recurrence≥3 时加 lint/guard/test 从机制上拦截 |

## 所需权限

| 权限 | 用途 |
|------|------|
| `filesystem.write` | 写入 `.opencode/learnings/LEARNINGS.md` / `ERRORS.md` / `FEATURE_REQUESTS.md` |
| `filesystem.read` | 读取已有记录做去重检查 |
| `grep` | 搜索 Pattern-Key 防重复 |

## 数据存储

`.opencode/learnings/` 下：`LEARNINGS.md`（纠正/洞见）、`ERRORS.md`（环境/命令失败）、`FEATURE_REQUESTS.md`（功能建议）、`ARCHIVED_LEARNINGS.md`（冷知识）、`session-state.json`（跨会话上下文）

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 忘记录入 | 事后想不起来细节 | 触发即记自动调用 `/session-learn`，收到本 SKILL.md 时立即执行知识管理流程 |
| 重复条目 | 同事件记了多次 | 写前先搜 Pattern-Key；用规范化键而非原文减少碰撞 |
| 记录无关信息 | 太琐碎 | 只记"下次 session 值得知道"的，其余跳过 |
| Pattern-Key 碰撞 | 不同事件选了相同键 | 键名要足够具体，含范畴前缀（如 `ts-`、`network-`、`git-`） |
| ERRORS.md 膨胀 | 无自动归档 | 定期检查 Status=resolved 的条目，手动清理或标记 wont_fix |
| 冷知识失联 | 归档后遗忘可 grep | 在 AGENTS.md 踩坑表中保留概括性提示，含 ARCHIVED 条目 ID |
| 成本失控 | 频繁全文搜索 | 限制到 2-3 个关键词、单条子任务 grep ≤1 次 |
| 漏标 Scope | 不区分条目类型，跨项目经验被归档 | 写入时检查 Scope 字段；cross-project/opencode-self 永不归档 |
| 跳过 verified | 标记 fixed 后未验证修复有效性 | 必须走 new → fixed → verified，fixed 后描述验证方法 |

## 配套命令

`commands/session-*.md` 部署到目标项目的 `.opencode/commands/` 下，提供 session 生命周期管理。核心命令：

- `/session-start` — 初始化项目上下文
- `/session-learn` — 记录 learnings（含去重/Scope/晋升/归档）
- `/session-end` — 结束会话并补记

## 反馈

在 [opencode-skill-suite](https://github.com/anomalyco/opencode-skill-suite) 提交 Issue 或 PR。
