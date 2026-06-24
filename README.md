# opencode-skill-suite

自用 OpenCode 技能集。

## 工作流

```
┌─ 创建 ──────────────────────┐
│ opencode-creator             │  ← 创建/审查技能和 agent
│ scaffold                     │  ← 初始化项目骨架
└──────────────────────────────┘
         ↓
┌─ 构建 ──────────────────────┐
│ opencode-cdp                 │  ← 浏览器自动化
│ chartkit                     │  ← 图表生成
│ doc-writer                   │  ← 文档写作
│ doc-importer                 │  ← 内容采集
│ doc-to-deck                  │  ← 演示文稿
│ skill-translator             │  ← 中英互译
│ orchestration-patterns       │  ← 子代理编排
└──────────────────────────────┘
         ↓
┌─ 发布/部署 ──────────────────┐
│ opencode-skill-packager       │  ← 打包为 zip
│ opencode-skill-installer      │  ← 安装/升级/卸载
└──────────────────────────────┘
         ↓
┌─ 运维 ──────────────────────┐
│ opencode-self-improve        │  ← 知识管理 + 记忆系统
│ opencode-notifications       │  ← TUI 通知面板
└──────────────────────────────┘
```

## 记忆系统

`opencode-self-improve` 是核心知识管理技能，提供：

- **LEARNINGS.md** — 结构化经验记录，含 Pattern-Key 去重、优先级标注、Scope 分类
- **session-state.json** — 会话状态持久化（checkpoint 恢复、pendingDecisions、taskCalls 追踪）
- **session-brief.mjs** — 会话启动时一次性读取结构化简报（知识/技能/代理/命令/约束）
- **learnings.mjs** — CLI 工具，支持 recall/add/archive/report 操作
- **归档机制** — fixed 且 ≥30 天的条目自动移入 ARCHIVED_LEARNINGS.md

工作流：`session-start` 加载简报 → 对话中主动记录发现 → `session-end` 补记遗漏、检查完整性、保存状态。

## 技能

| 技能 | 版本 | 说明 |
|------|------|------|
| chartkit | 0.4.1 | 从预设模板生成论文级图表 |
| doc-importer | 0.3.1 | 从网页/PDF/API 采集内容转为 markdown |
| doc-to-deck | 0.4.0 | 文档转 1920×1080 HTML 演示页 |
| doc-writer | 0.3.1 | 技术文档写作 |
| opencode-cdp | 2.0.1 | 零依赖 CDP 浏览器操控 |
| opencode-creator | 2.5.1 | 创建和审查技能/agent/AGENTS.md |
| opencode-notifications | 0.1.1 | TUI 右侧通知面板 |
| opencode-self-improve | 3.7.1 | 知识管理 + 记忆系统 |
| opencode-skill-installer | 3.0.2 | 安装/升级/降级/卸载技能 |
| opencode-skill-packager | 2.2.1 | 技能打包为 zip |
| orchestration-patterns | 0.4.0 | 主代理编排子代理工作模式库 |
| scaffold | 3.0.0 | 初始化/配置/部署项目骨架 |
| skill-translator | 0.1.1 | 中英互译 |
