# OpenCode Skill Suite

OpenCode 技能生命周期管理工具链，覆盖 **创建 → 打包 → 安装 → 测试 → 运行** 五个环节。

## 组成

**8 Skills + 1 Agent**

| 组件 | 版本 | 用途 |
|------|------|------|
| agent-task-switcher | 2.0.0 | 动态发现 agent 并推荐最适匹配 |
| logging | 1.1.0 | 统一跨项目日志策略 |
| opencode-creator | 1.2.0 | 创建 skill 和 agent |
| opencode-skill-installer | 1.5.0 | 从 zip 安装/卸载技能，自动处理配套 agent |
| opencode-skill-packager | 1.1.0 | 将 skill 目录打包为 zip 发布包 |
| project-manager | 1.0.0 | 扫描、列出和管理多项目工作空间 |
| skill-tdd-creator | 1.1.0 | 以 TDD 方式创建和迭代 skill |
| skill-tester | 2.0.0 | skill + agent 结构化测试（含独立执行 agent） |

## 工具链

```
opencode-creator ──→ skill-tdd-creator ──→ opencode-skill-packager
                                                    │
                                                    ↓
                                            opencode-skill-installer
                                                    │
                                                    ↓
                                            skill-tester (skill + agent)
                                                    │
                                            ┌───────┴───────┐
                                            ↓               ↓
                                    agent-task-switcher   logging
```

## 快速开始

```powershell
# 1. 部署到当前项目
pwsh scripts/deploy-to-runtime.ps1

# 2. 查看已安装的 skills
Get-ChildItem .opencode/skills -Directory | Select-Object -ExpandProperty Name
```

详见 [SETUP.md](SETUP.md)。

## 目录结构

```
├── SUITE.md           # 套件清单
├── SETUP.md           # 安装指南
├── src/skills/        # 8 个 skill 源文件
├── src/agents/        # agent 源文件
├── tests/             # 测试用例
└── scripts/           # 工具脚本
```

## 许可证

MIT
