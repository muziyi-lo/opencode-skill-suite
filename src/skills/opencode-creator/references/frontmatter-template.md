# Frontmatter 模板

## Skill

```yaml
---
name: 清晰名称           # 它是什么
slug: 清晰名称           # 小写，连字符
version: 1.0.0             # 语义化版本
description: 一句话。       # 行为动词。15-25个词。
---
```

## Agent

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
  write: allow
  edit: allow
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
  external_directory: ask
---
```

> ⚠️ **安全提醒**：以上是全功能模板。只读 agent（不修改文件）应设 `write: deny` + `edit: deny` + `bash: deny`，详见 `references/agent-format.md` 只读模板。

详见 `references/agent-format.md` 权限说明。
