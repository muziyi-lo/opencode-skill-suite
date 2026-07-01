---
description: 触发 Designer 进化管道，分析 hard-case buffer 并生成技能改进建议
---

## 触发时机

满足以下任一条件时自动触发（或用户手动 `/session-design`）：

1. **Hard-case buffer ≥ 10 条** — `session-state.json` 中 `hardCaseBuffer` 未解决条目 ≥ 10
2. **距上次运行 ≥ 5 个 session** — 即使 Buffer 未满，定期触发
3. **连续 3 个无产出 session** — `consecutiveBrokenSessions ≥ 3`，逃生舱强制触发

## 执行步骤

### 步骤 1：状态报告

```bash
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --report
```

查看当前 Buffer 状态、Skill Metrics 和 changeset 列表。

### 步骤 2：收集 + 聚类

```bash
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --collect
```

输出 JSON 聚类结果。AI 读取后分析每个 cluster 的代表案例，判断是否需要生成 changeset。

如果 Buffer 为空但需首次运行：
```bash
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --bootstrap
```

### 步骤 3：AI 分析 → 生成 changeset

AI 读取 `--collect` 输出的聚类结果，对每个 cluster：

1. 查询 skill-bank.json 中相关 skill 的 evolution 历史（避免重复建议）
2. 分析根因 → 判断建议类型：
   - `reference-update`（修改 *.md 文档）— **可自动 apply**
   - `policy-update`（修改 SKILL.md 规则）— **可自动 apply**
   - `config-update`（修改 *.json 配置）— **可自动 apply**
   - `new-skill`（新建技能）— low risk，dry-run 后可自动
   - `code-proposal`（修改 .mjs/.ts 代码）— **仅提案，不写入文件**
3. 生成 changeset JSON 写入临时文件

changeset JSON 格式：

```json
{
  "type": "reference-update",
  "description": "新增 XX 陷阱条目到 common-traps.md",
  "targetFile": ".opencode/skills/opencode-self-improve/references/common-traps.md",
  "targetSkill": "recall",
  "oldContent": "| 陷阱A | ... | ... |",
  "newContent": "| 陷阱A | ... | ... |\n| **新陷阱B** | ... | ... |",
  "coupled": false,
  "coupledReason": ""
}
```

- `targetFile` — 相对于 workspace 根目录
- `oldContent` / `newContent` — 精确匹配替换（仅 declarative 类型）
- `coupled` — 是否与另一个 changeset 共享 rollback 命运

### 步骤 4：提交 changeset

```bash
# 将 changeset JSON 写入临时文件
echo '{"type":"reference-update",...}' > .opencode/.tmp/changeset.json

# 提交
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --propose .opencode/.tmp/changeset.json
```

### 步骤 5：审批 + 应用

```bash
# 列出所有 changeset
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --review

# 审批
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --approve dc-<id>
# 或批量审批中风险
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --approve-all medium

# 应用（自动 snapshot + Level 1 语法校验）
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --apply dc-<id>

# 拒绝
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --reject dc-<id> "原因"
```

**审批规则**：
- `code-proposal` — 不写入文件，无需审批
- `reference-update` / `policy-update` / `config-update` — 中风险，可批量
- `new-skill` — 低风险，dry-run 通过后自动

### 步骤 6：验证

应用后 Designer 自动执行 Level 1 即时验证（JSON/MD 语法检查）。后续 session 中通过 `--verify` 检查 Level 2（快速信号）和 Level 3（滚动窗口比率）：

```bash
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --verify
```

**紧急回滚**：

```bash
node .opencode/skills/opencode-self-improve/scripts/designer.mjs --rollback dc-<id>
```

### 步骤 7：标记完成

在 hardCaseBuffer 中将已处理的条目标记 `resolved: true`，`designerVersion` 设为当前版本。

## 约束

- Designer **只自动修改 declarative 文件**（.json / .md）
- imperative 代码变更走 `code-proposal`，用户手动实施
- 应用前自动 snapshot，紧急回滚可即时恢复
- 同一轮 Designer 对同一文件同一函数的多条 change 需标记 `coupled: true`
