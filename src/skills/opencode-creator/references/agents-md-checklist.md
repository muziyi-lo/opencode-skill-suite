# AGENTS.md 审查清单

基于 opencode 官方定义（`rules.mdx`、`initialize.txt`）和 opencode 自身 AGENTS.md 参考实现。审查时逐维检查。

## 维度 1：信号密度

**依据**：`initialize.txt:3` — "Every line should answer: 'Would an agent likely miss this without help?'"

- 每行要么告诉 agent **该做什么**，要么可以删除
- 目录树 `├──` 不通过 —— 官方明确排除 "exhaustive file trees"（`initialize.txt:57`）
- 每行都能回答："agent 不看这行，会不会猜错/踩坑？" 不能 → 删

## 维度 2：类别覆盖

**依据**：`rules.mdx:20-26` — `/init` 聚焦 5 类信息

| 类别 | 检查 |
|------|------|
| 构建/检查/测试命令 | 有具体命令，非纯描述？ |
| 命令执行顺序 | 需要顺序时，写清楚了吗？ |
| 不可从文件名推断的架构 | 是 agent 读文件名猜不到的信息吗？ |
| 项目约定与坑点 | 是本项目特有的，不是通用建议？ |
| 已有指令源引用 | 有 Cursor/Copilot 规则等外部源吗？ |

## 维度 3：行为转化率

**依据**：官方示例 100% 是行为指令（`rules.mdx:36-57`），opencode 自身 AGENTS.md 也是。

- 条目是指令式（Use/Do/Must/禁止）还是描述式（X exists/supports）？
- 描述式占比 > 20% → 不合格
- 反例：`├── cli.js  CLI 入口` → 只说了存在，没说"必须用"。正例：`一切浏览器交互必须通过 node cli.js <command>`

## 维度 4：可验证性

**依据**：`initialize.txt:59` — "speculative claims or anything you could not verify"

- 每条规则都能从代码库/配置中找到证据？
- 无法验证的约束（如纯 AI 行为约束）不应出现在 AGENTS.md 中
- 搬运自其他项目的约束（如"分步确认"、"决策回溯优先"）通常不可验证

## 维度 5：特异性

**依据**：`initialize.txt:51` — "conventions that differ from language or framework defaults"

- 规则是**这个项目**特有的，还是通用软件工程建议？
- "用 TypeScript" = 通用，"这个 monorepo 用 `@my-app/core` 引用内部包" = 特定
- "不写注释" = 通用 coding style，"所有输入输出走 stderr" = 项目特定

## 维度 6：简洁性

**依据**：`initialize.txt:62` — "When in doubt, omit"

- 有无可删除的冗余章节？（如搬运来的"初始化"/"自我改进"段落在官方 AGENTS.md 中不存在）
- 有无同一条约束在不同位置重复出现？
- opencode 自身的 AGENTS.md 无目录树、无元约束、无初始化/自我改进章节

## 维度 7：无冲突

**依据**：`initialize.txt:66` — "reconcile it with the current codebase"

- 规则之间是否矛盾？（如"零外部依赖"却引用了需要 npm install 的库？）
- 规则是否与代码库当前状态不一致？（命令路径、文件名等是否过时？）
- 描述是否与 primitive 注册表中的实际参数/返回值不一致？

## 审查输出格式

```markdown
## AGENTS.md 审查报告

### 维度评分
| 维度 | 状态 | 发现 |
|------|------|------|
| 1. 信号密度 | ✅/⚠️/❌ | ... |
| 2. 类别覆盖 | ... | ... |
| 3. 行为转化率 | ... | ... |
| 4. 可验证性 | ... | ... |
| 5. 特异性 | ... | ... |
| 6. 简洁性 | ... | ... |
| 7. 无冲突 | ... | ... |

### 发现的问题
| 问题 | 严重度 | 维度 | 建议 |
| ... | ... | ... | ... |

### 摘要
```
