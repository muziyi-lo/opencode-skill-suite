---
name: skill-tdd-creator
slug: skill-tdd-creator
version: 1.1.0-beta
status: beta
author: opencode-community
homepage: https://opencode.ai/skills/skill-tdd-creator
description: 通过红-绿-重构循环和自动化验证，以TDD方式创建、测试和迭代SKILL.md技能定义。
---

## 设置

首次使用时，阅读 `setup.md` 了解前置条件和集成步骤。

## 何时使用

用户需要创建新SKILL.md、验证现有技能定义、或通过测试驱动迭代改进技能质量时触发。

## 数据存储

在当前工作目录创建 `tdd-projects/` 文件夹追踪进行中的技能项目。参考 `memory-template.md`。

## 核心规则

### 1. 遵循红-绿-重构三阶段循环

每个技能创建迭代必须经历：

```
RED   → 编写规范与测试（测试必须失败）
GREEN → 生成最小实现通过测试
REFACTOR → 运行行为评估，根据失败优化
```

禁止跳过任一阶段。测试失败时不得编写实现代码；实现通过后不得停留在 RED 阶段。

### 2. RED 阶段：先有规范，后有测试

步骤：
1. 从 `spec.md` 加载 SKILL.md 规范，明确 YAML 前置元数据字段和 Markdown 结构要求
2. 使用 `references/validation.md` 中的测试过程，编写文档测试：
   - 文件存在性校验
   - YAML frontmatter 格式校验
   - 必填字段（name、slug、version、description）检查
   - prompt_template 完整性检查
   - 必需章节（## 何时使用、## 核心规则）检查
3. 针对 `SKILL.md` 模板预定义断言集，每个断言对应一个可执行检查

### 3. GREEN 阶段：最小通过

生成或手写最小 SKILL.md，目标仅是通过 RED 阶段的所有测试：
- 内容可粗糙，prompt 可以只有 `{text}` 占位符
- 不追求质量，只追求通过率
- 每通过一个测试标记为绿色，未通过标记为红色

### 4. REFACTOR 阶段：行为评估

从 `references/evaluation.md` 加载评估流程：
1. 加载技能定义到测试框架
2. 喂入样本输入（至少 3-5 个测试用例）
3. 断言输出结构、必填字段、语义正确性
4. 若使用真实 LLM，记录每次调用的输出与预期差异
5. 根据失败结果修改 SKILL.md 的 Prompt 或 Schema
6. 重复 RED 阶段，直到行为测试通过率 >= 80%（或用户定义的阈值）

### 5. 维持增量改进

每次迭代只聚焦一个缺陷：
- 一次只修改一处 Prompt 或 Schema
- 修改后运行完整测试套件验证回归
- 记录每次迭代通过率变化

### 6. 报告测试状态

每次阶段转换后输出摘要（使用 ASCII 避免终端编码问题）：

```
=== TDD Report: [skill-name] ===
RED     : 6 tests, 6 failed  (expected all fail)
GREEN   : 6 tests, 6 passed  (minimum pass)
REFACTOR: 5 cases, 3 passed (60%)
-----------------------------------
Next: tweak prompt_template -> fix case #2, #4
```

## 架构

```
skill-tdd-creator/
├── SKILL.md              # 核心指令（本文）
├── setup.md              # 集成指南与前置条件
├── spec.md               # SKILL.md 规范与模板
├── memory-template.md    # TDD 项目追踪模板
└── references/
    ├── validation.md     # 文档测试过程与脚本
    └── evaluation.md     # 行为评估测试方法
```

## 快速参考

| 主题 | 文件 |
|------|------|
| 集成指南 | `setup.md` |
| SKILL.md 规范 | `spec.md` |
| 文档测试 | `references/validation.md` |
| 行为评估 | `references/evaluation.md` |
| 项目追踪 | `memory-template.md` |

### 7. 自动调用目标 Agent 避免上下文切换

REFACTOR 阶段通过 `@` 提及或 `Task` 工具自动委托评估给目标 agent：

```
@target-skill: evaluate current SKILL.md using evaluation.md case #3
```

或嵌入 Task 调用：

```
需要行为评估时 -> Task(description="eval skill", prompt="...") -> 委托评估
```

避免手动切换上下文，减少交互摩擦。

## 常见陷阱

| Trap | Cause | Fix |
|------|-------|-----|
| CRLF vs LF | Windows \r\n breaks regex matching `\n` | normalize first: `c.replace('\r\n', '\n')` |
| `.` not crossing lines | .NET regex default: `.` != `\n` | use `(?s)` single-line flag |
| Over-engineering in GREEN | writing quality prompt instead of minimum | write JUST enough to pass tests |
| Skipping RED for behavior eval | validating behavior before structure | stick to RED->GREEN->REFACTOR order |
| Changing too much at once | can't tell which change caused pass/fail | one change per iteration, full suite run |
| No LLM output log | can't trace failure patterns retroactively | save input-output pairs each eval |
| Chinese chars in terminal | encoding mismatch causes `????` output | use ASCII names + English report output |

## 相关技能

- `opencode-creator` — 创建高质量技能和 agent 的结构化方法
- `opencode-skill-installer` — 安装/查询/卸载已创建的技能

## 反馈

在项目仓库提交 Issue 或 PR 以提供反馈。
