# orchestration-patterns 决策指南

## 模式选择

| 判断条件 | 选 |
|---------|----|
| 子任务间无数据依赖 | `parallel` |
| 子任务 B 需要 A 的输出才能开始 | `serial` |
| 两者混搭（先并发后串行） | 组合使用：先调一次 parallel，再调一次 serial |
| 任务需要多轮验证才能达标，或可能连续失败需纠偏 | `loop`（包裹 parallel/serial） |

## 变体选择

| 判断条件 | 选 |
|---------|----|
| 只需要各方独立输出，不需要互相回应 | `parallel(independent)` |
| 方案存在争议/风险高/需要暴露假设漏洞 | `parallel(adversarial)` |
| **adversarial 成本**：N 个 agent × 2 轮（输出 + 攻击），N≥3 才有对抗价值 |
| 每环节只需要一个视角 | `serial(linear)` |
| 某环节需要多角度交叉分析后再推进 | `serial(pooled)` |
| **pooled 成本**：每环节 M 个 agent × 阶段数，上限 M≤3 避免指数级膨胀 |

## 子代理选择

| 任务类型 | 推荐代理 | 说明 |
|---------|---------|------|
| 文件搜索/内容检索/关键字定位 | `explore` | 适合已知文件名或模式的快速定位。**局限**：依赖 glob/grep，受 `.gitignore` 影响，可能遗漏 untracked 文件 |
| 代码库深度分析/多源交叉验证 | `thinker` | 适合需要跨文件推理、验证信息一致性的场景。**覆盖**：直接读目录，不受 git index 状态影响 |
| 按 Task Spec 执行具体实现 | `worker` | 适合代码生成/文件修改等产出型任务 |
| 对抗评审/找漏洞 | `critic` | 适合对已有 findings 做攻击方向审查 |
| 图片/UI 分析 | `vision` | 适合截图排错、UI 还原 |
 | 技能/agent 设计审查 | `skill-review` | 适合审查技能包结构完整性 |

> **注**：上表中 `explore`、`vision`、`skill-review` 不属于本技能包。它们来自 opencode 内置代理或其他已安装技能，仅在对应 agent 可用时适用。本技能自带的 agent 为 `worker`、`critic`、`thinker`。

**故障模式**：`explore` 返回"未找到"但预期应该存在时，应降级为 `thinker` 做二次确认，而非直接采信。

## 结果验证

| 模式 | 子代理返回异常信号 | 应对 |
|------|-------------------|------|
| 任意 | 返回"文件/数据不存在"但预期应有 | 换不同代理类型重跑（如 `explore` → `thinker`），交叉验证 |
| `adversarial` | 所有成员结论一致无争议 | 可能遗漏了盲区。补一个"魔鬼代言人"角色重新攻击 |
| `serial` | 某环节 output 的 `status=failed` | 评估失败是否致命。可恢复的失败 → 修复后重跑该环节；不可恢复 → 终止链并报告失败点 |
| 任意 | 子代理返回自然语言而非 JSON | 全文提取关键信息，标注"原始输出非 JSON，已人工提取"（同容错说明） |
| `loop` | 迭代检查 FAIL | 分析 check 报告的根因：方向错误 → `redesign`；细节缺陷 → `review_feedback_driven`；局部失败 → `partial_retry` |
| `loop` | 连续同一子任务失败 ≥2 次 | 切 agent 类型（如 `worker` → `explore`），而非换人做同一操作 |
| `loop` | `projectedTotalIters > maxIterations × 1.5` | 熔断终止，输出已完成部分 + 建议分阶段方案 |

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
