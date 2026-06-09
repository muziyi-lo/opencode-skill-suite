# OpenCode Skill Suite

版本：1.2.0
描述：OpenCode 技能生命周期管理工具链——覆盖创建、打包、安装、测试、运行五个环节。

## 组成

### Skills（10）

| 技能 | 版本 | 用途 |
|------|------|------|
| [agent-task-switcher](src/skills/agent-task-switcher/SKILL.md) | 2.0.0 | 动态发现 agent 类型并推荐最适匹配 |
| [logging](src/skills/logging/SKILL.md) | 1.1.0 | 统一跨项目日志策略 |
| [opencode-command-manager](src/skills/opencode-command-manager/SKILL.md) | 1.4.0 | 创建、审查和优化自定义命令，支持脚本包装 |
| [opencode-creator](src/skills/opencode-creator/SKILL.md) | 1.5.0 | 创建高质量 skill 和 agent |
| [opencode-skill-installer](src/skills/opencode-skill-installer/SKILL.md) | 2.3.0 | 从 zip 安装/卸载技能，自动处理配套 agent |
| [opencode-skill-packager](src/skills/opencode-skill-packager/SKILL.md) | 1.2.0 | 将 skill 目录打包为 zip 发布包 |
| [project-manager](src/skills/project-manager/SKILL.md) | 1.0.0 | 扫描、列出和管理多项目工作空间 |
| [scaffold](src/skills/scaffold/SKILL.md) | 2.0.0 | 为新项目搭建完整 opencode 骨架 |
| [skill-tdd-creator](src/skills/skill-tdd-creator/SKILL.md) | 1.1.0 | 以 TDD 方式创建和迭代 skill |
| [skill-tester](src/skills/skill-tester/SKILL.md) | 2.0.0 | skill + agent 结构化测试入口 |

### Agents（1）

| Agent | 用途 |
|-------|------|
| [skill-tester](src/agents/skill-tester.md) | 纯净上下文执行测试（temperature=0.0，只读权限） |

## 工具链关系

```
opencode-creator ──→ skill-tdd-creator ──→ opencode-skill-packager
                                                      │
                                                      ↓
                                              opencode-skill-installer
                                                      │
                                                ┌─────┴─────┐
                                                ↓           ↓
                                        skill-tester    scaffold
                                                │
                                        ┌───────┴───────┐
                                        ↓               ↓
                                agent-task-switcher   logging
```

## 目录结构

```
opencode-skill-suite/
├── SUITE.md           # 套件清单
├── src/               # 源文件（单一事实来源）
│   ├── skills/        #   skill 目录
│   └── agents/        #   agent 文件
├── tests/             # 测试用例与方案
└── scripts/           # 工具脚本
    └── deploy-to-runtime.ps1
```

## 部署到运行时

`src/` 是源文件（git 跟踪），`.opencode/skills/` 和 `.opencode/agents/` 是运行时安装（gitignore）。修改源文件后，运行部署脚本同步：

```powershell
pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1
```

单个 skill 也可通过 opencode-skill-installer 从 zip 包安装。

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.2.0 | 2026-05-13 | opencode-command-manager 升级至 1.4.0，新增优化模式 + 脚本包装 |
| 1.1.0 | 2026-05-13 | 新增 project-manager skill，8 skills + 1 agent |
| 1.0.0 | 2026-05-13 | 初始发布，7 skills + 1 agent |
