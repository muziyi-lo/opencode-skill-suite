---
name: opencode-skill-installer
slug: opencode-skill-installer
version: 1.7.0
description: 从本地 zip 包解压并安装 AI 技能到 OpenCode，支持项目与全局两种路径，提供查询与卸载功能。
---

## 何时使用

用户要求安装/查询/卸载技能时触发。

## 数据存储

`.opencode/skills/<name>/`（项目）、`~/.config/opencode/skills/<name>/`（全局）、`.opencode/agents/`（agent）、`.opencode/.tmp/`（临时解压）。

## 平台约定

命令以 PowerShell（Windows）和 Python（跨平台）双形式提供，详见 `setup.md`。AI 执行前先判断 OS 选用对应命令集。

## 核心规则

### 1. 解压
解压 zip 到 `.opencode/.tmp/`，用完后清理（命令见 setup.md §解压）。

### 2. 检测结构
三种结构：**Flat**（SKILL.md 在根）、**Single**（一个子目录含 SKILL.md）、**Multi**（多个子目录各含 SKILL.md）。同时检测 `agents/`（命令见 setup.md §检测）。

### 3. 技能名提取
4 层回退：`_meta.json slug` → 解压目录名（裁剪版本/hash 后缀）→ zip 文件名 → frontmatter name。提取后与 frontmatter 跨校验，必须符合 `^[a-z0-9]+(-[a-z0-9]+)*$`（详见 setup.md §命名）。

### 4. 命名修正
大写转小写，空格替换为连字符。frontmatter `name` 与目录名不一致时自动更新。

### 5. 安装
展示摘要 → 用户确认 → **覆盖检测**（已存在则询问覆盖/跳过）→ 复制 → **opencode.json 自动创建/更新**（设为 `"allow"`）。全局配置注意 `.jsonc` 扩展名（命令见 setup.md §安装）。

### 6. 配套 Agent
解压目录下有 `agents/` 则复制 `.md` 到 `.opencode/agents/`。已存在时询问覆盖。

### 7. 查询
批量扫描 `*.zip` 或预览单个 zip。检测结构、读取 frontmatter、展示结果后询问安装（命令见 setup.md §查询）。

### 8. 卸载
检查项目+全局位置 → 确认删除 → 清理 opencode.json 条目 → 询问是否删除同名校 agent。无法卸载自身。

### 9. 验证
验证清单：SKILL.md 存在 / frontmatter name 可解析 / 命名合法 / _meta.json 无错 / agent 完整 / opencode.json 已配置。若被 deny 手动改为 `"allow"`。

## 常见陷阱

| 陷阱 | 原因 | 修复 |
|------|------|------|
| Flat 结构无 `_meta.json` | 只能从 zip 文件名推断名 | 确认时让用户验证 |
| 多技能 zip 未检测到 | 根目录无 SKILL.md 但子目录有 | 检查所有子目录 |
| 目录名含大写 | 要求全小写 | 自动转小写并更新 frontmatter |
| 名含空格 | 不允许空格 | 替换为连字符 |
| 技能被 deny | 权限配置 | 改为 allow |
| 文件损坏 | 下载不完整 | 跳过标记 |
| 无 SKILL.md | 非技能包 | 标记为非技能包 |
| agent 已存在 | 同名冲突 | 询问覆盖 |
| 技能已存在 | 覆盖检测缺失 | 安装前检查并询问 |
| opencode.json 不存在 | 首次安装 | 自动创建 |
| 卸载自身 | 正在使用中 | 提示手动删除 |
| 目录已删但配置残留 | 手动删除后未清理 | 仅清理配置 |

## 相关技能

- `opencode-creator` — 创建和审查技能设计
- `opencode-skill-packager` — 打包技能为 zip

## 反馈

在项目仓库提交 Issue 或 PR。
