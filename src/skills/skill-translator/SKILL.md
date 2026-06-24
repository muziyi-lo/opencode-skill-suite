---
name: skill-translator
slug: skill-translator
version: 0.1.1
description: 中英互译技能，保持规则力度不变，不译代码/路径/schema。翻译后建议用 creator 审查。
---

## 何时使用

用户需要将技能文件在中文和英文之间互译时。翻译方向由用户指定或从文件名/内容语言推断。

## 不翻译的内容

| 不翻译 | 示例 |
|--------|------|
| 代码块内所有内容 | JSON schema、YAML 模板、bash 命令 |
| 文件路径 | `.opencode/skills/xxx/` |
| YAML frontmatter 字段名 | `description:`、`permission:`、`allow/deny/ask` |
| 工具名称与技术术语 | `task`、`subagent`、`skill-review`、`skill` |
| JSON 字段键名 | `"version"`、`"slug"` |
| 原有英文内容（EN→CN 时） | 文件中已为英文的部分保持原样 |

## 语气映射表

翻译规则语句时**必须使用强制词**，禁止弱化为被动式或建议语气：

| 中文 | 英文（用这个） | 禁止（力度弱） |
|------|--------------|--------------|
| 必须 / 一定 | **Must** | should / is required to |
| 禁止 / 不得 | **Must not** | should not / is prohibited |
| 一律（全部） | **Always** | — |
| 绝不 | **Never** | — |
| 自动（无需确认） | Auto-fix without confirmation | can be fixed directly |
| 不允许 | **Not allowed** | should be avoided |

## 核对声明

输出声明行确认翻译方向和范围，用户确认后再继续。

## 翻译流程

1. 读源技能全部文件（SKILL.md + core/ + references/ + agents/ + commands/）
2. 按"不翻译的内容"规则逐文件翻译
3. **语气强化** — 对照语气映射表检查每条规则，确认使用了强制词
4. 补全缺失文件（CHANGELOG.md、`excludeFiles`）
5. 修复已知陷阱：`subagent_type=` → `subagent_type="xxx"`、`excludeFiles`、description 字数
6. 输出到目标目录
7. **建议用户用 creator 审查翻译结果**

## 已知陷阱

| 陷阱 | 说明 |
|------|------|
| `subagent_type` 缺引号 | `subagent_type=skill-review` → `subagent_type="skill-review"` |
| `excludeFiles` 缺失 | `_meta.json` 必须含此字段 |
| CHANGELOG.md 缺失 | 翻译后必须创建 |
| description 字数不足 | 中文 30-50 字，英文 15-25 词 |
| 规则语气弱化 | 用语气映射表逐条检查 |

## 数据存储

翻译产物输出到用户指定的目标目录。翻译过程中不写入 `.opencode/.tmp/` 以外的临时文件。

## 相关技能

- `opencode-creator` — 翻译后审查质量
- `opencode-skill-packager` — 打包翻译后的技能
