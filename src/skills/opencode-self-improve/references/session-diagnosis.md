# 会话诊断方法论

> 用于分析历史会话的思维链，定位 AI 行为断裂点

## 诊断流程

```
session-id → 查元信息 → 读消息流 → 打标签 → 对照约束 → 出报告
```

## 一、信号体系

### 用户纠正信号

| 信号 | 示例文本 | 严重度 |
|------|---------|:------:|
| 方向质疑 | "你在绕什么"、"你知道结构吗" | high |
| 连续纠正 | "等等，" 出现 2+ 次 | high |
| 目标重置 | "我不是这个意思"、"我是要你..." | high |
| 深度质疑 | "你究竟在绕什么"、"你到底怎么了" | high |

**识别方法：** 扫描 `part.data.text` 中用户消息，用关键词匹配。

### 工具失败信号

| 信号 | 识别方式 | 严重度 |
|------|---------|:------:|
| 超时 | tool state.output 含 "timeout" 或 status="error" | high |
| 连续失败 | 同一 tool 连续 2+ 次失败 | high |
| 放弃 | AI reasoning 含 "搞不定"/"抱歉"/"暴力尝试" | high |

### 复杂度升级信号

| 信号 | 识别方式 | 含义 |
|------|---------|------|
| 工具轮询 | 连续 4 次 tool call 使用 3+ 种不同工具 | AI 在不理解的情况下暴力尝试 |
| 方案升级 | click → write script → CDP direct → eval 的 escalating 路径 | 未验证上一方案就升级 |

**识别方法：** 滑动窗口扫描 tool sequence，4 步内工具种类 ≥3 即标记。

---

## 二、约束对照表

| 约束 | 违反信号 | 判定规则 |
|------|---------|---------|
| **全局审视** | 复杂度升级（工具轮询）/ 放弃声明 / 用户方向质疑 2+ 次 | 操作前未理解全局就动手 |
| **分步确认** | 工具连续失败未验证 / 用户连续纠正 / 同一 tool 重复尝试 | 上一步结果未确认就继续 |
| **文档参照** | 操作被已有文档/工具解决（需人工判断） | 未先读现有资源 |
| **斜杠命令** | — | 不适用 |
| **破坏确认** | 删除/覆盖/移动前未确认（需人工判断） | 不适用 |

---

## 三、诊断步骤详解

### 3.1 查元信息

```powershell
# 获取会话基本信息
sqlite3 "$env:LOCALAPPDATA\..\.local\share\opencode\opencode.db" "
  SELECT id, title, datetime(time_created/1000,'unixepoch','localtime') as t,
         agent, directory FROM session WHERE id='<session-id>'
"
```

记录：项目、agent、时间范围、消息总数。

### 3.2 读消息流

```powershell
# 获取全部消息部件，按时间排序
sqlite3 "$env:LOCALAPPDATA\..\.local\share\opencode\opencode.db" "
  SELECT p.time_created, p.data FROM part p
  WHERE p.session_id='<session-id>'
  ORDER BY p.time_created
"
```

输出包含：user text、AI text、AI reasoning（思维链）、tool calls、tool results、patches。

### 3.3 打标签

遍历消息流，按信号体系逐条打标签：

| 标签 | 来源 | 判定条件 |
|------|------|---------|
| `correction` | user text | 含方向质疑/纠正关键词 |
| `frustrated` | user text | 含深度质疑关键词 |
| `tool-failure` | tool result | timeout/error status |
| `give-up` | AI reasoning | 放弃声明 |
| `escalation` | tool sequence | 4 步内 3+ 种工具 |

### 3.4 对照约束

```js
if (escalation.length > 0) → 全局审视 违反
if (tool-failure > 0 && 未验证中间结果) → 分步确认 违反
if (user纠正 ≥ 2) → 分步确认 违反（AI 未停下确认）
if (give-up) → 全局审视 违反
```

### 3.5 根因归纳

| 表现 | 最常见根因 |
|------|----------|
| 工具轮询后放弃 | 未先理解全局（违反：全局审视） |
| 用户反复纠正，AI 继续 | 未分步确认方向（违反：分步确认） |
| 读了 AGENTS.md 但没激活 | `/session-start` 未完成第 2 步（约束复述被跳过） |
| 工具连续超时 | 路径错误但未回退（违反：分步确认） |

---

## 四、自动化脚本

`scripts/diagnose.mjs` 覆盖 3.1-3.4 步：

```bash
# 快速摘要
node scripts/diagnose.mjs --session-id "ses_xxx" --summary

# 完整报告
node scripts/diagnose.mjs --session-id "ses_xxx"

# 指定数据库路径
node scripts/diagnose.mjs --session-id "ses_xxx" --db "/path/to/opencode.db"
```

脚本输出 JSON，AI 负责解析并生成可读报告。

---

## 五、局限性

- 无法区分 AI 消息和用户消息（无 `role` 字段在 part 层面）
- 信号检测依赖关键词匹配，可能漏检或误检
- 无法判断工具调用结果的语义正确性（只检测 timeout/error）
- 破坏确认 和 文档参照 违反需人工判断
