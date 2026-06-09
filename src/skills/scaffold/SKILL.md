---
name: scaffold
slug: scaffold
version: 1.0.0
description: 为新项目搭建完整 opencode 骨架。一条命令产出 git repo + AGENTS.md + skill-installer + self-improve + session 命令体系，开箱即用。
---

## 何时使用

用户说"搭个新项目"、"创建项目骨架"、"scaffold init"等时触发。

## 工作流程

1. 用户提供目标路径（留空则使用当前目录下新文件夹）
2. 执行 `scaffold init <path>` 命令
3. 产出：git repo + opencode.json + AGENTS.md + skill-installer + self-improve + session 命令体系
4. 告知用户下一步：进入目录 → 说"/session-start" 初始化

## 数据存储

| 路径 | 说明 |
|------|------|
| 命令定义 | `commands/scaffold-init.md` |
| 产出模板 | 见 scaffold-init.md 内联模板定义 |

## 所需权限

| 权限 | 用途 |
|------|------|
| `filesystem.write` | 创建目录、写文件 |
| `filesystem.read` | 读取 skill-installer / self-improve 源目录 |
| `run` | 执行 git init |
