# Changelog — opencode-self-improve

## v3.3.3 (2026-06-18)

- **修复**: `session-diagnose` agent 移除冗余 `write: allow`（权限键不存在），`edit: deny` 保持不变（只读诊断）

## v3.3.2 (2026-06-18)

- **修复**: `_meta.json` 新增 `excludeFiles: ["packager.json"]`，防止运行时配置泄漏进发布包
- **修复**: `learnings.mjs` `updateSessionState` 中 `JSON.parse` 加 try-catch，session-state.json 损坏时安全跳过
- **审查**: 发布包检查新增运行时配置泄漏检测

## v3.3.1 (2026-06-18)

- **安全**: `diagnose.mjs` 修复 SQL 注入——sessionId 经 `esc()` 转义后拼接查询
- **安全**: `session-diagnose` agent `external_directory` 从 `allow` 改为 `ask`，prompt 新增安全约束段（只读诊断/外部目录确认/不执行系统命令）
- **修复**: `commands/session-start.md` 源文件同步 checkpoint 恢复步骤（与部署副本一致）
- **修复**: `session-end.md` session-state.json 模板新增 `checkpoint` 和 `lastUpdate` 字段，补全 checkpoint 持久化
- **修复**: `diagnose.mjs` 变量 `userCorrectionCount` 重命名为 `frustratedCount`（实际仅统计 frustrated 信号）
- **文档**: `SKILL.md` description 更新反映 v3.3.0 功能；精简冗余行；Scope 分类引用 `templates.md`
- **增强**: `self-improve-reminder.ts` 插件提醒追加 `/session-learn` 操作指引
- **审查**: 深度审计发现 10 项问题，全部修复。详见 [depth-audit](./learnings/notepads/self-improve-v2-v3-comparison/thinker-analysis.md)

## v3.3.0 (2026-06-18)

- **安全**: SKILL.md 新增 §安全约束 — 禁止存储密码/API Key/Token/财务/医疗/第三方个人信息，透明度要求，隐私边界
- **恢复**: `session-state.json` 新增 `checkpoint` 字段（step/completedSteps/pendingSteps）；`session-start.md` 步骤 1 改为 checkpoint 恢复优先，崩溃后可续接
- **层级**: `references/templates.md` 新增 §记忆层级管理 — HOT/WARM/COLD 三层定义、容量限制、加载策略、升降级规则
- **洞察**: 从旧版 self-improve v2.2.1 吸收 3 项 P0 设计，详见 [thinker-analysis](./learnings/notepads/self-improve-v2-v3-comparison/thinker-analysis.md)

## v3.2.3 (2026-06-18)

- **修复**: `session-start.md` 移除"启动时 skill() 加载所有技能"指令——system prompt 已有 name+description 索引，批量加载 5 个 SKILL.md 全量内容（~30KB）抵消了 session-brief 的节省。改为技能按需加载。
- **教训**: 确认 skill() 是按需加载工具，system prompt 仅含 name+description，无 SKILL.md 全量内容（[LRN-20260618-001]）

## v3.2.2 (2026-06-18)

- **修复**: `session-start.md` 脚本路径从裸名改为完整相对路径（`session-brief.mjs` → `.opencode/skills/.../session-brief.mjs`），解决 AI 从项目根搜索找不到的问题
- **诊断**: `agents/session-diagnose.md` 新增"步骤遗漏"和"读取超量"信号检测；优化建议改为结构化表格

## v3.2.1 (2026-06-18)

- **修复**: `recallByTask` Level 2 `key-match` 死代码 — Level 1 条件覆盖了 Level 2
- **修复**: `session-brief.mjs` — JSON.parse 缺 try-catch、约束提取锚点改为 `#### 核心约束`
- **描述**: frontmatter description 精简至 35 字（106→35），提及 recall 能力
- **命令**: `session-start.md` 步骤 3 增加 `skill()` 加载说明；步骤 5 增加就绪模板

## v3.2.0 (2026-06-18)

- **脚本**: `scripts/learnings.mjs` 新增 `recall` 子命令 — Pattern-Key 前缀 + 关键词 grep + CJK bigram 四层匹配，支持 `--brief` 模式（~1KB）
- **脚本**: 新增 `scripts/session-brief.mjs` — 一次性产出结构化启动简报（learnings/skills/agents/commands/constraints），输出 ~4.8KB
- **命令**: `session-start.md` 重构 — 步骤 3-6 合并为一步读简报，启动开销从 ~304KB 降至 ~5KB（-98.4%）；步骤 4 集成 `recall --brief`

## v3.1.0 (2026-06-17)

- **核心约束**: 新增"电路熔断"——连续 3 次失败后停止→文档化→问人类
- **常见陷阱**: 新增"无界重试烧 token"条目
- **参考**: 新增 `references/calibration-workflow.md`（模糊需求采访 + SPEC.md），`session-start` 第 8 步引用
- **诊断**: `agents/session-diagnose.md` 新增"上下文焦虑"信号；`references/session-diagnosis.md` 新增 §六 Compaction/Reset 决策树
- **权限**: 补齐 `bash` + `external_directory` 声明
- **描述**: 更新 frontmatter description 覆盖去重/Scope/熔断/agent/校准工作流
- **审查修复**: 同步部署副本（session-start/learn + agent），修复 session-learn PowerShell 语法错误

## v3.0.0 (2026-06-16)

- 升级: `agents/session-diagnose.md` 从独立 agent 归入 self-improve 技能
- 废止: scaffold 产出树和命令索引中移除 session-diagnose
- 命令: session-start/learn/end 全面更新

## v2.11.0 (2026-06-12)

- 脚本: `scripts/learnings.mjs` 增加 JSON 管道支持（`add --stdin`）
- 命令: session-start 增加 agents/commands 自动扫描
- 陷阱: 新增"命令步骤描述手动操作"——必须委托脚本

## v2.10.1 (2026-06-10)

- 修复: `_meta.json` description 与 SKILL.md frontmatter 同步
- 文档: 更新反馈仓库 URL（github.com → cnb.cool）

## v2.10.0 (2026-06-09)

- 技能重组: 从 `self-improve` 重命名为 `opencode-self-improve`
- 架构: `commands/session-*.md` 从 inline 模板改为独立命令文件
- 脚本: `learnings.mjs` 去重检测 + Pattern-Key 规范化
- 插件: `self-improve-reminder.ts` bash 错误提醒

## v2.9.0 (2026-06-05)

- 初始版本: 知识管理框架搭建
- 核心: 去重机制、Scope 分类、触发即记
- 命令: /session-start, /session-learn, /session-end
- 脚本: learnings.mjs 基础功能
