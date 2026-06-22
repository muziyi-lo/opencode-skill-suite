# Changelog — orchestration-patterns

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
