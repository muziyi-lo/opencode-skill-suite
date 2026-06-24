# 循环编排模式（Loop）

## 何时使用

| 条件 | 说明 |
|------|------|
| 子任务需要多轮验证才能通过质量门禁 | 原型 → 审查 → 修复 → 重新审查 |
| 子任务可能连续失败，需纠偏 | SQL 写错 → 查 schema → 重写 |
| 任务存在不确定性，需要迭代逼近 | 跨文件重构、渐进式实现 |

## 设计原则

1. **每次迭代改变策略** — 失败后不原样重试，分析根因后换 agent/方法/顺序
2. **检查标准前置** — loop 启动前定义 `check.criteria`，非主观判定
3. **预检先于循环** — 进入 loop 前评估任务是否超 session 容量
4. **任务与迭代双层追踪** — 单次 `task()` 失败熔断（3 次）+ 循环级熔断同时生效

## 完整流程

```
┌─────────────────────────────────────────────┐
│ 0. 范围预检 (Scope Assertion)               │
│    估算总工作量 → 超容量则分阶段输出 → 问用户  │
└──────────┬──────────────────────────────────┘
           ↓ 通过
┌─────────────────────────────────────────────┐
│ 1. 任务分解                                 │
│    分解为有序子任务清单                       │
└──────────┬──────────────────────────────────┘
           ↓
     ╔═════ loop ═════╗
     ║                 ║
     ║  ┌──────────┐   ║
     ║  │ 2. 派发   │   ║  parallel / serial / pooled
     ║  │ 执 行    │   ║
     ║  └────┬─────┘   ║
     ║       ↓         ║
     ║  ┌──────────┐   ║
     ║  │ 3. 检查   │   ║  check.criteria
     ║  │ PASS/FAIL│   ║
     ║  └────┬─────┘   ║
     ║       │         ║
     ║  PASS │ FAIL     ║
     ║       ↓         ║
     ║    退出   ┌──────────┐
     ║    循环   │ 4. 熔断  │  circuit breaker 判定
     ║          │ 检 查    │
     ║          └────┬─────┘
     ║       ┌───────┴───────┐
     ║   未触发           触发
     ║       ↓               ↓
     ║  ┌──────────┐   ┌──────────┐
     ║  │ 5. 纠偏   │   │ 终止输出  │
     ║  │ onRetry  │   │ 用户报告  │
     ║  └────┬─────┘   └──────────┘
     ║       ↓
     ║ 回到 2. 派发执行
     ╚═════════════════╝
```

## 契约

### Loop 配置

```json
{
  "loop": {
    "maxIterations": 3,
    "scopeAssertion": true,
    "check": {
      "criteria": "所有 CRITICAL/HIGH 问题已关闭，无新增 regression",
      "agent": "skill-review | thinker | critic",
      "aggregation": "all_pass | weighted"
    },
    "output_constraints": [
      "每条结论 ≤3 句",
      "必须附来源行号"
    ],
    "onRetry": {
      "strategy": "review_feedback_driven | redesign | partial_retry",
      "behavior": "不重复同一失败操作，根据 check 结果调整 agent 类型、方法或顺序"
    },
    "taskCalls": {
      "enabled": true,
      "perIteration": ["iteration", "tasks", "check_result", "strategy_detail"]
    }
  }
}
```

### 范围预检（Scope Assertion）

进入 loop 前必须执行：

```json
{
  "scopeAssertion": {
    "totalFiles": 0,
    "estimatedTokens": 0,
    "estimatedIterations": 0,
    "fitsSession": true,
    "ifNotFit": "输出分阶段方案 → 问用户确认 → 仅执行当前阶段"
  }
}
```

| 字段 | 判定 |
|------|------|
| `fitsSession` | false 时熔断于循环外，不消耗 loop 配额 |

### 迭代记录（Iteration Record）

每次迭代结束写入 taskCalls：

```json
{
  "iteration": 1,
  "startedAt": "T+0min",
  "tasks": [
    { "taskId": "t1", "agent": "thinker", "status": "success", "durationMinutes": 2 },
    { "taskId": "t2", "agent": "worker", "status": "partial", "durationMinutes": 3 }
  ],
  "checkResult": "FAIL",
  "strategyDetail": "修复 3 个 CRITICAL 问题，不改变功能设计",
  "throughput": {
    "completedThisIter": 1,
    "remainingTotal": 4,
    "projectedTotalIters": 5
  }
}
```

### 熔断条件

| # | 条件 | 触发 | 设计依据（实验编号） |
|---|------|------|--------------------|
| 1 | 同一子任务连续失败 ≥3 次（跨迭代追踪任务 ID） | 终止循环 | 实验 2 — 防止原样重试死循环 |
| 2 | 总迭代数 ≥ maxIterations | 终止循环 | 实验 1 —— 配额耗尽保护 |
| 3 | `projectedTotalIters > maxIterations × 1.5`（iter 2+ 计算） | 终止循环 | 实验 3 — 吞吐量投影过早熔断 |
| 4 | 子 agent 状态码含 `out_of_scope` / `capacity_exceeded` | 终止循环 | 实验 3 — 子代理主动报告越界 |
| 5 | 范围预检 `fitsSession = false` | 不进入循环 | 实验 3 — 最大 token 节省 |
| 6 | 同一文件被 ≥2 次迭代修改（重复工作检测） | 暂停并报告 | 实验 3 — 防止多 agent 冲突 |

### onRetry 策略

| 策略 | 含义 | 适用 |
|------|------|------|
| `review_feedback_driven` | 根据审查反馈做增量修复，不重做设计 | 原型设计正确但实现有缺陷 |
| `redesign` | 设计方向错误，退回重做分解 | 任务分解有根本性偏差 |
| `partial_retry` | 仅重试失败子任务，已成功的不碰 | 局部失败，整体方向正确 |

## 组合模式

Loop 可包裹其他编排模式：

```json
{
  "mode": "loop",
  "inner": {
    "mode": "serial(pooled)",
    "stages": [...]
  }
}
```

| 组合 | 含义 |
|------|------|
| `loop(serial(linear))` | 串行链每轮迭代 |
| `loop(serial(pooled))` | 池化串行每轮迭代 |
| `loop(parallel(independent))` | 并行任务每轮重新检查 |
| `loop(serial → parallel)` | 先串行验证方向 → 并行执行 → 检查 → 迭代 |

## 安全约束

- 范围预检不得跳过（`scopeAssertion: false` 时应在输出中标注"未预检"）
- 熔断触发后必须输出进度报告（已做部分 + 未做部分 + 建议后续）
- 不允许 `loop(loop(loop))` 嵌套——单层 loop 已含重试，嵌套导致 token 失控
