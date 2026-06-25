# OpenCode Skill Suite

版本：2.0.0
描述：OpenCode 技能生命周期管理工具链——覆盖创建、打包、安装、运行、知识管理五个环节。

## 组成

### Skills（13）

| 技能 | 用途 |
|------|------|
| [chartkit](src/skills/chartkit/SKILL.md) | 从预设模板生成论文级图表 |
| [doc-importer](src/skills/doc-importer/SKILL.md) | 从网页/PDF/API/剪贴板采集内容 |
| [doc-to-deck](src/skills/doc-to-deck/SKILL.md) | 文档转 HTML 演示页 + 配音台本 |
| [doc-writer](src/skills/doc-writer/SKILL.md) | 技术文档写作——问答/调查/合成/计划书四种模式 |
| [opencode-cdp](src/skills/opencode-cdp/SKILL.md) | 零依赖 CDP 浏览器操控，直连 Edge/Chrome |
| [opencode-creator](src/skills/opencode-creator/SKILL.md) | 创建和审查技能/agent/AGENTS.md 的设计质量与权限安全 |
| [opencode-notifications](src/skills/opencode-notifications/SKILL.md) | TUI 通知面板——实时显示会话完成/错误/待处理事件 |
| [opencode-self-improve](src/skills/opencode-self-improve/SKILL.md) | 知识管理技能，session 命令驱动，内建去重/分类/电路熔断/记忆层级 |
| [opencode-skill-installer](src/skills/opencode-skill-installer/SKILL.md) | 安装/升级/降级/卸载 AI 技能，支持版本对比和项目/全局路径 |
| [opencode-skill-packager](src/skills/opencode-skill-packager/SKILL.md) | 将 skill 目录打包为 zip 发布包，含验证 |
| [orchestration-patterns](src/skills/orchestration-patterns/SKILL.md) | 主代理编排子代理的并行/串行工作模式库 |
| [scaffold](src/skills/scaffold/SKILL.md) | 初始化、配置和部署 OpenCode 项目骨架 |
| [skill-translator](src/skills/skill-translator/SKILL.md) | 中英互译技能，保持规则力度不变 |

### Agents（8）

| Agent | 用途 |
|-------|------|
| [architect](src/agents/architect.md) | 架构分析与改造方案设计，输出结构化方案不直接实施 |
| [asset-scanner](src/agents/asset-scanner.md) | 统计项目资产指标，输出 Markdown 报告 |
| [decision](src/agents/decision.md) | Agent 选择框架，委托优先原则 |
| [session-diagnose](src/agents/session-diagnose.md) | 查询和分析历史会话，输出结构化报告 |
| [skill-review](src/agents/skill-review.md) | 审查技能/agent 的设计质量、权限配置与安全检查 |
| [thinker](src/agents/thinker.md) | 深度检索多来源+交叉推理输出分析报告 |
| [trace-evaluation](src/agents/trace-evaluation.md) | 按 TRACE 五维框架评估技能质量 |
| [vision](src/agents/vision.md) | 分析图片内容，支持元素定位和 UI 实现推理 |

## 工具链关系

```
opencode-creator ──→ opencode-skill-packager ──→ opencode-skill-installer
       │                        │                        │
       ↓                        ↓                        ↓
  skill-review            packager.json            scaffold
       │
       ↓
  trace-evaluation
       │
       ↓
  opencode-self-improve ──→ skill-translator
       │
  orchestration-patterns ──→ opencode-cdp
       │
  doc-writer / doc-to-deck / chartkit / doc-importer
```

## 目录结构

```
opencode-skill-suite/
├── SUITE.md           # 套件清单
├── src/               # 源文件（同步自 .opencode/skills/ 和 .opencode/agents/）
│   ├── skills/        #   skill 目录（13 个）
│   └── agents/        #   agent 文件（8 个）
├── README.md
└── .gitignore
```

## 开发工作流

所有技能和 agent 在 `.opencode/skills/` 和 `.opencode/agents/` 中开发，通过 `scripts/sync-skill.ps1` 同步到 `opencode-skill-suite/src/` 发布。

```
.opencode/skills/  ──→  opencode-skill-suite/src/skills/
.opencode/agents/  ──→  opencode-skill-suite/src/agents/
```


