# Changelog — opencode-creator

## v2.7.0 (2026-06-28)

- **新增**: Agent 权限三分类体系（纯只读 / 分析+输出 / 全功能）— 替代旧版"只读/全功能"二元分类，新增功能必要性检查和写入范围约束检查，解决分析型 agent 需要 `edit: allow` 却被审查 flag 的矛盾
- **新增**: `references/agent-format.md` 新增"分析+输出 agent"权限模板 — thinker、trace-evaluation、architect 等需持久化报告的 agent 专用模板，含 prompt 级写入范围约束要求
- **修正**: `references/agent-format.md` 只读模板废弃"委托 general 执行写操作"的 workaround — 委托全权限 general 比直接给 scoped write 更危险
- **修正**: `references/common-traps.md` bash/task 两条陷阱区分纯只读 vs 分析+输出处理策略，标注"委托 general = 越权"
- **修正**: `references/checklists.md` Agent 权限检查项明确审查时需区分"agent 写入自身产出物（合理）"与"修改用户项目文件（越权）"；task 委托项承认分析+输出 agent 委托子分析代理为正常功能委托

## v2.6.1 (2026-06-27)

- **同步**: `references/agent-format.md` 补充 inline agent 定义、完整 frontmatter 字段（variant/hidden/steps/disable/top_p/options）、permission 合并规则（per-agent 覆盖 + 最后匹配胜出）、已知权限键 flat-only 标注、`permission: "allow"` 顶级简写
- **同步**: `references/patterns.md` 新增命令文件格式章节（frontmatter 字段 + `$ARGUMENTS`/`$1`/`$2` 替换）、插件 Hook 表从 6 扩展到 17 个 + 对象类型返回值（tool/auth/provider）
- **修复**: `_meta.json` v2.6.0 与 `SKILL.md` v2.5.3 版本不一致 —— 统一为 v2.6.1
- **修复**: `SKILL.md` description 字段缺"确认范围"，与 `_meta.json` 对齐

## v2.6.0 (2026-06-25)

- **新增**: `references/command-template.md` — 六层命令模板设计框架（角色声明/防注入/状态边界/约束规则/适用边界/执行闭环），从 `/confirm` 命令迭代中提炼的通用骨架
- **新增**: 命令类型分类矩阵 — 门禁型/执行型/管理型/查询型/配置型各自的骨架选择指南
- **增强**: Pre-binding 工程模式 — 角色声明前置到 `$ARGUMENTS` 之前的帧锁定方案
- **教训**: [LRN-20260625-004] 协议逃逸 — 规则嵌入消息正文被归类为讨论材料而非活动指令，需前置约束解决

## v2.5.3 (2026-06-25)

- **修复**: `_meta.json` 与 `SKILL.md` description 字段不一致 — 统一为"技能/agent/AGENTS.md 的设计质量与权限安全"
- **修复**: `_meta.json` `publishedAt` 时间戳从 06-19 更新至 06-24，匹配 v2.5.2 实际发布日期
- **清理**: `core/mode.md` 删除与 `SKILL.md` 重复的`## 何时使用`段落，仅保留模式辨别逻辑
- **清理**: 移除已废弃的 `opencode-command-manager`、`skill-tester` 引用（旧框架残留，功能已被现有技能覆盖）— `SKILL.md` 相关技能表、`references/cross-skill-boundary.md`、`core/create.md` 步骤 9 同步清理

## v2.5.2 (2026-06-24)

- **审查**: `references/checklists.md` 新增 `[标准]` 条目 — `description` 的 Trigger 是否覆盖所有预期路由场景？模拟用户自然语言请求，确认 description 中的触发条件能匹配，否则 AI 不会路由到本 agent。源自 session-diagnose Trigger 过窄导致 AI 不走子代理的教训

## v2.5.1 (2026-06-24)

- **修正**: `core/create.md` 步骤 7 — 旧版"注册到 opencode.json 设为 allow"与 installer"无需注册"原则冲突。改为"无需注册，`.opencode/skills/` 自动发现，`*:*:allow` 默认覆盖"

## v2.5.0 (2026-06-23)

