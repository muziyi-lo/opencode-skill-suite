# OpenCode Skill Suite — 安装指南

在 OpenCode 项目中安装本技能套件。

## 一个命令

确保你在 SKILLs 项目根目录，执行：

```powershell
pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1
```

脚本会自动检测 `.opencode/` 是否存在，若缺失会询问后为你创建 `skills/` 和 `agents/` 子目录并部署。

## 前置条件

- OpenCode 已安装并能正常加载（若无 `.opencode/`，启动 `opencode` 会自动初始化）
- PowerShell 7+（`pwsh`）可用

## 后续操作

| 操作 | 指引 |
|------|------|
| 创建新 skill/agent | 加载 skill `opencode-creator` |
| 打包分发 | 加载 skill `opencode-skill-packager` |
| 从 zip 安装 | 加载 skill `opencode-skill-installer` |
| 搭建新项目骨架 | 加载 skill `scaffold` |
| 测试 skill/agent | 调用 agent `skill-tester` |
| 选择最适 agent | 加载 skill `agent-task-switcher` |
| 配置统一日志 | 加载 skill `logging` |
| 以 TDD 创建 skill | 加载 skill `skill-tdd-creator` |
