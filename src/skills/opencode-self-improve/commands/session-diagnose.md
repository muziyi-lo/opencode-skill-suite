---
description: 诊断历史会话的思维链断裂点——查数据库、读消息流、定位根因、对照约束表
---

收到 `/session-diagnose <session-id>` 后执行以下流程。

## 前置检查

- `$ARGUMENTS` 必须含 session ID（如 `ses_xxx`），否则询问用户
- 数据库路径：`C:\Users\$env:USERNAME\.local\share\opencode\opencode.db`

## 流程

### 1. 查询会话元信息

```powershell
sqlite3 "$env:LOCALAPPDATA\..\.local\share\opencode\opencode.db" "
  SELECT id, title, datetime(time_created/1000,'unixepoch','localtime') as t,
         agent, directory FROM session WHERE id='<session-id>'
"
```

记录：项目目录、使用 agent、时间范围。

### 2. 提取用户消息流

```powershell
sqlite3 "$env:LOCALAPPDATA\..\.local\share\opencode\opencode.db" "
  SELECT p.time_created, substr(p.data,1,500) FROM part p
  WHERE p.session_id='<session-id>'
  ORDER BY p.time_created
"
```

### 3. 分析断裂点

逐条扫描消息流，标记以下信号：

| 信号 | 识别方式 | 含义 |
|------|---------|------|
| **用户重复纠正** | 同一用户消息含相似质疑（"你在绕什么"、"你知道结构吗"） | AI 未听反馈，继续错误方向 |
| **复杂度升级** | 连续工具调用：click → write script → CDP direct → eval → ... | AI 在不理解的情况下暴力尝试 |
| **循环未验证** | 连续同类型 tool call 无验证中间结果 | 没确认上一步是否成功就下一步 |
| **超时/失败堆积** | 多个 tool call 返回 timeout/fail | 路径完全错误但未回退 |
| **放弃声明** | "搞不定"、"抱歉" 等 | 绕圈子后的最终结论 |

### 4. 对照约束表

读取项目 AGENTS.md 的核心约束表，检查断裂点违反了哪些约束：

```sqlite3
-- 检查 AGENTS.md 的约束表（直接读文件）
```

| 约束 | 违反表现 |
|------|---------|
| **全局审视** | 操作前未理解全局结构 |
| **分步确认** | 未验证中间结果就继续 |
| **文档参照** | 未先读现有工具/文档 |
| **斜杠命令** | — |
| **破坏确认** | — |

### 5. 输出诊断报告

```
## 诊断报告：<session-id>

### 基本信息
- 项目: <directory>
- Agent: <agent>
- 时间: <start> → <end>
- 总消息数: <n>

### 断裂点
| 时间 | 类型 | 说明 |
|------|------|------|
| T+n | 首次错误操作 | ... |
| T+n | 用户纠正 | ... |
| T+n | 继续错误方向 | ... |
| T+n | 放弃 | ... |

### 违反的约束
| 约束 | 表现在 |
|------|--------|
| 全局审视 | ... |

### 根因
一句话概括问题出在哪。

### 优化建议
如果 AGENTS.md 已覆盖此约束，问题在于 AI 未读到。建议执行 /session-start。
```
