# 并行编排模式

## 变体

| 变体 | 含义 | 适用场景 |
|------|------|---------|
| `independent` | 标准并行：各自输出 → 主代理合并 | 子任务互相独立，不需要互相回应 |
| `adversarial` | 对抗并行：各自输出 → 互相攻击 → 幸存者进结论 | 需要暴露假设漏洞、消除过设计 |

## 契约

### 任务规范（Task Spec）

```
{
  "id": "task-1",
  "description": "...",
  "agent_role": {                     // 新增：角色定义
    "name": "skeptic",                // 角色名
    "identity": "简化主义者",          // 角色身份描述
    "attack_vector": "过度工程",       // 攻击方向（adversarial 模式用）
    "output_constraints": [           // 输出约束列表（使用与项目语言一致的风格，中文项目用中文，英文项目用英文）
      "每条发现 ≤3 句",
      "禁止用推测语气",
      "每条必须附来源行号"
    ]
  },
  "input": {
    "context": "...",
    "question": "...",
    "constraints": ["...", "..."],
    "output_format": "..."
  },
  "depends_on": [],
  "timeout_minutes": 10
}
```

### 输出规范（Task Output）

```
{
  "task_id": "task-1",
  "status": "success | partial | failed",
  "summary": "...",
  "findings": [
    {
      "claim": "...",
      "source": "[file:line]",
      "confidence": "high|medium|low"
    }
  ],
  "artifacts": [...],
  "unresolved": ["...", "..."],
  "error": null
}
```

## 流程

### independent 变体

#### 阶段一：拆分 → 阶段二：并发 → 阶段三：合并（已有，不变）

### adversarial 变体

#### 阶段一：拆分

同 independent。但每个 Task Spec 的 `agent_role` 必须定义 `attack_vector`（攻击方向），确保所有成员的攻击方向覆盖全部风险维度（过度工程、遗漏边界、假设漏洞、单视角偏误）。

#### 阶段二：并发输出

同 independent。每个 agent 输出 `findings`。

#### 阶段三：交叉攻击

将所有成员的 findings 发给全体成员做一轮批评：

```
task(subagent_type="critic", prompt="
你是 {agent_role.name}（{agent_role.identity}），攻击方向：{agent_role.attack_vector}。

以下是**其他成员**的分析结果（不包括你自己的输出），请按你的攻击方向逐条评审：

[其他成员（排除自己）的 findings］
")
```

#### 阶段四：幸存者合并

一轮攻击后，如果仍有争议且需要进一步收敛，重复阶段二+三（再输出→再攻击），最多 3 轮。

| 标准 | 行为 |
|------|------|
| ✅（任意成员标记为无法反驳） | 进入结论 |
| ❌（任意成员有实质性反驳且无人辩护成功） | 排除 |
| ⚠️（有争议但无定论） | 移入 unresolved |

#### 阶段五：输出合并报告

```
{
  "variant": "adversarial",
  "status": "success | partial",
  "surviving_findings": [...],
  "eliminated_findings": [...],
  "unresolved": [...],
  "merged_summary": "..."
}
```