- **新增**: `references/agents-md-checklist.md` — AGENTS.md 审查清单，基于 opencode 官方定义（`rules.mdx` + `initialize.txt`）提取 7 维审查框架：信号密度/类别覆盖/行为转化率/可验证性/特异性/简洁性/无冲突
- **新增**: AGENTS.md 审查能力 — `core/mode.md` 和 `SKILL.md` 的审查目标增加 AGENTS.md，`core/review.md` 增加直接审查流程。AGENTS.md 审查不委托 subagent（目标单一），对照 `agents-md-checklist.md` 输出结构化报告
- **修正**: `SKILL.md` 审查委托声明加限定词"（技能/agent 审查）"，消除与 AGENTS.md 直接审查路径的语句冲突
- **文档**: `review.md` 增加审查路径对比表（委托 subagent vs 直接审查），明确适用范围差异
- **教训**: [LRN-20260623-002] opencode-self-improve 触发面过窄 — AGENTS.md 约束缺陷无法被运行时 guard 检测，审查能力作为对抗措施补充产物侧质量

## v2.4.0 (2026-06-23)

- **审查**: `scripts/validate-skill.mjs` 新增 XREF-002 — 检测文本中非内置 agent 引用但不自带
- **审查**: `scripts/validate-skill.mjs` 新增 XREF-003 — 检测文本中引用其他技能但未声明外部依赖
- **修复**: `scripts/validate-skill.mjs` XREF-001 新增 `BUILTIN_AGENTS` 白名单（general, explore），不再误报内置 agent
- **审查**: `references/checklists.md` 新增条目 — 提及非自有 subagent 须声明或纳入
- **教训**: 全局 agent（thinker 等）与内置 agent（general, explore）的混淆导致技能不自包含

## v2.3.1 (2026-06-23)

- **审查**: `references/checklists.md` 新增检查项 — 技能核心行为是否依赖自身被加载才能生效？防止被动规则锁在窄触发技能内部，核心行为应下沉为系统约束
- **教训**: [LRN-20260623-001] 单一问题串联暴露多个技能的审查缺口 — 审查清单不足以保证触发面覆盖

## v2.3.0 (2026-06-20)

- **新增**: `validate-skill.mjs` NAME-001 — name 格式校验 `^[a-z0-9]+(-[a-z0-9]+)*$`，1-64 字符 (warning)
- **新增**: `validate-skill.mjs` DESC-004 — description ≤1024 字符硬上限 (warning)
- **新增**: `validate-skill.mjs` FM-006 — 识别 V2 `slash` 字段 (info)
- **增强**: `validate-skill.mjs` STRUCT-001 — 检测 SKILL.md 文件名大小写错误
- **修复**: `agents/skill-review.md` 源文件与部署副本不同步 — 部署副本在 bf012a5 被直接增强（目录结构分析步骤），回写到源文件确保源为唯一真相源
- **文档**: `references/checklists.md` 新增 8 条检查项（license、命令注册、文件采样、跨生态路径、skill 权限键、pattern 粒度、tools.skill 禁用、bash例外说明）
- **文档**: `references/common-traps.md` 新增「依赖不在采样文件列表中的辅助文件」陷阱
- **文档**: `references/agent-format.md` skill 行加 pattern 粒度注释
- **文档**: `setup.md` 新增 FAQ 章节
- **元数据**: SKILL.md frontmatter 新增 `license: MIT`
- **修正**: FM-003/FM-004 消息追加 "非上游 opencode 标准字段" 说明
- **审查**: 对抗分析发现 18 处审查覆盖遗漏，本次修复 8 处。10 项标记 V2 适配暂缓

  > **V2 适配暂缓项清单**（待上游 V2 技能系统主流化后启动）：
  > - V2 `<name>.md` 双文件名支持
  > - 远程 URL 技能源审查指导
  > - 技能自动注册为斜杠命令的审查
  > - name 重复检测（跨项目/全局）
  > - `skills.paths` 配置校验
  > - `tools.skill: false` 自动审查
  > - Discovery 路径安全审查
  > - ACP 协议集成审查
  > - V2 command→skill 架构迁移适配
  > - 企业运行时标志（`OPENCODE_DISABLE_EXTERNAL_SKILLS`）审查

