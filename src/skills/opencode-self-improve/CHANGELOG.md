# Changelog — opencode-self-improve

## v3.8.3 (2026-07-07)

审查修复（skill-review agent），7 项全部修复：

- **HIGH**: `designer.mjs --apply` 新增路径白名单，阻止越界写入（仅允许 `.opencode/skills/` `.opencode/commands/` `.opencode/agents/` `.opencode/learnings/` `AGENTS.md` `.opencode/opencode.json` `.opencode/opencode.jsonc`）
- **HIGH**: 同步 `session-end.md` 部署副本（补全 pendingDecisions 判定规则、activeLearnings 合并逻辑）
- **MEDIUM**: `learnings.mjs scan` 移除不存在的 `references/checklists.md` 硬编码引用
- **MEDIUM**: `self-improve-reminder.ts` 注入文本追加 `<!-- inserted by self-improve-reminder -->` 审计标记
- **MEDIUM**: `self-improve-reminder.ts` writeSessionState 增加文件锁（与 designer.mjs 共用 session-state.lock）
- **MEDIUM**: SKILL.md description 精简至 46 字（≤50 字规范）
- **LOW**: `session-query.mjs` 回退模式 JSON parse 失败时输出错误日志

## v3.8.2 (2026-07-01)

- **增强**: `designer.mjs --collect` 新增 `--limit` 参数，突破硬编码 20 条上限
- **运行**: Designer 首次完整运行 — 82 条 hardCaseBuffer 全量消化（46 聚类分析），Buffer 清零

## v3.8.1 (2026-07-01)

深度审查修复（skill-review agent），11 项 HIGH+CRITICAL 全部修复：

- **CRITICAL**: SKILL.md frontmatter 版本 3.7.6→3.8.0（installer 升级判断修复）
- **CRITICAL**: `designer.mjs --propose` help 文本 stdin→文件路径
- **HIGH**: `listChangesets()` JSON 损坏逐文件 try-catch 防全量崩溃
- **HIGH**: `acquireLock()` spin-wait→sleepSync（Atomics/Bun 双兼容）
- **HIGH**: `applyOne()` oldContent 多匹配检查 + 唯一性验证
- **HIGH**: `learnings.mjs delete` 搜索 ARCHIVED_LEARNINGS.md 提示用户
- **HIGH**: 新增 `.opencode/commands/session-design.md` 部署副本
- **HIGH**: 同步 `session-learn.md` 部署副本
- **HIGH**: SKILL.md description 含 Designer + 配套节补全 session-design
- **HIGH**: `quickref.md` 新增 `/session-design` 条目

## v3.8.0 (2026-07-01)

- **重大新增**: Designer 进化管道 — `scripts/designer.mjs`（693 行），支持 hard-case 收集 / 两级聚类 / changeset 管理 / 审批 / 三级验证 / per-change rollback
- **新增**: `references/skill-bank.json` — 5 个核心技能（record/recall/audit/archive/promote）的形式化定义与 evolution 历史
- **新增**: `commands/session-design.md` — `/session-design` 斜杠命令，7 步完整 Designer 工作流
- **扩展**: `session-state.json` 新增 `hardCaseBuffer` / `skillMetrics` / `designerRuns` / `bootstrapped` / `consecutiveBrokenSessions`
- **增强**: `SKILL.md` 新增「技能进化」节，含完整命令参考和约束说明
- **增强**: `self-improve-reminder.ts` — Esc 打断三级置信度分级（0.3/0.6/0.9）、工具调用追踪、hard-case 临时文件写入
- **增强**: `learnings.mjs` — 新增 `designer` 子命令入口（委托到 designer.mjs）
- **增强**: `learnings.mjs report` — 输出 skill-bank.json 版本信息
- **增强**: `maintain-learnings.mjs` — 新增 skill-bank 一致性校验（WARN 不阻断 / ERROR 阻断）
- **增强**: `references/common-traps.md` — 新增 6 条 Designer 相关陷阱
- **约束**: Designer 只自动修改 declarative 文件（.json/.md），imperative 代码走 code-proposal 仅提案

## v3.7.6 (2026-06-27)

