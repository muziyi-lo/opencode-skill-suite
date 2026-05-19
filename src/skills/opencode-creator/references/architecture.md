# 技能架构

## 目录结构

```
skill-name/
├── SKILL.md           # 核心指令（30-50行）
├── _meta.json         # 自动生成，发布用
├── setup.md           # 集成指南（可选）
├── references/memory-template.md # 追踪模板（可选）
└── references/        # 二级内容（可选）
    ├── [topic1].md
    └── [topic2].md
```

## 加载层次

```
Level 1: SKILL.md frontmatter  → 始终加载（发现技能时）
Level 2: SKILL.md 正文         → 触发时加载（匹配描述时）
Level 3: references/*.md       → 按需加载（代理决定是否需要）
```

## 文件职责

| 文件 | 职责 | 行数建议 |
|------|------|----------|
| SKILL.md | 核心指令，元数据 + 规则 | 30-50 |
| setup.md | 前置条件 + 引导流程 | 20-40 |
| references/memory-template.md | 追踪模板 | 20-40 |
| references/patterns.md | 模式说明 | 60-100 |
| references/*.md | 各类细节 | 按需 |
