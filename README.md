# opencode-skill-suite

自用 OpenCode 技能集。

## 理念

技能不是写完就完的，它们经历完整的生命周期，且使用中产生的经验需要被记住，顺手的技能都是慢慢成长出来的。

### 技能生命周期管理

三技能管道覆盖从创建到退役全过程：

| 阶段 | 技能 | 职能 |
|------|------|------|
| **创建** | opencode-creator | 按模板生成技能结构、编写规则、TDD 验证；审查已有技能的设计质量 |
| **打包** | opencode-skill-packager | 将技能目录打包为可分发 zip，含版本校验 |
| **部署** | opencode-skill-installer | 安装/升级/降级/卸载；版本对比、防回退、sync 模式避免共享目录残留 |

每个技能在管道中经历从"未经验证"（0.1.0）到"稳定发布"的版本演进，审查发现的问题反馈回 creator 迭代。

### 记忆持久化

`opencode-self-improve` 确保 AI 不重复踩坑：

- **LEARNINGS.md** — 结构化经验记录，Pattern-Key 去重、优先级标注、Scope 分类
- **skill-bank.json** — 5 个核心技能（record/recall/audit/archive/promote）的形式化定义与进化历史
- **session-state.json** — 活跃知识追踪 + 任务调用记录 + hardCaseBuffer（硬例积累）
- **Designer 进化管道** — `designer.mjs`：硬例收集 → 两级聚类 → changeset 审批/应用 → 三级验证 → 紧急回滚
- **learnings.mjs** — CLI：recall / add / archive / report / designer
- **归档机制** — handled=covered 条目自动移入 ARCHIVED_LEARNINGS.md

流程：`session-start`（唤醒记忆）→ 对话中主动记录 → `session-design`（消化硬例，进化技能）→ `session-end`（补记+审计+归档）。

### 确认复述

复杂或多步操作（部署、架构变更、权限敏感操作）在执行前走 `confirm` 门禁协议：

1. **AI 复述理解** — 输出心智模型（意图/隐含前提/执行顺序/边界条件/不确定点）
2. **用户确认** — "好"/"执行"/"正确" 后才执行
3. **执行反馈** — 每步标记 ✅/❌，完成后 `---` 收尾

简单单步指令和纯信息查询跳过此协议，避免频繁打断思维流。

## 技能

| 技能 | 说明 |
|------|------|
| chartkit | 从预设模板生成论文级图表 |
| doc-importer | 从网页/PDF/API 采集内容转为 markdown |
| doc-to-deck | 文档转 1920×1080 HTML 演示页 |
| doc-writer | 技术文档写作 |
| opencode-cdp | 零依赖 CDP 浏览器操控 |
| opencode-creator | 创建和审查技能/agent/AGENTS.md |
| opencode-notifications | TUI 右侧通知面板 |
| opencode-self-improve | 知识管理 + 记忆系统 |
| opencode-skill-installer | 安装/升级/降级/卸载技能 |
| opencode-skill-packager | 技能打包为 zip |
| orchestration-patterns | 主代理编排子代理工作模式库 |
| scaffold | 初始化/配置/部署项目骨架 |
| skill-translator | 中英互译 |

## 命令

| 命令 | 来源 | 说明 |
|------|------|------|
| `confirm` | 独立 | 门禁协议——用户确认前 AI 禁止执行，只输出复述 |
| `init` | 独立 | 创建或更新 AGENTS.md，含调查步骤、提取规则、写作规则 |
| `session-start` | self-improve | 初始化工作区，恢复 checkpoint |
| `session-learn` | self-improve | 记录 learning 到 LEARNINGS.md |
| `session-design` | self-improve | Designer 进化管道——收集硬例、聚类分析、生成改进建议 |
| `session-end` | self-improve | 结束会话，补记 learnings，保存状态 |
