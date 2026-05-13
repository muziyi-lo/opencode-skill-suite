---
name: opencode-skill-installer
slug: opencode-skill-installer
version: 1.5.0
description: 从本地 zip 包解压并安装 AI 技能到 OpenCode，支持项目配置与全局配置两种安装路径，自动处理命名裁剪，并提供查询与卸载功能。
---

## 何时使用

用户提供 zip 文件路径要求安装技能时触发；用户说「查询可安装技能」「扫描技能包」「看看这个 zip 里面有什么」时触发预览查询；用户说「卸载技能 xxx」「删除 xxx」「移除技能」时触发卸载。如果 zip 来自 skillhub.cn，提供 `references/skillhub-guide.md` 的背景介绍。

## 核心规则

### 1. 解压到项目临时目录
使用 PowerShell `Expand-Archive` 将 zip 解压到 `当前工作目录/.opencode/.tmp/`（而非 `$env:TEMP`），避免跨盘或同步工具导致的权限问题。安装完成后清理此目录。

### 2. 自动检测 Zip 结构
解压后检测顶层内容，支持三种结构：

- **Flat**：`SKILL.md`（和 `_meta.json`）直接位于根目录，无子目录 → 需从 `_meta.json` 或 zip 文件名推断技能名
- **Single**：根目录下仅一个子目录且含 `SKILL.md` → 直接使用该目录
- **Multi**：根目录下多个子目录各含 `SKILL.md` → 列出所有技能让用户选择

同时检测顶层是否存在 `agents/` 目录。若存在，其内所有 `.md` 文件为 skill 的配套 agent，需一并安装。

### 3. 技能名提取（3 层回退）
确定技能名时按以下优先级：

```
1. _meta.json 中的 slug 字段            → "memory-tiering"          最权威
2. 解压后目录名（自动裁剪尾部版本号）    → "memory-tiering-1.0.0"    → "memory-tiering"
3. zip 文件名（自动裁剪尾部版本号）      → "memory-tiering-1.0.0.zip" → "memory-tiering"
```

版本号裁剪正则（`.` 需要转义）：
- `-\d+\.\d+\.\d+$`（匹配 `-1.0.0`）
- `-v\d+\.\d+\.\d+$`（匹配 `-v2.3.4`）

### 4. 自动命名修正
- 若技能名含大写字母，自动转为小写
- 若 `SKILL.md` frontmatter 的 `name` 与目录名不一致，自动更新 `name` 字段
- 最终名称必须符合 `^[a-z0-9]+(-[a-z0-9]+)*$`

### 5. 安装前一次性展示并确认
列出所有待安装技能的摘要信息，若 zip 含配套 agent 也一并列出。合并确认和位置选择为一次交互：

```
📦 memory-tiering — Automated multi-tiered memory management
   ⚙ agents: skill-tester
📦 another-skill  — description

安装以上全部 / 选择安装 / 跳过？
安装到：项目配置 / 全局配置？
```

### 6. 完整复制目录
保留技能的全部文件结构（`references/` 等），不能只复制 `SKILL.md`。

复制前务必先创建目标目录。使用 `Get-ChildItem | Copy-Item` 管道模式而非 `Copy-Item -Path "$src\*"` 通配符模式，因为通配符在 PowerShell 中可能因引号或目标目录不存在而静默失败：

```powershell
# ✅ 可靠做法
New-Item -ItemType Directory -Path $target -Force | Out-Null
Get-ChildItem -Path $src | Copy-Item -Destination $target -Recurse -Force

# ❌ 不可靠：通配符 + 引号在 pwsh 中可能不生效
Copy-Item -Path "$src\*" -Destination $target -Recurse -Force
```

### 6.5 安装配套 Agent
若解压目录下存在 `agents/` 目录，将其内所有 `.md` 文件复制到 `.opencode/agents/`。每个 `.md` 文件对应一个 agent，文件名即为 agent slug。

```powershell
$agentSrc = ".opencode/.tmp/agents"
if (Test-Path $agentSrc) {
    New-Item -ItemType Directory -Path ".opencode/agents/" -Force | Out-Null
    Get-ChildItem -Path "$agentSrc\*.md" | Copy-Item -Destination ".opencode/agents/" -Force
}
```

