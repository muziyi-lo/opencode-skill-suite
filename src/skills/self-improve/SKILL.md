---
name: self-improve
slug: self-improve
version: 2.6.0
description: "自我改进的格式规范参考文档 + 知识管理最佳实践。触发规则已移至 AGENTS.md「自我改进」章节，不再依赖技能加载。"
---

## 角色说明

本技能已降级为**格式规范参考文档 + 知识管理最佳实践**。

**触发规则、去重机制、知识流转、session 读取策略** 已移至 `AGENTS.md` 的「自我改进」章节，由 AI 在每次 session 自动遵守，不再需要加载本技能。

## 何时使用

- 需要查阅记录格式或去重规范时加载
- 需要 Pattern-Key 设计参考时加载
- 需要了解知识流转细节时加载

## 记录格式

详见 `references/templates.md`。三个文件均使用相同元数据结构（Logged/Priority/Status/Summary/Details/Metadata）。

| 文件 | 用途 | 生命周期 |
|------|------|---------|
| `LEARNINGS.md` | 纠正 / 洞见 / 最佳实践 | 自动晋升 + 归档 |
| `ERRORS.md` | 环境/命令/MCP 失败 | 手动清理（resolved 后） |
| `FEATURE_REQUESTS.md` | 用户提出的缺失功能 | 可选，按需创建 |

## Session 内知识检索最佳实践

### 子任务前 grep（成本感知版）

每次执行子任务前，估算 grep 成本：

- 每次 `grep -iE "kw1|kw2|kw3"` 约 ~200 tokens
- 一个 session 内 5-10 次 grep 完全可控
- 超过 10 次后考虑合并搜索范围

推荐流程：
1. 从当前任务描述提取 2-3 个关键词
2. grep 搜索 `LEARNINGS.md` + `ERRORS.md`（排除 ARCHIVED）
3. 仅匹配到有效条目时查阅，否则跳过

### 冷知识检索

`ARCHIVED_LEARNINGS.md` 和 `FEATURE_REQUESTS.md` 仅在以下情况主动检索：
- 当前遇到的错误/问题与某条旧条目高度相似
- 用户明确问到"之前有没有提过……"
- 项目文档中引用了归档 ID（如 `参见 LRN-20260101-001`）

### 跨 session 知识延续

session 结束时自动执行：
1. 写入所有未记录的知识到 LEARNINGS.md / ERRORS.md
2. 确保 `Summary` 一行即可概括核心教训
3. 检查 Pattern-Key 去重（避免下次 session 记重）

下次 session 启动时按 AGENTS.md 读取策略即可加载最近 5 条 + 高优条目。

## 快速参考

| 任务 | 操作 |
|------|------|
| 加载技能 | `skill: self-improve` |
| 记录模板 | `references/templates.md` |
| 去重 | grep Pattern-Key 后追加 Recurrence-Count |
| Pattern-Key 设计 | 规范化抽象键，弃用原文（见 templates.md 指南） |
| 子任务前检索 | grep 2-3 个关键词搜索 LEARNINGS + ERRORS |

## 所需权限（保留供兼容）

| 权限 | 用途 |
|------|------|
| `filesystem.write` | 写入 LEARNINGS.md / ERRORS.md / FEATURE_REQUESTS.md |
| `filesystem.read` | 读取已有记录做去重检查 |
| `grep` | 搜索 Pattern-Key 防重复 |

## 数据存储

| 路径 | 用途 |
|------|------|
| `LEARNINGS.md` | 项目根，纠正/洞见/最佳实践 |
| `ERRORS.md` | 项目根，环境/命令/MCP 失败 |
| `FEATURE_REQUESTS.md` | 项目根，用户提议功能 |
| `ARCHIVED_LEARNINGS.md` | 冷知识，仅通过 grep 访问 |

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 忘记录入 | 事后想不起来细节 | AGENTS.md 规则已改为自动触发，无需加载技能 |
| 重复条目 | 同事件记了多次 | 写前先搜 Pattern-Key；用规范化键而非原文减少碰撞 |
| 记录无关信息 | 太琐碎 | 只记"下次 session 值得知道"的，其余跳过 |
| Pattern-Key 碰撞 | 不同事件选了相同键 | 键名要足够具体，含范畴前缀（如 `ts-`、`network-`、`git-`） |
| ERRORS.md 膨胀 | 无自动归档 | 定期检查 Status=resolved 的条目，手动清理或标记 wont_fix |
| 冷知识失联 | 归档后遗忘可 grep | 在 AGENTS.md 踩坑表中保留概括性提示，含 ARCHIVED 条目 ID |
| 成本失控 | 频繁全文搜索 | 限制到 2-3 个关键词、单条子任务 grep ≤1 次 |

## 配套命令

`commands/inject-self-learning.md` 部署到目标项目的 `.opencode/commands/inject-self-learning.md`（项目级）或 `~/.config/opencode/commands/inject-self-learning.md`（全局级）后，是为其他项目注入自我改进规则的命令。使用方式：

- 安装器部署技能时自动同步（参见配套命令部署步骤）
- 用户说"注入自我改进"等信号词即可触发
- 执行后：注入规则到 AGENTS.md + 创建 LEARNINGS.md / ERRORS.md

## 反馈

在项目仓库提交 Issue 或 PR。