- **清理**: `session-state.json` 移除 `checkpoint` 和 `unfinishedTasks` 字段——设计冗余，与 `pendingDecisions` 重叠，三年从未被实际使用
- **优化**: `commands/session-start.md` 输出从 ASCII 边框改为 markdown 列表，节省启动 tokens
- **修复**: `commands/session-end.md`·`session-learn.md` 部署副本 `--all` 旧归档方式 → `--by-handled covered`（源文件已更新但副本未同步）
- **修复**: `references/templates.md`·`setup.md` 归档说明同步为 `--by-handled covered`
- **修复**: `scripts/learnings.mjs` `--help` 残留 `--all` 文本 → `--by-handled`
- **修复**: `references/session-diagnosis.md` 状态模板补全 `activeLearnings` + `taskCalls` 字段
- **同步**: `.opencode/commands/session-start.md` 部署副本补全"记忆召回"独立语句

## v3.7.5 (2026-06-25)

- **增强**: `SKILL.md`「何时使用」拓宽 — 遇到与项目配置/构建/部署/工具链/踩坑经验相关的问题时主动召回
- **新增**: `SKILL.md`「如何召回」节 — 说明 `learnings.mjs recall --task` 用法（`--task`/`--brief`/`--pattern-key`），填补"记忆系统存在但 AI 不知如何召回"的缺口

## v3.7.4 (2026-06-25)

- **同步**: `commands/session-start.md` 部署副本 → 源文件（AGENTS.md 瘦身后简化为 2 步，之前仅改了部署副本未同步回源）
- **同步**: `commands/session-end.md` 源文件 → 部署副本（v3.7.1 checkpoint 保留修复未同步到部署副本）
- **修复**: `SKILL.md` 引用断裂 — "AGENTS.md'主动记录'约束"已不存在，改为"self-improve-reminder plugin 自动触发"
- **修复**: `lib/coverage.mjs` 硬编码 7 个技能路径 → 动态扫描 `.opencode/skills/*/SKILL.md`，新增技能自动纳入
- **修复**: `session-query.mjs` SQL 注入风险 — 字符串拼接改为参数化查询（`@sid` 绑定），回退模式从 `{raw: l}` 改为 `.mode json` 保持解析一致性
- **精简**: SKILL.md + `_meta.json` description 从 67 字降至 43 字（去掉`安全约束/checkpoint 恢复`）

## v3.7.3 (2026-06-24)

- **修复**: `learnings.mjs` stdin JSON 解析失败时输出实际输入前 200 字符预览，不再只抛 parser message
- **修复**: `learnings.mjs` `relatedFiles` 同时接受 JSON 数组和逗号分隔字符串（之前传数组报 `trim is not a function`）
- **修复**: `learnings.mjs` `--help` relatedFiles 字段说明从"相关文件路径"改为明确写"逗号分隔字符串，非 JSON 数组"
- **增强**: `SKILL.md`「触发即记」写入示例从直接 stdin 管道改为先写 `.opencode/.tmp/` 再管道 + 新增 `--json` 备用方式，避免 PowerShell 管道损坏 JSON
- **增强**: `agents/session-diagnose.md` description 触发条件从仅限"断裂点诊断"拓宽为"一般会话查看 + 断裂点诊断"，解决 AI 收到 session ID 时不走子代理的问题
- **同步**: `.opencode/agents/session-diagnose.md` 同步更新（技能源副本与 workspace 注册副本一致）
- **文档**: `setup.md`·`references/quickref.md` session-diagnose 用途说明同步更新

## v3.7.2 (2026-06-24)

- **修复**: `learnings.mjs` `assessAdmissibility()` 锚点正则缺 `i` 标志 + 中文错误词 — `error` 不匹配 `TypeError`/`Error`，`错误`/`异常` 未覆盖。导致 `summary` 含函数名（如 `session.send()`）和中文错误描述的高质量条目被误拒。加 `i` 标志 + 新增 `错误|异常`

## v3.7.1 (2026-06-24)

- **修正**: `commands/session-end.md` checkpoint 硬编码 `null` → 改为保留现有 checkpoint，仅在用户明确要求"清除 checkpoint"时才置 null。避免会话中途设的 checkpoint 被 session-end 覆盖丢失

## v3.7.0 (2026-06-23)

