# Changelog — skill-translator

## v0.1.1 (2026-06-23)

- 无需注册：`.opencode/skills/` 下技能自动发现，`*:*:allow` 默认覆盖
- 新增：setup.md（安装指导 + FAQ）
- 新增：数据存储声明
- 修复：何时使用改为语义描述而非精确短语
- 清理：删除空 scripts/ 目录

## v0.1.0 (2026-06-23)

- 初始创建：中英互译技能，保留代码/schema/路径/字段名
- 语气映射表：中文↔英文强制词对照，禁止弱化
- 已知陷阱：`subagent_type` 引号、excludeFiles、CHANGELOG 缺失、description 字数
