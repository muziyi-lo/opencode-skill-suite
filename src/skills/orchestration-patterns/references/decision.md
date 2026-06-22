# orchestration-patterns 决策指南

## 模式选择

| 判断条件 | 选 |
|---------|----|
| 子任务间无数据依赖 | `parallel` |
| 子任务 B 需要 A 的输出才能开始 | `serial` |
| 两者混搭（先并发后串行） | 组合使用：先调一次 parallel，再调一次 serial |

## 变体选择

| 判断条件 | 选 |
|---------|----|
| 只需要各方独立输出，不需要互相回应 | `parallel(independent)` |
| 方案存在争议/风险高/需要暴露假设漏洞 | `parallel(adversarial)` |
| **adversarial 成本**：N 个 agent × 2 轮（输出 + 攻击），N≥3 才有对抗价值 |
| 每环节只需要一个视角 | `serial(linear)` |
| 某环节需要多角度交叉分析后再推进 | `serial(pooled)` |
| **pooled 成本**：每环节 M 个 agent × 阶段数，上限 M≤3 避免指数级膨胀 |

## 不适用场景

以下情况不要用本技能，直接让主代理处理：
- 子任务 ≤2 个且都很简单
- 子任务无法拆分为独立的、可验证的单元
- 可用现成的 skill 或命令一次性完成

## 组合使用的 artifact 桥接

先 parallel 后 serial（或反过来）时，两种模式的 artifact 格式不同：

```
parallel 输出：surviving_findings / eliminated / unresolved
serial 输入期望：forward_to_next.key_facts / open_questions / warnings

桥接规则：
- surviving_findings → forward_to_next.key_facts
- unresolved → forward_to_next.open_questions
- 组合使用时中间手工做一次字段映射
```

## 容错说明

| 风险 | 降级方式 |
|------|---------|
| 子代理返回的不是 JSON 而是自然语言 | 全文提取关键信息后填入对应字段，标注"原始输出非 JSON，已人工提取" |
| 主代理没有 `task` 权限 | 降级为手动串行调子代理（依次而非并发），在报告中标注"无 task 权限，已降级为串行" |