- **增强**: `SKILL.md`「何时使用」拓宽触发面 — 新增"记住/记录下来/注意/以后注意/这个是个坑/学到了"等日常记录意图
- **修复**: `SKILL.md`「触发即记」内联调用路径和 JSON 格式 — AI 可直接用 `node .opencode/skills/opencode-self-improve/scripts/learnings.mjs add` 经 stdin 写入，不依赖 slash 命令
- **架构**: `AGENTS.md` 核心约束新增「主动记录」+ 补全脚本路径 — 系统级规则确保 AI 在对话中主动写入，不依赖技能加载
- **教训**: [LRN-20260623-001] 单一问题串联暴露多个技能的审查缺口 — 核心行为应下沉为系统约束而非锁在窄触发技能内部

## v3.6.1 (2026-06-22)

**taskCalls 追踪** — session-end 升级为按 task() 结论逐条校验 knowledge coverage：

- **新增**: `session-end.md` 步骤1改为遍历 `taskCalls`，按 `conclusionType`（架构发现/验证通过/缺陷确认/决策驳回）决定是否必须被 learning 覆盖
- **新增**: `session-state.json` 模板新增 `taskCalls` 数组字段，上限 100 条 FIFO
- **新增**: `SKILL.md` 核心约束表新增「taskCalls 追踪」行

## v3.6.0 (2026-06-20)

**准入门校验** — 狭窄元领域边界原则落地，拒绝无锚点模糊条目写入 LEARNINGS.md：

- **新增**: `learnings.mjs` `assessAdmissibility()` 准入门校验，在必填/枚举校验后、去重前插入四锚点检查（来源/文件/事件/行动），不满足任一锚点的条目拒绝写入并输出具体引导
- **增强**: `SKILL.md` 核心约束表新增「准入门」行
- **文档**: `references/templates.md` 新增准入门标准章节（四锚点表 + 被拒典型）
- **文档**: `commands/session-learn.md` 步骤 2 补充准入门校验说明

## v3.5.0 (2026-06-19)

**脚本架构重构** — architect agent 审查 5 脚本（1773 行）后执行 P0+P1 优化，消除三套解析器重复、统一晋升判定、清理半孤儿脚本：

- **重构**: 新建 `scripts/lib/parse-entries.mjs` 共享解析器，`learnings.mjs`/`maintain-learnings.mjs`/`session-brief.mjs` 三脚本统一引用，消除字段提取分歧根源
- **重构**: 新建 `scripts/lib/coverage.mjs`，`scanCoveredPatternKeys`/`checkCoverage` 抽出共享，`maintain-learnings.mjs` 本地实现移除
- **修复**: `maintain-learnings.mjs` `checkPromotion` 增加 `handled=pending` 过滤，与 `learnings.mjs` 晋升判定对齐，消除假阳性候选（闭合 Handled 字段不一致问题）
- **修复**: `learnings.mjs` `checkPromotions` 增加 AGENTS.md/SKILL.md 覆盖检查，已覆盖条目从"建议写入"列表分离（闭合 LRN-20260609-033 promotion-before-check-agents）
- **修复**: `learnings.mjs` `HANDLED_RE` 兼容 `- Handled:` list 格式，与其他字段正则一致（原仅接受 `**Handled**:` bold 格式）
- **增强**: `maintain-learnings.mjs` 审计报告新增 Handled 分布表（含 no-action 状态识别）
- **破坏**: 删除 `scripts/diagnose.mjs`（265 行半孤儿脚本，零调用方，信号表过时，与 session-diagnose agent 功能重叠），`SKILL.md` 权限表和 `references/session-diagnosis.md` 同步清理
- **净减 310 行**（-444/+134）

## v3.4.0 (2026-06-19)

- **增强**: `plugins/self-improve-reminder.ts` 新增用户中断检测（三通道：Esc 工具中止、plan→build 切换、思考期 AbortedError）+ bash 连续失败 recall 提醒 + 频率控制
- **文档**: `references/self-improve-reminder-design.md` 插件设计说明（三通道源码分析 + 架构图 + 注入位置选择）
- **文档**: opencode 中断机制与插件钩子完整参考（21 个 hook + 全事件类型，独立文档）

## v3.3.7 (2026-06-19)

**深度审查修复** — thinker agent 审查 learnings 记忆管理系统，发现 28 条问题（4 Critical / 7 High / 12 Medium / 6 Low），全部修复：

