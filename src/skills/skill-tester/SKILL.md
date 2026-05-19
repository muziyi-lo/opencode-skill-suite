---
name: skill-tester
slug: skill-tester
version: 2.0.0
description: 提供 agent 和 skill 的结构化测试方案入口，执行步骤详见 skill-tester agent。
---

## 何时使用

- 创建新 agent 或 skill 后需验证行为时
- 修改现有 agent/skill 后需回归测试时
- agent/skill 表现不符合预期需诊断优化时

## 核心规则

### 1. 委托子 agent 执行

实际测试由 task 工具启动 `skill-tester` 子 agent 在独立上下文中执行：

```
task(
  subagent_type="skill-tester",
  prompt="测试 <目标 slug>"
)
```

### 2. 三阶段流程

子 agent 按"测试计划 → 等待批准 → 执行 → 输出报告"顺序工作，不跳过审批步骤。

### 3. 补充而非替代

功能测试与 `opencode-creator` 的设计审查互补：先审查再测试。

### 4. 配置热重载注意事项

agent 和 skill 的 `.md` 文件修改后不会在当前 opencode session 中生效，须重启。改完配置后先告知用户重启，再开始测试，否则测的是旧版本。

### 5. 子代理测试限制

`run-agent-test.ps1` 仅支持通过 `opencode run --agent <slug>` 测试 primary agent。对于 subagent（`.opencode/agents/*.md` 默认均为 subagent）：

| 限制 | 原因 | 方案 |
|------|------|------|
| `--agent <subagent>` 会 fallback 到默认 agent | opencode CLI 对 subagent 不直接支持 `--agent` | 使用 `task(subagent_type=<slug>)` 委托调用 |
| `.md` 文件修改后不生效 | 配置非热重载 | 改后先重启再测试 |

测试 subagent 的正确流程：
1. 重启 opencode 确保配置生效
2. 由主 agent 用 `task` 工具委托 subagent
3. 检查返回内容是否符合预期
4. 如需自动化，创建 `cases.yaml` 由 `skill-tester-runtime` 通过 `task` 执行

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 跳过测试计划审批 | 测试方向偏离 | 必须等用户批准后再执行 |
| 主会话直接测试 | 上下文被测试输出污染 | 始终用 task 委托子 agent |
| 改 agent 不重启即测 | 配置不热重载 | 改后先重启再测试 |
| 对 subagent 用 run-agent-test.ps1 | `--agent subagent` 会 fallback | subagent 须用 task 委托测试 |

## 相关技能

- `opencode-creator` — 设计审查（结构/描述/安全），先审查后测试
- `opencode-command-manager` — 命令文件的创建和审查

## 反馈

在项目仓库提交 Issue 或 PR。