若目标 agent 文件已存在，询问用户是否覆盖（用 question 工具）。skip 则跳过已存在的文件。

### 7. 验证并提供后续指引
安装后验证：
- frontmatter `name` 与目录名一致
- 名称符合 `^[a-z0-9]+(-[a-z0-9]+)*$`
- 若含配套 agent，确认 `.opencode/agents/` 下对应文件存在

若技能被 `deny`，提供具体命令让用户修改 `.opencode/opencode.json`（先检查文件是否存在）：
```powershell
$p = ".opencode/opencode.json"
if (Test-Path $p) {
    $cfg = Get-Content $p | ConvertFrom-Json
    $cfg.skills."<技能名>" = "allow"
    $cfg | ConvertTo-Json -Depth 10 | Set-Content $p
}
```

### 8. 查询可安装技能（双模式）
当用户要求查询技能包时（非安装），支持两种入口：

- **批量查询** — "查询可安装技能" / "扫描技能包" → 扫描指定目录下的所有 `*.zip`
- **单个查询** — "看看这个 zip 里面有什么" / "预览 xxx.zip" → 用户提供具体 zip 路径

两种模式共享相同的检测逻辑：
1. 解压到 `.opencode/.tmp/query/`
2. 检测结构（flat/single/multi）
3. 读取 `SKILL.md` frontmatter（`name` + `description`）
4. 提取 `_meta.json` 的 `slug`
5. 清理临时目录
6. 展示结果并询问「是否安装？」

### 9. 卸载技能
当用户要求卸载技能时：

- **未指定技能名**：列出所有已安装的技能（项目 + 全局）供用户选择
- **已指定技能名**：直接查询该技能的安装位置
- **检测位置**：同时检查项目 `.opencode/skills/<name>/` 和全局 `~/.config/opencode/skills/<name>/`
- **确认后执行**：删除技能目录。若 `opencode.json` 中存在该技能条目，一并清理
- **关联 agent**：检查 `.opencode/agents/` 下是否存在与技能同名的 `.md` 文件，询问是否一并删除
- 技能卸载器无法卸载自身

## 安装工作流

```
用户提供 zip 路径
   ↓
解压到 .opencode/.tmp/
   ↓
检测结构（flat / single / multi）+ 检测 agents/
   ↓
提取技能名（3 层回退）+ 裁剪版本号 + 小写化
   ↓
一次性展示所有技能摘要（含配套 agent）
   ↓
用户确认 + 选择安装位置
   ↓
创建目录 + 修正 SKILL.md name（如需）
   ↓
完整复制到目标目录
   ↓
安装配套 agent（若存在 agents/）
   ↓
清理临时目录
   ↓
验证（含 agent 文件）+ 输出结果汇总 + 提供 opencode.json 命令
```

## 查询工作流

```
用户触发查询
   ↓
┌─ 批量：扫描路径（默认当前目录）查找 *.zip
└─ 单个：用户指定 zip 路径
   ↓
解压到 .opencode/.tmp/query/<zipname>/
   ↓
检测结构 + 读取 frontmatter + 提取 slug
   ↓
清理临时目录
   ↓
展示结果（按 zip 归组）：

📦 memory-tiering-1.0.0.zip
   └── memory-tiering — Automated multi-tiered memory management
📦 frontend-skills.zip
   ├── design-system  — Design system components
   └── icon-library   — Icon set for UIs
📦 unknown.zip
   ❌ 无法识别（非技能包或文件损坏）

   ↓
询问「是否安装某个 zip/skill？」→ 跳转到安装流程
```

## 卸载工作流

```
用户触发卸载（"卸载技能 xxx" / "删除 xxx" / "移除技能"）
   ↓
用户是否指定了技能名？
 ├─ 是 → 直接查询该技能
 └─ 否 → 列出所有已安装技能让用户选择
   ↓
检测安装位置：
 ├── 项目 .opencode/skills/<name>/   →  ✓ 已安装 / ✗ 未安装
 └── 全局 ~/.config/opencode/skills/<name>/ →  ✓ 已安装 / ✗ 未安装
   ↓
展示检测结果并确认：

 🗑️ memory-tiering
    [x] 项目 .opencode/skills/memory-tiering/
    [ ] 全局 ~/.config/opencode/skills/memory-tiering/
 确认卸载以上选项？
   ↓
删除选中位置的技能目录
   ↓
清理 opencode.json 中的 skills.<name> 条目（如存在）
   ↓
输出结果
```

