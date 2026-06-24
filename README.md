# OpenCode Skill Suite

OpenCode 技能发布仓库。技能在 Factory 工作区开发，通过 `sync-skill.ps1` 同步到此仓库并发布。

## 技能列表

**13 Skills**

| 技能 | 版本 | 说明 |
|------|------|------|
| chartkit | 0.4.1 | 从预设模板生成论文级图表 |
| doc-importer | 0.3.1 | 从网页/PDF/API 采集内容转为 markdown |
| doc-to-deck | 0.4.0 | 文档转 1920×1080 HTML 演示页 + 配音台本 |
| doc-writer | 0.3.1 | 技术文档写作（问答/调查/合成/计划书） |
| opencode-cdp | 2.0.1 | 零依赖 CDP 浏览器操控 |
| opencode-creator | 2.5.1 | 创建和审查技能/agent/AGENTS.md |
| opencode-notifications | 0.1.1 | TUI 右侧通知面板 |
| opencode-self-improve | 3.7.1 | 知识管理技能 |
| opencode-skill-installer | 3.0.2 | 安装/升级/降级/卸载 AI 技能 |
| opencode-skill-packager | 2.2.1 | 将 skill 目录打包为 zip |
| orchestration-patterns | 0.4.0 | 主代理编排子代理的工作模式库 |
| scaffold | 3.0.0 | 初始化/配置/部署 OpenCode 项目骨架 |
| skill-translator | 0.1.1 | 中英互译技能 |

## 目录结构

```
src/
├── skills/          # 13 个技能目录
├── agents/          # （已清空，待重组）
└── commands/        # （已清空，待重组）
```

## 发布

```powershell
pwsh scripts/sync-skill.ps1 -SkillName <技能名>    # 校验 + 复制 + 提交
pwsh scripts/sync-skill.ps1 -SkillName <技能名> -Push  # 含推送
```

## 许可证

MIT
