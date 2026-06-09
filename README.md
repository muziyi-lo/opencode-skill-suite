# OpenCode Skill Suite

OpenCode 技能生命周期管理工具链，覆盖 **创建 → 打包 → 安装 → 测试 → 运行** 五个环节。

## 组成

**10 Skills + 1 Agent**

| 组件 | 版本 | 用途 |
|------|------|------|
| agent-task-switcher | 2.0.0 | 动态发现 agent 并推荐最适匹配 |
| logging | 1.1.0 | 统一跨项目日志策略 |
| opencode-command-manager | 1.4.0 | 创建、审查和优化自定义命令，支持脚本包装 |
| opencode-creator | 1.5.0 | 创建 skill 和 agent |
| opencode-skill-installer | 2.3.0 | 从 zip 安装/卸载技能，自动处理配套 agent |
| opencode-skill-packager | 1.2.0 | 将 skill 目录打包为 zip 发布包，含 `src/pack.mjs` 自动化 |
| project-manager | 1.0.0 | 扫描、列出和管理多项目工作空间 |
| scaffold | 2.0.0 | 为新项目搭建完整 opencode 骨架，含 `scripts/scaffold.mjs` 自动化 |
| skill-tdd-creator | 1.1.0 | 以 TDD 方式创建和迭代 skill |
| skill-tester | 2.0.0 | skill + agent 结构化测试（含独立执行 agent） |

## 工具链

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

## 快速开始

在 SKILLs 项目根目录执行：

```powershell
pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1
```

详见 [SETUP.md](SETUP.md)。

## 目录结构

```
├── SUITE.md           # 套件清单
├── SETUP.md           # 安装指南
├── src/skills/        # 10 个 skill 源文件
├── src/agents/        # agent 源文件
├── tests/             # 测试用例
└── scripts/           # 工具脚本
```

## 许可证

MIT
