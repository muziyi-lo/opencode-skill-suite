# opencode-skill-suite

自用 OpenCode 技能集。

## 理念

技能不是写完就完的。它们经历完整的生命周期，且使用中产生的经验需要被记住。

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
- **session-state.json** — 检查点恢复 + 待定决策 + task 调用追踪
- **session-brief.mjs** — 启动时一次性加载结构化简报，替代逐文件读取
- **learnings.mjs** — CLI：recall / add / archive / report
- **归档机制** — fixed + 30 天后自动移入 ARCHIVED_LEARNINGS.md

流程：`session-start` 加载简报 + 召回记忆 → 对话中主动记录 → `session-end` 补记校验 + 保存状态。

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
