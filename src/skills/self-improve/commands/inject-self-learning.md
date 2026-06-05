---
description: 往项目 AGENTS.md 注入自我改进规则（触发即记 + 三级知识流转 + session 读取策略 + 子任务检索策略）
---

为目标项目 `AGENTS.md` 注入自我改进章节。如果目标项目没有 AGENTS.md，先运行 `init-here` 生成骨架再注入。

**触发方式**：用户说"注入自我改进"、"添加自我学习规则"、"装 self-improve 规则"等。`$ARGUMENTS` 可为目标项目路径（留空则使用当前工作目录）。

## Workflow

### 1. 确定目标路径
- `$ARGUMENTS` 非空 → 目标路径 = `$ARGUMENTS`（验证存在且是目录）
- `$ARGUMENTS` 为空 → 目标路径 = 当前工作目录

### 2. 检查 AGENTS.md
- 如果不存在：告知用户先运行 `init-here`，退出
- 如果存在：读取文件内容，检查是否已包含「自我改进」章节头

### 3. 注入规则

在 AGENTS.md 中找到插入点（如有「关键踩坑」章节则在其之前插入；如有「日志」章节则在之前插入；否则追加到文件末尾）。

注入内容：

```markdown
### 自我改进

#### 触发即记（不等待用户提示）

以下情况必须自动记录到 `LEARNINGS.md`，不等用户开口：

| 触发条件 | 识别方式 |
|---------|---------|
| 用户纠正 | "不对"、"应该这样"、"你错了" |
| 错误/崩溃 | MCP 报错、401/403/5xx、超时 |
| 学到新知识 | 预期不符、框架/工具怪癖、沉没成本 |
| 更好的做法 | 连续 2+ 次用非标准操作绕问题 |
| 会话结束 | "关了"、"下次"、"重启" |

#### 去重规则

写前 grep `Pattern-Key`，命中时递增 `Recurrence-Count`，不另起条目。

选择 Pattern-Key 时使用**规范化抽象键**而非逐字原文：去掉具体路径、端口、版本号，只保留错误本质。例如 `pip install 超时` → `pip-network-timeout`，而非逐字截取错误信息。

#### 三级知识流转

| 存储层 | 内容 | 自动流转规则 |
|--------|------|-------------|
| `LEARNINGS.md` | 所有新记录（活跃区，上限 ~25 条） | Recurrence≥2 或 Priority=high → 提升到踩坑表 |
| `AGENTS.md` 关键踩坑表 | 高频/高优知识点（永久可见） | 从 LEARNINGS 提升后在此常驻 |
| `ARCHIVED_LEARNINGS.md` | 超过 90 天 + Recurrence=1 的冷知识 | LEARNINGS 超过 25 条时触发归档 |

#### Session 启动读取策略

1. 读 `AGENTS.md` 关键踩坑表（全量）
2. 读 `LEARNINGS.md` 最近 5 条（最新上下文）
3. 不主动加载 `ARCHIVED_LEARNINGS.md`，需要时 grep
4. **每个子任务前**：从任务描述提取 2-3 个关键词，grep 搜索 `LEARNINGS.md` + `ERRORS.md`（每次约 200 tokens，一个 session 内 5-10 次可控）
```

### 4. 确保 LEARNINGS.md 和 ERRORS.md 存在

- `LEARNINGS.md` 不存在 → 创建空文件，写入头部 `# LEARNINGS\n`
- `ERRORS.md` 不存在 → 创建空文件，写入头部 `# ERRORS\n`
- `ARCHIVED_LEARNINGS.md` 不主动创建（需要时再生成）

### 5. 确认

告知用户：
- 注入路径：`{targetPath}/AGENTS.md`
- 已创建/确认：`LEARNINGS.md`、`ERRORS.md`
- 当前生效前提：修改 AGENTS.md 即时生效，无需重启会话
