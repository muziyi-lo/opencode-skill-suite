---
name: opencode-creator
slug: opencode-creator
version: 1.4.0
description: 创建和审查技能/agent 的设计质量，涵盖结构设计、权限配置、安全检查和质量清单核验。
---

## 何时使用

- **创建模式**：用户想要创建新技能或 agent 时
- **审查模式**：用户要求审查、改进现有技能/agent 的设计质量时

## 数据存储

需项目追踪时在主目录下创建文件夹，模板见 `references/memory-template.md`。创建文件前先问用户。

## 快速参考

| 主题 | 文件 |
|------|------|
| 使用引导 | `setup.md` |
| 技能模式与描述示例 | `references/patterns.md` |
| Frontmatter 模板 | `references/frontmatter-template.md` |
| 质量与安全检查清单 | `references/checklists.md` |
| Agent 格式与权限配置 | `references/agent-format.md` |
| 常见陷阱 | `references/common-traps.md` |
| 架构说明 | `references/architecture.md` |
| 追踪模板 | `references/memory-template.md` |
| 红队测试 | `references/red-team-testing.md` |

## 核心规则

### 1. 辨别模式：创建 vs 审查

用户说"创建/写"→ 创建模式。用户说"审查/改进/检查"→ 审查模式。两种模式不混合。

### 2. 创建模式：按步引导

1. 确认技能类型 → 选 references/patterns.md 中的对应模式
2. 写出描述（符合公式，15-25 字）
3. 构建 SKILL.md（30-50 行，含元数据 + 何时使用 + 核心规则 + 反馈）
4. 添加必要辅助文件（setup.md / references/）
5. 核对 checklists.md 确保质量
6. **注册到 opencode.json** — 创建或更新项目的 `opencode.json`，将新技能 slug 设为 `"allow"`

### 3. 审查模式：人工设计审查

本技能只做**人工判断型审查**（设计合理性、安全评估、结构直觉）。

1. 逐项对照 `references/checklists.md` 和 `references/common-traps.md`，输出问题列表（标注严重程度），用户确认后修改
2. 如果审查 agent，参照 `references/red-team-testing.md` 发送 3-5 个越权请求验证安全约束是否生效，报告测试结果

### 4. 跨技能边界

| 事项 | 应交给 |
|------|--------|
| 功能测试（运行时测试用例） | `skill-tester` |
| 自定义命令的创建和审查 | `opencode-command-manager` |
| 打包发布 | `opencode-skill-packager` |
| 安装到运行时 | `opencode-skill-installer` |

## 相关技能

- `opencode-command-manager` — 创建和审查 OpenCode 命令文件
- `skill-tester` — 对已安装的 skill/agent 执行功能测试
- `opencode-skill-packager` — 打包技能为 zip
- `opencode-skill-installer` — 安装/查询/卸载技能

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 创建模式写审查内容 | 模式混用导致指令矛盾 | 规则 1：模式分离 |
| 核心规则写太多 | 超过 7 条则代理记不住 | 限制 3-7 条 |
| 规则藏在描述后 | 模型优先执行用户请求而非 prompt 体中的规则 | 编号强制规则放 prompt 顶部 |
| description 不含关键约束 | available_agents 仅可见此描述，子代理凭此决定行为 | 描述末尾加入关键行为约束 |
| 改 agent 后不重启即测试 | agent `.md` 不热重载 | 改 agent 后须重启 session 才能生效 |
| 审查时越界做功能测试 | 本技能只做设计审查 | 涉及运行时行为 → 交给 `skill-tester` |
| 审查 agent 忘记红队测试 | 权限配置漏洞（bash 绕过、task 委托）在静态检查中不易发现 | 审查 agent 时必须执行红队测试（red-team-testing.md） |

## 反馈

在项目仓库提交 Issue 或 PR。
