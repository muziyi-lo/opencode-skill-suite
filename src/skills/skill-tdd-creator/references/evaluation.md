# 行为评估测试：SKILL.md 质量验证

用于 REFACTOR 阶段的外部循环评估。

## 评估方法论

Auto-invoke: use `Task` tool or `@mention` to delegate evaluation to the target SKILL agent, avoiding manual context switching.

### Dimensions

| Dimension | Weight | Description |
|-----------|--------|-------------|
| Structure | 30% | output has all required fields and sections |
| Semantics | 30% | description and rules accurately reflect function |
| Prompt effectiveness | 25% | given input produces expected behavior |
| Format compliance | 15% | follows spec.md format requirements |

### CRLF Handling

All evaluation data files must normalize line endings before processing:

```python
content = raw_content.replace('\r\n', '\n')
```

PowerShell equivalent:

```powershell
$content = $content -replace "`r`n", "`n"
```

## 评估流程

```
加载 SKILL.md
  ↓
准备测试用例（3-5 个样本输入）
  ↓
对每个用例：
  1. 提取 prompt_template / 核心指令
  2. 模拟执行（或调用 LLM）
  3. 断言输出结构
  4. 记录通过/失败
  ↓
计算通过率
  ↓
若通过率 < 80%：
  → 分析失败模式
  → 修改 Prompt 或 Schema
  → 回到 RED 阶段
```

## 测试用例模板

### 用例 1：基本结构生成

```yaml
输入: { "领域": "PDF处理", "功能": ["合并", "提取", "分割"] }
预期输出:
  - name: 非空字符串
  - slug: 匹配 ^[a-z0-9]+(-[a-z0-9]+)*$
  - version: 匹配 ^\d+\.\d+\.\d+$
  - description: 15-25 词，行为动词开头
  - sections: 包含 ## 何时使用、## 核心规则
```

### 用例 2：描述质量

```yaml
输入: { "领域": "Git 工作流" }
断言:
  - description 不以 "当" 开头
  - description 不以 "用于" 开头
  - description 不含关键词列表
  - description 中的每个词不是孤立关键词
```

### 用例 3：规则完整性

```yaml
输入: { "领域": "Docker 容器管理" }
断言:
  - 核心规则 ≥ 3 条
  - 每条规则以行为动词开头
  - 规则之间有逻辑顺序
  - 无冗余规则
```

## LLM 评估指南（可选）

当条件允许时，使用真实 LLM 验证质量：

```python
评估提示 = f"""
评估以下 SKILL.md 的质量。按 1-5 分评分：
- 描述是否准确且可发现
- 规则是否可操作
- 结构是否符合规范
- 是否存在模糊指令

SKILL.md:
{skill_content}
"""

response = llm.generate(评估提示)
# 记录评分和建议
```

### 评估记录模板

```
== Iteration Log - Round N ==
Change: reword rule 2 in prompt_template
Pass rate: 60% -> 80%
Failed cases:
  - Case 3: less than 3 core rules
  - Case 4: description over 25 words

LLM score: 3.2/5
Top advice: simplify rules, remove redundant rule 4

Last RED: 7/7 pass
Last GREEN: 7/7 pass
Current REFACTOR: 4/5 pass (80%) [OK]
```

## 通过率阈值

| Phase | Min Pass | Status |
|-------|----------|--------|
| RED | 0% (all fail) | [EXPECTED] |
| GREEN | 100% | [REQUIRED] |
| REFACTOR (v1) | >= 50% | [ACCEPTABLE] |
| REFACTOR (final) | >= 80% | [PASS] |
