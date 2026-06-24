# Changelog — orchestration-patterns

## v0.4.1 (2026-06-25)

- **安全**: `agents/thinker.md` 权限降级 — `edit/bash/skill/webfetch` 从 `allow` 全部降为 `deny`（分析 agent 仅需 read/grep/glob）。移除步骤 6"产出物持久化"（需 edit+bash，超出分析职责）
- **可移植**: `agents/thinker.md` 多源检索表移除 `Repositories/opencode/` 等 Factory 专有路径，改为通用来源描述（"项目 learnings 目录"等），跨项目可复用
- **修复**: `_meta.json` description 与 SKILL.md frontmatter 同步（补上"结构化契约 + 标准化的任务/输出格式"）
- **修复**: `_meta.json` 移除冗余 `aliases`（与 slug 相同）、补充 `excludeFiles: []`、新增 `type: "reference"`
- **修复**: `references/loop.md` Loop 配置新增 `output_constraints` 字段，跨模式标准化
- **修复**: `references/decision.md` 子代理选择表新增注脚，标注 `explore/vision/skill-review` 为外部 agent 非本技能自带
- **清理**: `setup.md` 删除历史遗留 Q&A（"技能目录名和 slug 为什么不同？"）
- **修正**: `SKILL.md` "本技能的两种模式" → "本技能的编排模式"（现三种模式）

## v0.4.0 (2026-06-23)

- **自包含**: `agents/thinker.md` 加入技能（原为 Factory 全局 agent），loop 的 check/onRetry 不再依赖外部
- **修复**: `SKILL.md` 自带 agent 表新增 thinker 行

## v0.3.0 (2026-06-23)

- **新增**: `loop` 模式 — 范围预检 → 分解 → 执行 → 检查 → 熔断 → 纠偏 → 重试的迭代闭环
- **新增**: `references/loop.md` 完整契约定义（loop 配置、范围预检、熔断条件、onRetry 策略、组合模式、迭代记录）
- **增强**: SKILL.md 触发场景表新增 `loop` 模式
- **增强**: decision.md 新增 loop 选型指南和结果验证规则
- **教训**: [LRN-20260623-001] 三个思想实验验证 loop 可行性（黄金路径 2 次定型、中途纠偏策略切换、超范围熔断需预检）

## v0.2.1 (2026-06-22)

- **新增**: decision.md 子代理选择表（explore/thinker/worker/critic/vision/skill-review），明确各自的适用场景和局限
- **新增**: decision.md 结果验证表，定义子代理返回异常信号时的应对策略（换代理重跑/魔鬼代言人/修复重跑）
- **新增**: decision.md 故障模式说明——explore 返回"未找到"时降级为 thinker 二次确认

## v0.2.0 (2026-06-20)

- **重构**: 技能从 thinker 分析模板重新定位为主代理编排模式库，目录从 `thinker-patterns/` 重命名为 `orchestration-patterns/`
- **新增**: parallel 模式新增 `adversarial` 变体（交叉攻击），从 oh-my-openagent hyperplan 吸收
- **新增**: serial 模式新增 `pooled` 链类型（每阶段多 agent 并行池 + N:1 聚合）
- **新增**: 所有模式增加 `agent_role` 角色定义字段和 `output_constraints` 输出约束列表
- **新增**: SKILL.md 增加决策指南（模式/变体选择 + 不适用场景 + 组合使用的 artifact 桥接 + 容错说明）
- **新增**: `setup.md` 使用说明
- **清理**: 删除已不存在的 reference 文件相关引用；旧学习条目标记为 superseded
- **修复**: thinker agent 更新，移除已删除的分析模式引用
- **修复**: serial.md JSON 语法错误

## v0.1.1 (2026-06-20)

- 并行和串行模式从 prompt 级指导升级为结构化契约

## v0.1.0 (2026-06-20)

- 初始版本：并行模式（parallel）和串行模式（serial）的基础定义