## 快速参考

| 操作 | 命令 |
|------|------|
| 解压 zip | `Expand-Archive -Path <zip> -DestinationPath .opencode/.tmp/` |
| 检测 flat 结构 | `Get-ChildItem .opencode/.tmp/ -File \| Where-Object Name -eq "SKILL.md"` |
| 检测 multi 结构 | `Get-ChildItem .opencode/.tmp/ -Directory \| Where-Object { Test-Path "$_/SKILL.md" }` |
| 检测配套 agent | `Test-Path .opencode/.tmp/agents` |
| 安装 agent 文件 | `Get-ChildItem ".opencode/.tmp/agents\*.md" \| Copy-Item -Destination ".opencode/agents/" -Force` |
| 读取 frontmatter | `(Get-Content SKILL.md -TotalCount 20) -match '^name: '` |
| 验证命名 | `$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'` |
| 创建目标目录 | `New-Item -ItemType Directory -Path ".opencode/skills/<name>/" -Force \| Out-Null` |
| 复制目录内容 | `Get-ChildItem -Path ".opencode/.tmp/" \| Copy-Item -Destination ".opencode/skills/<name>/" -Recurse -Force` |
| 目标（项目） | `.opencode/skills/<name>/` |
| 目标（全局） | `~/.config/opencode/skills/<name>/` |
| 清理临时目录 | `Remove-Item .opencode/.tmp/ -Recurse -Force` |
| 批量扫描 zip | `Get-ChildItem -Path <目录> -Filter "*.zip"` |
| 预览单个 zip | `Expand-Archive -Path <zip> -DestinationPath .opencode/.tmp/query/<name>/ -Force` |
| 列出已安装技能（项目） | `Get-ChildItem .opencode/skills/ -Directory` |
| 列出已安装 agent（项目） | `Get-ChildItem .opencode/agents/ -Filter "*.md"` |
| 列出已安装技能（全局） | `Get-ChildItem "$env:USERPROFILE\.config\opencode\skills\" -Directory` |
| 卸载技能目录 | `if (Test-Path .opencode/skills/<name>/) { Remove-Item .opencode/skills/<name>/ -Recurse -Force }` |
| 卸载配套 agent | `if (Test-Path ".opencode/agents/<name>.md") { Remove-Item ".opencode/agents/<name>.md" -Force }` |
| 检查 opencode.json 存在 | `Test-Path .opencode/opencode.json` |
| 清理 opencode.json 条目 | `(Get-Content .opencode/opencode.json \| ConvertFrom-Json).skills.PSObject.Properties.Remove("<name>")` |

## 常见陷阱

| 陷阱 | 原因 | 修复 |
|------|------|------|
| Flat 结构无 `_meta.json` | 只能从 zip 文件名推断名 | 确认时让用户验证技能名是否正确 |
| 多技能 zip 未检测到 | 根目录无 `SKILL.md`，但多个子目录各含一个 | 检查 `-Directory` 中是否含 `SKILL.md` |
| 目录名含大写字母 | OpenCode 要求全小写 | 自动转小写并更新 frontmatter name |
| 技能被 deny 不显示 | 权限配置问题 | 运行提供的 PowerShell 命令改为 allow |
| Zip 文件损坏无法解压 | 文件不完整或下载错误 | 跳过并标记为「无法识别」 |
| Zip 内无 SKILL.md | 非技能包或普通 zip | 标记为「非技能包」并显示文件名和大小 |
| 配套 agent 已存在 | 不同 zip 安装了同名 agent | 询问是否覆盖，skip 则跳过 |
| 卸载自身（skill-installer） | 无法删除正在使用的技能 | 提示用户无法卸载自身，需手动删除 |
| 技能目录已不存在 | 之前已手动删除，但 opencode.json 中仍有条目 | 仅清理 opencode.json 配置 |
