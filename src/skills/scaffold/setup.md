# Scaffold 使用指南

## 快速开始

```bash
# 基本用法（自动创建项目骨架 + git init + 技能安装器 + 自省系统）
node .opencode/skills/scaffold/scripts/scaffold.mjs <目标路径>

# 含额外技能
node .opencode/skills/scaffold/scripts/scaffold.mjs <目标路径> opencode-creator opencode-skill-packager
```

## FAQ

### 产出目录在哪？

在 `<目标路径>/` 下。完成后进入目录，说 `/session-start` 开始使用。

### 脚手架装了哪些技能？

- `opencode-skill-installer` — 安装/升级/卸载其他技能
- `opencode-self-improve` — 自省知识管理

可通过 CLI 参数追加更多技能。

### 已有目录能跑吗？

目标路径不存在或为空时自动创建。非空则报错退出，不会覆盖已有文件。

### 如何加更多技能？

创建后进入项目目录，说"安装 xx 技能"会触发安装器。或重新跑脚本加参数：

```bash
node .opencode/skills/scaffold/scripts/scaffold.mjs <目标路径> opencode-creator opencode-skill-packager
```
