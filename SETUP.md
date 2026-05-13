# OpenCode Skill Suite — 安装指南

在 OpenCode 项目中安装本技能套件。

## 前置条件

- OpenCode 已安装并能正常加载
- PowerShell 7+（`pwsh`）可用

## 确定项目根目录

项目根目录是包含 `.opencode/` 的目录。安装前必须确认当前工作目录正确：

```powershell
# 方法 1：检查 .opencode/ 是否存在（已有 OpenCode 项目的标志）
Test-Path .opencode

# 方法 2：检查 AGENTS.md 是否存在（工作空间/项目级标志）
Test-Path AGENTS.md
```

如果以上均返回 `False`，你的项目可能尚未初始化 OpenCode 运行时，请先参考下一节。

后续所有步骤均假设你在项目根目录执行。脚本中用 `$ProjectRoot` 变量保存此路径：

```powershell
$ProjectRoot = (Get-Location).Path
```

## 初始化 OpenCode 运行时

如果项目目录下尚无 `.opencode/`，说明当前项目尚未初始化 OpenCode 环境，技能将无法被加载。

### 方法 A：从已有 OpenCode 项目复制

```powershell
# 将已有项目的 .opencode/ 完整复制到当前项目根目录
Copy-Item -Path "C:\path\to\existing-project\.opencode" -Destination (Join-Path $ProjectRoot ".opencode") -Recurse
```

### 方法 B：使用 `opencode init`（如可用）

```powershell
opencode init
```

初始化完成后，验证关键文件存在：

```powershell
Test-Path (Join-Path $ProjectRoot ".opencode\package.json")
Test-Path (Join-Path $ProjectRoot ".opencode\node_modules")
```

若 `package.json` 存在但 `node_modules/` 缺失，执行：

```powershell
Set-Location -LiteralPath (Join-Path $ProjectRoot ".opencode")
npm install
```

### 部署脚本自动检测

`deploy-to-runtime.ps1` 在运行时也会检测 `.opencode/` 是否存在。若缺失，脚本会发出黄色警告并询问是否继续：

- 输入 `y` → 自动创建 `skills/` 和 `agents/` 子目录并部署，随后需手动初始化 OpenCode 运行时
- 输入 `n` 或直接回车 → 取消部署

## 安装步骤

### 1. 将套件复制到项目

```powershell
# 从仓库 clone
git clone <仓库地址> opencode-skill-suite
# 或直接复制已存在的套件目录
Copy-Item -Path <套件路径> -Destination opencode-skill-suite -Recurse
```

### 2. 部署 Skills

将 `src/skills/` 下所有 skill 目录复制到 `.opencode/skills/`：

```powershell
$src = Join-Path $ProjectRoot "opencode-skill-suite\src\skills"
$dst = Join-Path $ProjectRoot ".opencode\skills"
Get-ChildItem $src -Directory | ForEach-Object {
    $target = Join-Path $dst $_.Name
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Get-ChildItem $_.FullName | Copy-Item -Destination $target -Recurse -Force
    Write-Host "  ✔ $($_.Name)" -ForegroundColor Green
}
```

### 3. 部署 Agents

将 `src/agents/` 下所有 `.md` 文件复制到 `.opencode/agents/`：

```powershell
$src = Join-Path $ProjectRoot "opencode-skill-suite\src\agents"
$dst = Join-Path $ProjectRoot ".opencode\agents"
if (Test-Path $src) {
    New-Item -ItemType Directory -Path $dst -Force | Out-Null
    Get-ChildItem "$src\*.md" | Copy-Item -Destination $dst -Force
    Get-ChildItem "$src\*.md" | ForEach-Object { Write-Host "  ✔ $($_.Name)" -ForegroundColor Green }
}
```

### 4. 清理

删除临时套件目录（可选）：

```powershell
Remove-Item (Join-Path $ProjectRoot "opencode-skill-suite") -Recurse -Force
```

### 快捷方式：一键部署脚本

如果套件已在项目目录中，可直接运行部署脚本（自动定位项目根目录）：

```powershell
pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1
```

脚本会自动检查 `.opencode/` 是否存在。若缺失，会交互式询问是否继续部署。详见[部署脚本自动检测](#部署脚本自动检测)。

## 验证安装

### 检查已安装的 Skills

```powershell
Get-ChildItem (Join-Path $ProjectRoot ".opencode\skills") -Directory | Select-Object -ExpandProperty Name
```

预期输出：

```
agent-task-switcher
logging
opencode-creator
opencode-skill-installer
opencode-skill-packager
project-manager
skill-tdd-creator
skill-tester
```

### 检查已安装的 Agents

```powershell
Get-ChildItem (Join-Path $ProjectRoot ".opencode\agents") -Filter "*.md" | Select-Object -ExpandProperty Name
```

预期输出：

```
skill-tester.md
```

## 后续操作

| 操作 | 指引 |
|------|------|
| 创建新 skill/agent | 加载 skill `opencode-creator` |
| 打包分发 | 加载 skill `opencode-skill-packager` |
| 从 zip 安装 | 加载 skill `opencode-skill-installer` |
| 测试 skill/agent | 调用 agent `skill-tester` |
| 选择最适 agent | 加载 skill `agent-task-switcher` |
| 配置统一日志 | 加载 skill `logging` |
| 以 TDD 创建 skill | 加载 skill `skill-tdd-creator` |
