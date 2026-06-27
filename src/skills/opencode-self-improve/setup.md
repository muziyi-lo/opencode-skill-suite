# opencode-self-improve 使用指南

## 这是什么？

opencode-self-improve 是 OpenCode 的知识管理技能。自动记录会话中的踩坑、纠正和洞见，去重归档，持续沉淀为团队知识库。

## 快速开始

安装后，在任意会话中使用：

| 命令 | 作用 |
|------|------|
| `/session-start` | 初始化当前工作区，检查上下文 |
| `/session-learn` | 手动触发记录本次会话的 learnings |
| `task(subagent_type=session-diagnose)` | 查看和分析历史会话内容、结构或断裂点 |
| `/session-end` | 结束会话，自动补记未记录的内容 |

## 常见问题

### 知识存在哪里？

`.opencode/learnings/` 目录下：
- `LEARNINGS.md` — 纠正 / 洞见 / 最佳实践
- `ERRORS.md` — 环境、命令、MCP 报错记录
- `ARCHIVED_LEARNINGS.md` — 冷知识归档

### 如何查看之前学到的内容？

直接打开 `.opencode/learnings/LEARNINGS.md`，或使用 `/session-start` 命令，它会自动加载上次的上下文。

### 记录会自动触发吗？

会。以下情况会自动调用 `/session-learn`：
- 你纠正 AI（"不对"、"应该这样"）
- 发生错误或崩溃（MCP 报错、401/403/5xx）
- 学到预期之外的新知识
- 发现更好的做法

### LEARNINGS.md 超过 25 条怎么办？

超过 25 条时，建议执行 `learnings.mjs archive --by-handled covered` 手动归档 handled=covered 的条目到 `ARCHIVED_LEARNINGS.md`。high/critical 优先级和 Recurrence≥2 的条目不会被归档。

### `session-state.json` 是做什么的？

保存跨会话上下文（最后议题、待定决策、活跃学习条目），让新会话能继承上次的工作状态。

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
