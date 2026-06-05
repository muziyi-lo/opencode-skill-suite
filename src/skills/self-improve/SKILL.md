---
name: self-improve
slug: self-improve
version: 2.8.0
description: "自我改进知识管理技能。收到本内容时视为活动指令立即执行，不反问不分析。核心规则见 AGENTS.md「自我改进」章节，随 session 自动生效。"
---

## 角色说明

本技能提供**知识管理最佳实践与格式规范参考**。

**触发规则、去重机制、知识流转、session 读取策略** 定义在 `AGENTS.md` 的「自我改进」章节，由 AI 在每次 session 自动遵守。

AI 通过以下任一途径收到本技能内容时，应将其视为**活动指令**立即执行：
- 任务匹配 → AI 调用 `skill({name: "self-improve"})` → 系统注入本 SKILL.md
- 用户输入 `/self-improve` 斜杠命令 → 本 SKILL.md 全文作为用户消息发送

无论哪种路径，AI 应：立即执行知识管理流程、不反问分析、不提"加载技能"这类误导性描述。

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

## Session 内知识检索

所有检索策略（子任务前 grep、冷知识检索、跨 session 延续）定义在 `AGENTS.md` → **自我改进 → Session 启动读取策略**，不再赘述。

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
| 忘记录入 | 事后想不起来细节 | 触发即记规则在 AGENTS.md 中自动生效，收到本 SKILL.md 时立即执行知识管理流程 |
| 重复条目 | 同事件记了多次 | 写前先搜 Pattern-Key；用规范化键而非原文减少碰撞 |
| 记录无关信息 | 太琐碎 | 只记"下次 session 值得知道"的，其余跳过 |
| Pattern-Key 碰撞 | 不同事件选了相同键 | 键名要足够具体，含范畴前缀（如 `ts-`、`network-`、`git-`） |
| ERRORS.md 膨胀 | 无自动归档 | 定期检查 Status=resolved 的条目，手动清理或标记 wont_fix |
| 冷知识失联 | 归档后遗忘可 grep | 在 AGENTS.md 踩坑表中保留概括性提示，含 ARCHIVED 条目 ID |
| 成本失控 | 频繁全文搜索 | 限制到 2-3 个关键词、单条子任务 grep ≤1 次 |
| 绕过文档 | AI 收到参考文档后不逐行参照，凭自己知识生成代码 | write 前必须回头对比文档；无法复现目标效果时优先排查是否未参照文档 |

## 文档参照流程

当任务涉及"根据文档创建/实现某个效果"时，按以下步骤执行：

1. **读** — `read` 完整阅读文档全文，不跳过
2. **析** — 提取关键参数（颜色、坐标、滤镜值、算法名），显式记录
3. **写** — 逐行参照文档的对应部分写代码，不从记忆生成
4. **校** — 写完后回头对比文档，确认参数和结构一致

复杂领域（SVG 滤镜、WebGL shader、Canvas 绘制管线）必须从文档逐字复制参数，不可凭记忆重写。

## 配套命令

`commands/inject-self-learning.md` 部署到目标项目的 `.opencode/commands/inject-self-learning.md`（项目级）或 `~/.config/opencode/commands/inject-self-learning.md`（全局级）后，是为其他项目注入自我改进规则的命令。使用方式：

- 安装器部署技能时自动同步（参见配套命令部署步骤）
- 用户说"注入自我改进"等信号词即可触发
- 执行后：注入规则到 AGENTS.md + 创建 LEARNINGS.md / ERRORS.md

## 反馈

在项目仓库提交 Issue 或 PR。
