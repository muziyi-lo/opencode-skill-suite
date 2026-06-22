# 串行编排模式

## 链类型

| 类型 | 含义 | 适用场景 |
|------|------|---------|
| `linear` | 标准串行：每环节 1 个 agent，1:1 传递 | 依赖关系明确，每步单一输出 |
| `pooled` | 池化串行：每环节可以是多个 agent 并行，N:1 聚合后再传给下环节 | 某环节需要多视角分析后汇总再进入下一阶段 |

## 契约

### 阶段规范（Stage Spec）

```
{
  "id": "stage-1",
  "description": "...",
  "chain_type": "linear | pooled",
  "agents": [                         // linear 时长度为 1，pooled 时可大于 1
    {
      "name": "analyzer",
      "identity": "领域分析师",
      "output_constraints": [
        "每条发现 ≤3 句",
        "必须附来源"
      ]
    }
  ],
  "input_schema": {
    "from_previous": ["summary", "findings"],
    "context": "shared context"
  },
  "output_schema": {
    "summary": "string",
    "findings": "array",
    "forward_to_next": {
      "key_facts": "array",
      "open_questions": "array"
    }
  },
  "depends_on": ["stage-1"],
  "can_skip_on_failure": false,
  "timeout_minutes": 15
}
```

### Pool 聚合规则（chain_type=pooled 时）

当某个 stage 有多个 agent 并行执行时，按以下规则聚合为单一的 Handoff Artifact 再传给下一环节：

| 字段 | 聚合规则 |
|------|---------|
| `summary` | 多数一致的结论直接合并；不一致的标注分歧 |
| `findings` | 去重合并，相同 claim 保留置信度高的那个 |
| `forward_to_next.key_facts` | 所有 agent 都提到的事实 → 高置信，进入 key_facts |
| `forward_to_next.open_questions` | 至少一个 agent 标记为 unresolved → 进入 open_questions |

### 环节间传递的 Handoff Artifact

```
{
  "stage_id": "stage-1",
  "chain_type": "linear | pooled",
  "agents_count": 3,
  "status": "success | partial | failed",
  "summary": "...",
  "findings": [...],
  "artifacts": [...],
  "unresolved": ["..."],
  "forward_to_next": {
    "key_facts": ["...", "..."],
    "open_questions": ["...", "..."],
    "warnings": ["...", "..."]
  },
  "error": null
}
```

## 流程

### linear 链（已有，不变）

单 agent 逐阶段传递。

### pooled 链

#### 阶段一：建立依赖链

同 linear。

#### 阶段二：逐阶段执行（每阶段含并行池）

对每个 stage：

```
// 如果 chain_type=pooled，该阶段的多个 agent 并行执行
task(subagent_type="<agent>", prompt="[agent 1 的 prompt]")
task(subagent_type="<agent>", prompt="[agent 2 的 prompt]")
...

// 等待全部返回 → 按 pool 聚合规则合并为 Handoff Artifact
// → 传给下一阶段
```

#### 阶段三：失败处理

| 条件 | 行为 |
|------|------|
| pool 中部分 agent 失败 | 用成功 agent 的输出 + 标注缺失视角 |
| pool 中全部失败 | 等同于该 stage 失败 → 按 `can_skip_on_failure` 判定 |
| linear 和 pooled 混合失败 | 分别按各自规则处理 |
