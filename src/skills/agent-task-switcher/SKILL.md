---
name: agent-task-switcher
slug: agent-task-switcher
version: 2.0.0-beta
status: beta
description: Dynamically discover available agent types from system context, analyze user tasks, and recommend the optimal agent by capability matching.
---

## 何时使用

用户描述一个任务需要选择最合适的 agent 类型时加载此技能。

## 核心规则

### 1. 动态发现可用 agent
扫描 system prompt 和 task 工具定义中的 subagent_type 参数说明，提取当前所有可用 agent 类型的名称和描述。不依赖任何硬编码列表。若未发现任何可用 agent，输出"当前环境无可用 agent"并停止。

### 2. 提取任务特征
从用户输入提取三维特征：
- **动词**：编码、调试、审查、探索、研究、重构、文档编写
- **领域**：编程语言、框架、工具名等具体领域
- **复杂度**：单步操作 / 多步流程 / 需研究调研 / 需错误诊断 / 需严格测试

### 3. 按能力描述匹配 agent
逐 agent 将其 description 与任务特征比对。采用级联匹配：先比动词维度，匹配度最高者胜出；若动词维度打平，再比领域维度；仍打平则比复杂度。不计算加权总分。

### 4. 输出推荐
格式：`推荐代理: <agent_name> — <匹配理由>`

### 5. 只建议不切换
输出推荐后即结束。由用户手动决定是否采纳。

---

详细决策框架和示例见 `references/matching-framework.md`。

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| agent 描述太泛 | 匹配结果不精确 | 要求 description 用行为动词+领域+产出 |
| 依赖硬编码列表 | 环境变化后匹配失效 | 必须动态扫描，不硬编码 |

## 反馈

在项目仓库提交 Issue 或 PR。
