---
name: opencode-command-manager
slug: opencode-command-manager
version: 1.4.0
description: 创建、审查和优化 OpenCode 自定义命令，支持脚本包装、参数传递和格式修复。
---

## 何时使用

用户要求创建新命令、审查现有命令质量、优化/重构命令、或将脚本包装为 OpenCode 命令时加载。

## 数据存储

操作涉及的 `.opencode/commands/<name>.md`。操作前先问用户确认。不覆盖已有文件除非用户确认。

## 核心规则

### 1. 格式详情见引用文件

命令格式、frontmatter 字段、占位符语法和示例见 `references/command-format.md`。以下规则假设已熟悉该格式。

### 2. 创建模式

确认三要素（用途/参数/shell注入/脚本路径）→ 从 `references/command-format.md` 选对应模板 → 替换占位符 → 展示确认 → 写入文件。description ≤15 字，prompt 只聚焦一件事。

### 3. 审查模式

加载 `.opencode/commands/<name>.md`，逐项检查：
- 是否存在 YAML frontmatter（缺失则报错）
- description 是否 ≤15 字
- prompt 是否只聚焦一件事
- 参数是否用 `$ARGUMENTS` 或 `$1` 而非写死
- shell 注入或文件引用是否存在错用
- frontmatter 字段是否有效
- 若命令包装外部脚本，确认脚本路径存在

### 4. 优化模式

对已有命令进行重构/修复/升级：
- **缺少 frontmatter** → 自动补全（询问 description）
- **prompt 太笼统** → 拆分为聚焦的步骤
- **参数写死** → 改为 `$ARGUMENTS` 或 `$1`/`$2`
- **脚本包装不规范** → 改用 `!`pwsh script.ps1 $ARGUMENTS`` 格式
- **命令拆分** → 一个命令做多件事时，拆为多个文件
- 优化前后 diff 展示给用户确认再写入

### 5. 安全

操作前先展示给用户确认。不注入危险 shell 命令。引用外部脚本时验证路径在项目内。

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| description 过长 | TUI 列表截断 | 限制 10-15 字 |
| prompt 太笼统 | 代理不知道具体做什么 | 明确步骤和输出格式 |
| 忘记传参 | 命令写死内容 | 用 `$ARGUMENTS` 替换变化部分 |
| 缺少 frontmatter | 文件不是合法命令 | 优化模式自动补全 |
| 脚本路径不对 | 包装了不存在的脚本 | 审查模式检查路径 |

## 相关技能

- `opencode-creator` — 创建和审查技能/agent 的设计质量
- `opencode-skill-packager` — 将技能打包为 zip

## 反馈

在项目仓库提交 Issue 或 PR。
