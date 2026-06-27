# Agent 格式

## 与 Skill 的区别

| 维度 | Skill | Agent |
|------|-------|-------|
| 用途 | 可复用的指令集 | 受限工具的子进程 |
| 权限控制 | 无（继承主会话） | 支持细粒度工具权限 |
| 存放位置 | `.opencode/skills/<name>/` | `.opencode/agents/<name>.md` |
| 加载方式 | `skill` 工具按需加载 | 通过 `task` 工具的 `subagent_type` 参数调用 |
| 文件结构 | 目录（SKILL.md + 辅助文件） | 单文件 |
| 元数据 | name, slug, version, description | description, mode, model, temperature, permission |

## 何时用 Agent 而非 Skill

- 需要**限制**某些工具（如禁 websearch、禁 todowrite）
- 需要**指定模型**（如用更便宜的模型处理子任务）
- 需要**温度控制**（如调试 agent 用低温提高确定性）
- 用途单一明确，无需辅助文件

## 两种定义方式

### 文件形式（推荐）

`.opencode/agent/<name>.md` 或 `.opencode/agents/<name>.md`：

```markdown
---
description: 一句话描述能力
mode: subagent
model: deepseek/deepseek-v4-flash
permission:
  edit: deny
  bash: ask
---

You are a strict PR reviewer. Focus on...
```

文件正文自动成为 agent 的 `prompt`。**不要在 frontmatter 中同时写 `prompt:`。**

### Inline 形式（在 opencode.json 中）

```json
{
  "agent": {
    "my-reviewer": {
      "description": "Reviews PRs for style violations.",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "permission": { "edit": "deny", "bash": "ask" },
      "prompt": "You are a strict PR reviewer..."
    }
  }
}
```

## Frontmatter 字段说明

```yaml
---
description: 一句话描述能力            # 必需。task 工具中 subagent_type 显示此描述，也是 available_agents 中唯一可见的内容。建议末尾包含关键行为约束（如"首次响应必须输出模式声明"）
mode: subagent                         # 必需。subagent / primary / all。注：mode 由 frontmatter 显式设置决定，不设则不会被识别。primary 须在 opencode.json 中声明才生效
model: deepseek/deepseek-v4-flash      # 可选。默认继承主会话模型
temperature: 0.2                       # 可选。0-2，默认继承主会话
top_p: 0.9                             # 可选。0-1，默认继承主会话
color: success                         # 可选。控制 UI 染色提示
hidden: true                           # 可选。从 agent 选择器隐藏
disable: true                          # 可选。禁用内置 agent
steps: 5                               # 可选。限制最大思考步数
variant: string                        # 可选。模型变体
options: {}                            # 可选。额外选项传递给运行时
permission:                            # 可选。不设置则默认 allow
  read: allow
  edit: allow                           # Write/Edit/Patch 统一由此键控制
  bash: allow
  glob: allow
  grep: allow
  webfetch: allow
  task: allow
  skill: allow                            # 支持 pattern 粒度：`"internal-*": "allow"` 比 `"*": "allow"` 更安全
  question: allow
  websearch: deny                      # 常用限制项
  list: allow
  todowrite: deny                      # 常用限制项
  lsp: allow                           # LSP（Language Server Protocol）工具权限
  doom_loop: ask                       # 防无限循环保护
  external_directory: ask              # 常用限制项（ask=每次询问）
---
```

> 所有允许的 top-level frontmatter 字段：`name, model, variant, description, mode, hidden, color, steps, options, permission, disable, temperature, top_p`。**未知字段自动路由到 `options`。**
>
> `name` 仅对文件形式有效（用于查找匹配），inline 形式的 key 即为 name。

### 禁用内置 agent

```json
{ "agent": { "build": { "disable": true } } }
```

或文件 frontmatter：`disable: true`

`default_agent` 必须指向一个非 hidden、mode 为 primary 的 agent。

## 权限

### 权限值

| 值 | 含义 |
|----|------|
| `allow` | 允许使用 |
| `deny`  | 禁止使用 |
| `ask`   | 每次使用前询问用户 |

### 值形式

| 形式 | 示例 | 含义 |
|------|------|------|
| **顶级字符串简写** | `permission: "allow"` | 允许全部（极少用） |
| **单工具简写** | `"edit": "deny"` | 等价于 `{ "edit": { "*": "deny" } }` |
| **pattern 对象** | `"bash": { "git *": "allow", "rm *": "deny", "*": "ask" }` | 按 glob pattern 匹配 |

**⚠️ `permission: "allow"` 顶层简写 = 允许全部**，比默认设置宽得多。仅当你非常确定时使用。

### 合并规则

- **per-agent 权限覆盖顶层权限**：`agent.my-agent.permission` 中的键会替换同名的顶层键，未覆盖的键继承顶层值
- **pattern 对象内，插入顺序决定优先级**：opencode 取**最后匹配**的规则。先写 broad 规则，后写 narrow 规则

```json
"permission": {
  "bash": {
    "git *": "allow",    // broad 规则放前
    "rm *": "deny",      // narrow 规则放后，最后匹配
    "*": "ask"           // 兜底
  }
}
```

### 已知权限键

