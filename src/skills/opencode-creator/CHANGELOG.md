# Changelog — opencode-creator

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
