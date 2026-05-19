# OpenCode 命令格式参考

来源：https://opencode.ai/docs/commands/

## 文件位置

| 范围 | 路径 |
|------|------|
| 全局 | `~/.config/opencode/commands/` |
| 项目 | `.opencode/commands/` |

## Frontmatter

```yaml
---
description: "TUI 中显示的简短说明"  # 必须
agent: "build"                         # 可选，指定 agent
model: "anthropic/claude-sonnet"       # 可选，覆盖模型
subtask: true                          # 可选，强制子任务模式
---
```

## Prompt 占位符

| 语法 | 说明 | 示例 |
|------|------|------|
| `$ARGUMENTS` | 所有参数 | `/component Button` → `Button` |
| `$1` | 第 1 个参数 | `/create-file config.json src` → `config.json` |
| `$2` | 第 2 个参数 | 同上 → `src` |
| `` !`cmd` `` | Shell 输出 | `` !`git log --oneline -5` `` |
| `@path` | 文件内容 | `@src/main.ts` |

## 命令示例

### 传参命令

```markdown
---
description: Create a new React component
---
Create a new React component named $ARGUMENTS with TypeScript support.
Include proper typing and basic structure.
```

### Shell 注入命令

```markdown
---
description: Analyze test coverage
---
Here are the current test results:
!`npm test`
Based on these results, suggest improvements to increase coverage.
```

### 文件引用命令

```markdown
---
description: Review a component
---
Review the component in @src/components/Button.tsx.
Check for performance issues and suggest improvements.
```

### 脚本包装命令

```markdown
---
description: Deploy skills to runtime
---
Run the deploy script from project root:
!`pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1`
```

### 带参脚本包装命令

```markdown
---
description: Run a custom script
---
Execute the script with provided arguments:
!`pwsh scripts/$1 $ARGUMENTS`
```
