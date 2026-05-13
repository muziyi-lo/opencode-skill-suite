---
name: opencode-creator
slug: opencode-creator
version: 1.2.0
description: 创建高质量技能和 agent，涵盖结构设计、内容审查、权限配置和格式规范。
---

## 设置

首次使用时阅读 `setup.md` 了解集成指南。

## 何时使用

用户想要创建或改进技能/agent 时加载。代理引导结构、审查内容、配置权限并确保质量。

## 数据存储

需要项目追踪功能时，在主目录下创建文件夹。模板见 `memory-template.md`。
代理不会自动创建文件——务必先询问用户。

## 快速参考

| 主题 | 文件 |
|------|------|
| 技能模式与描述示例 | `patterns.md` |
| Agent 格式与权限配置 | `references/agent-format.md` |
| 常见陷阱 | `references/common-traps.md` |
| 架构说明 | `references/architecture.md` |
| 设置流程 | `setup.md` |
| 追踪模板 | `memory-template.md` |

## 核心规则

### 1. SKILL.md 必须简短
目标 30-50 行，最多 80 行。每一行都必须对得起其令牌成本。

### 2. 渐进式披露
第 1 级：元数据——始终加载。第 2 级：SKILL.md 正文——触发时加载。第 3 级：辅助文件——按需加载。

### 3. 描述至关重要
一句话 15-25 词，以行为动词开头。描述能力，而非触发条件。示例见 `patterns.md`。

### 4. 必需结构
先辨别类型：skill 需元数据（name、slug、version、description）+ `## 何时使用` + `## 核心规则`（3-7 条）；agent 需 description + mode + permission。格式差异见 `references/agent-format.md`。

### 5. 辅助文件优先
内容超过 20 行或仅部分场景需要时，拆分到单独文件。在快速参考表中引用。

### 6. 无冗余
信息只存放在一处。SKILL.md 引用文件，不重复内容。

### 7. 发布前测试
以首次接触该技能的代理视角通读。每条指令是否清晰且必要？

## 相关技能

- `opencode-skill-installer` —— 安装/查询/卸载技能

## 反馈

在项目仓库提交 Issue 或 PR。