- **修复**: `maintain-learnings.mjs` `parseEntries` Recurrence-Count/Pattern-Key 增加 header fallback（旧代码只从 Metadata 的 `- Key:` 格式读取，漏掉 146/198 条新格式 `**Key**:` 条目）
- **修复**: `learnings.mjs` `checkArchive`/`checkPromotions`/`recall` 生命周期状态对齐 — 识别 `verified`/`critical`，从 `resolved` 迁移到 `verified`
- **修复**: `learnings.mjs` `updateEntry` 去重匹配后重建全部字段（旧代码仅递增 recurrence，无视 title/status/details 更新）+ 保留旧 `details`/`suggestedAction` 不丢弃
- **修复**: `learnings.mjs` 6 处 `data.hasOwnProperty()` → `Object.hasOwn(data, ...)` 避免原型覆写风险
- **修复**: `learnings.mjs` `findExistingByPatternKey` 跨 ARCHIVED_LEARNINGS.md 搜索 + source 标记防误更新已归档条目
- **修复**: `learnings.mjs` `updateSessionState` 更新路径同步 + `lastUpdate` 时间戳 + `activeLearnings` 50 条封顶清理
- **修复**: `learnings.mjs` `readStdin` 10 秒超时，意外 `--stdin` 无管道时不再永久挂起
- **修复**: `diagnose.mjs` 临时文件 `os.tmpdir()` → `.opencode/.tmp/` 避免 external_directory 弹窗
- **新增**: `learnings.mjs` `archive` 子命令（`--id`/`--all`），从 LEARNINGS.md 移入 ARCHIVED_LEARNINGS.md
- **增强**: `learnings.mjs` priority/scope/status 值域校验，非法值拒绝写入
- **增强**: `learnings.mjs` `recall`/`delete` 添加 `--help`
- **文档**: help 文本新增 `recurrenceOverride` 字段说明，去重 add 内部冗余帮助
- **维护**: `maintain-learnings.mjs` `ENTRY_RE.lastIndex` 显式重置，`LEARNINGS.md` 修复归档测试造成的损坏行

## v3.3.6 (2026-06-19)

- **修复**: `commands/session-learn.md`·`session-start.md` 源文件（`skills/opencode-self-improve/commands/`）未同步部署副本的修复——部署副本已修对但源头文件旧，AI 审查时发现了不一致
- **修复**: `references/session-diagnosis.md` 脚本路径 `scripts/diagnose.mjs` → `.opencode/skills/.../diagnose.mjs`
- **修复**: `scripts/session-query.mjs` 临时 SQL 文件从 `__dirname`（脚本目录）改为 `.opencode/.tmp/`（项目自有临时目录，无跨目录风险）

## v3.3.5 (2026-06-19)

- **重构**: SKILL.md 从 132 行精简至 64 行（≤80 行目标），常见陷阱表外移到 `references/common-traps.md`，安全约束/角色说明/配套信息等段落大幅压缩，核心规则保持 inline
- **修复**: SKILL.md version 同步 3.3.5（审查发现 frontmatter 仍为旧版）
- **修复**: `commands/session-learn.md` 步骤 3 更新过时 JSON 输出描述（v3.3.4 已改人话）
- **修复**: `commands/session-start.md` recall 输出格式描述与实际一致
- **修复**: `references/session-diagnosis.md`·`commands/session-end.md` 裸名引用 → 完整路径
- **修复**: SKILL.md §所需权限 `write` → `edit`（OpenCode 实际权限键名）
- **修复**: `learnings.mjs` `add --help` 过时文本同步

## v3.3.4 (2026-06-19)

- **增强**: `learnings.mjs` 输出从 JSON 改为人话中文 — `add` 输出「✅ 已记录」、`delete` 输出「🗑️ 已删除」、`recall --brief` 输出「[记忆] 找到 N 条」+ 相关度标签、`report` 输出「共 N 条经验建议写入目标文档」。消除 route/promotions/archive/score/matchType 等内部术语
- **教训**: [LRN-20260619-007] 脚本输出用术语用户看不懂，中文人话更友好
- **教训**: [LRN-20260619-006] 文档引用文件写裸名导致 AI 找不到，creator checklists/common-traps 新增审查项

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