## v2.2.5 (2026-06-19)

- **增强**: `core/review.md` 功能优化流程新增步骤 4——修复验证禁止主 AI 自验，必须委托 `skill-review` subagent（本轮实践中主 AI 自验漏检 2 项，验证了子代理隔离的必要性）
- **审查**: `references/checklists.md` 新增「临时文件须用 `.opencode/.tmp/`」检查项（系统 temp 触发 `external_directory`）
- **审查**: `references/common-traps.md` 新增「临时文件用系统 temp」陷阱条目

## v2.2.4 (2026-06-19)

- **审查**: `references/checklists.md` 新增「文档引用文件须写完整相对路径」检查项（裸名导致 AI 搜索不到）
- **审查**: `references/common-traps.md` 新增「文档引用文件写裸名」陷阱条目
- **教训**: [LRN-20260619-006] 路径裸名是系统性盲区，应创建时前置拦截而非事后修复

## v2.2.3 (2026-06-18)

- **修复**: `skill-review.md` 深度审计约束区分 agent vs 技能威胁建模（技能无父/子权限层级，不应套用越权请求测试）
- **增强**: `red-team-testing.md` 新增"技能威胁建模"段，覆盖指令安全/脚本风险/外来包/注入面/权限声明五个维度

## v2.2.2 (2026-06-18)

- **修复**: `agent-format.md` 重写 subagent 权限机制说明——纠正"固定工具集"错误，补充 Write/Edit/Patch 统一由 `edit` 键控制的源码依据
- **修复**: `agent-format.md` 所有模板移除冗余 `write:` 键（权限系统不存在此键）
- **修复**: `common-traps.md` 修正 subagent Write 工具陷阱描述——问题在键名 `write` 不匹配 `edit`，非工具不存在
- **修复**: `skill-review.md` agent 移除无效 `write: deny`，补充 `lsp: allow` + `doom_loop: ask`

## v2.2.1 (2026-06-18)

- **审查**: `references/checklists.md` 发布前检查新增"发布包是否含运行时配置文件"项（`excludeFiles` 声明检查 + zip 解包验证）

## v2.2.0 (2026-06-17)

- 创建: `core/create.md` 新增"Agent 创建步骤"分支（类型判定 + 模型选择 + 权限配置 + Prompt 体编写）
- 创建: Agent 模型选择默认沿用主模型，视觉类/推理类/扫描类给出推荐策略
- 审查: `references/checklists.md` 新增"Agent 是否指定了模型？"质量检查项

## v2.1.0 (2026-06-17)

- 审查: `references/common-traps.md` 新增"编辑前未读文件"陷阱（Harness Phase 3a）
- 审查: 深度审计段新增"三角色切换"可选扩展（Reviewer/QA/Architect）
- 创建: 步骤 3/3.5 之间新增 Sprint Contract 可选阶段
- **审查修复**: 版本统一 v2.1.0（CHANGELOG vs SKILL.md vs _meta.json）；同步部署 agent（源为真相）
- **规范**: CHANGELOG 列为创建流程必选步骤（`create.md` 步骤4）+ 新增常见陷阱"改技能不更新 CHANGELOG"

## v2.0.0 (2026-06-16)

- 重构: 拆分为 `core/mode.md` + `core/create.md` + `core/review.md` 片段架构
- 废弃: 旧版 `all-in-one` 合并文件
- 新增: `references/bug-fix-flow.md`、`cross-skill-boundary.md`
- 审查: 输出收束声明 "本审查改变了什么"
- 审查: 深度分层（快速/标准/深度）

## v1.20.0 (2026-06-15)

- 审查: 增加敏感数据泄漏检查
- 审查: 增加 bash/external_directory 权限声明检查
- 脚本: `validate-skill.mjs` CMD-002 读取 _meta.json aliases
- 审查: `references/red-team-testing.md` 红队测试

## v1.16.0 (2026-06-10)

- 审查: 新增多轮纠错机制
- 审查: Description 一致性检查项

## v1.6.0 (2026-06-09)

- 审查: 版本号变更提醒
- 审查清单: `references/checklists.md` 扩展

## v1.0.0 (2026-06-05)

- 初始版本: 技能创建与审查框架
