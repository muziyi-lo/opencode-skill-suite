# Agent 匹配决策框架

## 任务特征提取模板

```
动词:     [编码/调试/审查/探索/研究/重构/文档]
领域:     [语言/框架/工具名]
复杂度:   [单步 | 多步 | 研究 | 调试 | 测试优先]
```

## 匹配优先级

| 优先级 | 维度 | 说明 |
|--------|------|------|
| 1 | 动词 | agent description 中的核心动词是否覆盖任务动词 |
| 2 | 领域 | agent 专长的技术领域是否匹配任务领域 |
| 3 | 复杂度 | agent 设计目标是否匹配任务复杂度 |

## 典型匹配模式

### 动词维度
| 任务动词 | 说明 |
|----------|------|
| 编码、实现、添加功能 | → 匹配含"write code, implement, build feature"的 agent |
| 调试、修复、排查 | → 匹配含"debug, fix, diagnose error"的 agent |
| 审查、检查、审核 | → 匹配含"review, analyze code"的 agent |
| 研究、调研、理解 | → 匹配含"explore, research, search codebase"的 agent |
| 重构、优化 | → 匹配含"refactor, optimize"的 agent |
| 测试、TDD | → 匹配含"test, TDD, red-green-refactor"的 agent |

### 复杂度维度
| 复杂度 | 适用 agent 特征 |
|--------|----------------|
| 单步 | 通用 agent |
| 多步流程 | 描述中含"multi-step, complex task"的 agent |
| 需研究 | 描述中含"explore, search, quick finding"的 agent |
| 错误诊断 | 含"debug, diagnose, error"的 agent |
| 测试优先 | 含"TDD, test-first, red-green-refactor"的 agent |

## 示例

### 示例 1：修复 Python 解析错误
```
输入: "帮我看看这个 Python 脚本为什么报 json.decoder.JSONDecodeError"
特征: 动词=调试 领域=Python 复杂度=错误诊断
推荐代理: python-debug-playbook — 匹配错误诊断场景，专长 Python 调试
```

### 示例 2：探索代码库的 API 路由
```
输入: "这个项目里 API 路由是怎么组织的？"
特征: 动词=探索/研究 领域=Web API 复杂度=需研究
推荐代理: explore — 专为代码库快速探索设计
```

### 示例 3：为函数写单元测试
```
输入: "给 utils.py 中的 parse_config 函数写 pytest 测试"
特征: 动词=测试 领域=Python/pytest 复杂度=测试优先
推荐代理: py-tdd-agent — 强制红-绿-重构循环，保证覆盖率 ≥80%
```

### 示例 4：多步骤开发任务
```
输入: "实现用户注册功能，包括表单验证、数据库存储和邮件通知"
特征: 动词=编码 领域=Web 复杂度=多步流程
推荐代理: general — 多步骤复杂任务，需灵活执行多种操作
```
