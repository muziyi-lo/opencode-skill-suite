---
name: orchestration-patterns
slug: orchestration-patterns
version: 0.4.0
description: "主代理编排子代理的并行/串行工作模式库 — 结构化契约 + 标准化的任务/输出格式"
---

## 何时使用

主代理遇到复杂任务，需要拆分为多个子任务、由多个子代理协同时，根据子任务间的依赖关系选择编排模式。

| 触发场景 | 编排模式 | 变体 | 含义 |
|---------|---------|------|------|
| 子任务间无依赖，可独立并发执行 | `parallel` | `independent` | 并发调 N 个子代理 → 各自输出 → 主代理按契约合并 |
| 需要交叉攻击暴露盲区 | `parallel` | `adversarial` | 并发输出 → 互相批评 → 幸存者进结论 |
| 子任务有严格前后依赖，后者需前者输出 | `serial` | `linear` | 每环节 1 个 agent，1:1 传递 Handoff Artifact |
| 某环节需要多视角分析后再进入下一阶段 | `serial` | `pooled` | 每环节可以是多个 agent 并行池，N:1 聚合后传向下环节 |
| 任务需要多轮验证 + 纠偏才能达标 | `loop` | — | 范围预检 → 分解 → 执行 → 检查 → 失败则熔断检查 → 纠偏 → 重试。包裹 parallel/serial |

## 核心设计理念

详细决策指南移至 `references/decision.md`。

### 结构化契约优先

本技能的两种模式不依赖 AI 的"理解能力"来保证编排质量，而是通过明确定义的输入/输出契约：

- 每个子任务有**精确的输入 schema 和输出 schema**
- 环节间传递**结构化的 Handoff Artifact**，不是模糊的"前序结果"
- 合并有**确定的规则**（优先级排序、互斥合并、缺失标注）

### artifact 即接口

所有跨子代理的数据交换通过标准化的 JSON artifact 完成，而不是自然语言摘要。这样做有三个好处：
1. **定界** — 后序环节只消费 `forward_to_next` 字段，不会误读不该读的上下文
2. **审计** — 完整的链式记录（每个环节的 input → output）
3. **可自动化** — 如果以后需要从 prompt level 升级为代码 level，artifact 格式可以直接映射

## 使用方式

主代理识别到复杂任务后：

1. 分析任务 → 拆分为可独立执行的子任务，填写 Task Spec
2. 判断子任务间的依赖关系 → 选择 parallel 或 serial
3. 调用 `skill()` 加载本技能
4. 从 `references/<mode>.md` 中读取该模式的完整契约定义和流程
5. 按契约执行编排

## 自带 Agent

本技能内置三个子代理定义：

| Agent | 用途 | 用于 |
|-------|------|------|
| `agents/worker.md` | 泛用工作 agent，按 Task Spec 执行子任务 | parallel/serial 各阶段 |
| `agents/critic.md` | 对抗评审 agent，以指定攻击方向评审 findings | `parallel(adversarial)` 交叉攻击 |
| `agents/thinker.md` | 深度推理 agent，多源交叉验证、根因分析 | loop 的 check/onRetry 策略决策 |

安装到目标项目后，主代理在编排时通过 `task(subagent_type="worker")` 引用。

## 所需权限

本技能作为参考库，自身不消耗任何运行时权限。以下为主代理执行编排时需具备的权限：

| 权限 | 用途 | 实际消耗方 |
|------|------|-----------|
| `read` | 读取编排模式模板 | 主代理 |
| `task` | 并发/串行调子代理 | 主代理（编排执行时） |
