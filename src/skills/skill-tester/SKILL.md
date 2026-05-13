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

## 执行方式

实际测试由专门的 skill-tester agent 在独立上下文中执行，避免主会话注意力稀释：

```
task(
  subagent_type="skill-tester",
  prompt="测试 <目标 slug>"
)
```

调用后 agent 会自动输出测试计划 → 等待批准 → 执行 → 输出报告。

## 参考示例

`references/python-debug-agent/` 包含一个完整的 Agent 自动化测试实例（10 个 Python 错误用例 + 测试流程说明）。