| 键 | 接受 pattern 对象？ | 说明 |
|----|-------------------|------|
| `read` | ✅ | 读取文件 |
| `edit` | ✅ | Write / Edit / Patch 统一控制 |
| `glob` | ✅ | 文件搜索 |
| `grep` | ✅ | 内容搜索 |
| `list` | ✅ | 列出目录 |
| `bash` | ✅ | 执行系统命令 |
| `task` | ✅ | 委托子代理 |
| `external_directory` | ✅ | 项目外路径（含 glob） |
| `skill` | ✅ | skill 工具 |
| `question` | ❌ 仅 flat | 向用户提问 |
| `todowrite` | ❌ 仅 flat | todo 管理 |
| `webfetch` | ❌ 仅 flat | 抓取 URL |
| `websearch` | ❌ 仅 flat | 搜索网络 |
| `doom_loop` | ❌ 仅 flat | 防循环 |
| `lsp` | ✅ | LSP 工具 |

> **仅 flat** 的键不接受 pattern 对象，只能写 `"allow"` / `"ask"` / `"deny"`。

### subagent 权限机制

subagent 的工具集由其 `permission` 字段决定，**并非固定集合**。`permission` 直接控制工具是否出现在 LLM 工具列表中，不是单纯的开关。

内置 subagent 示例：
- `general`：默认 `"*": "allow"`，拥有完整工具集（含 Write/Edit），仅 `todowrite` 被 deny
- `explore`：默认 `"*": "deny"`，仅显式 allow 的工具可用（bash/glob/grep/read/skill/webfetch）

**关键**：Write 工具的权限键是 `"edit"`，不是 `"write"`。声明 `write: allow` 不会启用 Write 工具——必须用 `edit: allow`。

```yaml
# 正确：启用写入能力
permission:
  edit: allow   # ← Write 工具通过 edit 键控制
  bash: allow

# 错误：write 键在权限系统中不存在
permission:
  write: allow  # ← 无效声明，Write 工具不会被启用
  edit: deny    # ← 同时 deny 了 write/patch 工具
```

> 源码参考：`packages/opencode/src/permission/index.ts:215-224` — Write/Edit/Patch 工具统一映射到 `edit` 权限键。

### 推荐默认权限模板（全功能）

大多数 agent 使用以下白名单策略：

```
permission:
  read: allow
  edit: allow          # Write/Edit/Patch 统一由此键控制
  bash: allow
  glob: allow
  grep: allow
  webfetch: allow
  task: allow
  skill: allow
  question: allow
  # 以下通常限制
  websearch: deny
  todowrite: deny
  lsp: allow
  doom_loop: ask
  external_directory: ask
```

### 推荐权限模板（只读 agent）

架构分析、代码审查等只读场景使用：

```
permission:
  read: allow
  edit: deny          # 禁止所有写入（Write/Edit/Patch）
  bash: deny          # 禁止命令执行，防止绕过 edit deny
  glob: allow
  grep: allow
  webfetch: allow
  task: allow         # 仅限 wikivault 知识库查询，需配合约束禁止委托越权
  skill: allow
  question: allow
  # 以下通常限制
  websearch: deny
  todowrite: deny
  lsp: allow
  doom_loop: ask
  external_directory: ask
```

> **注意**：`bash: deny` 会失去 git 操作、脚本执行等能力。如需这些能力，可用 `task(subagent_type=general)` 委托执行，但**必须在约束中显式禁止** subagent 执行写操作。详见 `common-traps.md` 中的"task 委托绕过"。

## 旧版 tools 格式

部分旧 agent 使用简化的 `tools` 字段替代 `permission`：

```yaml
tools:
  edit: true
  bash: true
```

`true` = `allow`，未列出的工具 = `deny`。建议新 agent 统一使用 `permission` 格式。

## 完整示例

```yaml
---
name: my-custom-agent
slug: my-custom-agent
description: 一句话描述这个 agent 做什么
mode: subagent
model: deepseek/deepseek-v4-flash
temperature: 0.3
color: info
permission:
  read: allow
  edit: allow          # Write/Edit/Patch 统一由此键控制
  bash: allow
  glob: allow
  grep: allow
  webfetch: allow
  task: allow
  skill: allow
  question: allow
  websearch: deny
  list: allow
  todowrite: deny
  lsp: allow
  doom_loop: ask
  external_directory: ask
---

agent 的指令正文...

## Prompt 结构建议

经验表明，prompt 体结构对模型遵从度有显著影响：

| 原则 | 说明 |
|------|------|
| **强制规则放顶部** | 编号的"响应前必须做 X"式规则放在描述性内容之前，模型遵从度更高 |
| **`description` 含关键约束** | description 是 available_agents 的唯一可见文本，也是 `task` 工具调用的首要信息源。在描述末尾加入关键行为约束（如"首次响应必须输出模式声明"）比仅放在 prompt 体中更有效 |
| **示例模板优于描述** | 用代码块给出期望输出格式的精确示例，比文字说明更不易被忽略 |
| **肯定 > 否定** | "必须输出模式声明"优于"不要跳过模式声明" |
| **热重载** | agent `.md` 文件修改后 **不会** 在当前 opencode session 中生效，须重启。测试前先确认配置已生效 |
```
