# Setup — Skill Installer

## 前置条件

- **Windows**: PowerShell 5.0+（`Expand-Archive` 可用）
- **Linux/WSL/macOS**: Python 3.5+（内置 `zipfile`、`json`、`shutil` 模块）
- 用户已下载好 zip 包
- 写入权限：项目配置需要 `.opencode/skills/` 写入权限，全局配置需要对应平台路径的写入权限

## 平台路径对照

| 用途 | Windows | Linux/macOS |
|------|---------|-------------|
| 项目技能目录 | `.opencode/skills/` | `.opencode/skills/` |
| 全局技能目录 | `$env:USERPROFILE\.config\opencode\skills\` | `~/.config/opencode/skills/` |
| 项目配置 | `.opencode/opencode.json` | `.opencode/opencode.json` |
| 全局配置 | `$env:USERPROFILE\.config\opencode\opencode.jsonc` | `~/.config/opencode/opencode.jsonc` |

> **跨平台**: Linux/macOS/WSL 用户请参考 `setup-python.md` 中的 Python 命令。

---

## 命令参考

### 解压 zip 到项目临时目录

**PowerShell**
```powershell
Expand-Archive -Path "path/to/skills.zip" -DestinationPath ".opencode/.tmp" -Force
```

---

### 检测 zip 结构

**PowerShell**
```powershell
# Flat: SKILL.md 直接在根目录
$flat = Test-Path ".opencode/.tmp/SKILL.md"

# Single/Multi: 子目录中含 SKILL.md
$skillDirs = Get-ChildItem ".opencode/.tmp" -Directory |
    Where-Object { Test-Path "$_/SKILL.md" }

# 配套 agent
$hasAgents = Test-Path ".opencode/.tmp/agents"

# 配套命令
$hasCommands = Test-Path ".opencode/.tmp/commands"
```

---

### 读取 _meta.json 获取 slug

**PowerShell**
```powershell
$meta = Get-Content ".opencode/.tmp/_meta.json" | ConvertFrom-Json
$slug = $meta.slug
```

---

### 从文件名裁剪版本号

**PowerShell**
```powershell
$rawName = "memory-tiering-1.0.0"
$cleanName = $rawName -replace '-v?\d+\.\d+\.\d+$', ''
# → "memory-tiering"

# 裁剪 git commit hash 后缀
$rawName2 = "skills-aiskillstore.raindrop-io-master-382970d"
$cleanName2 = $rawName2 -replace '-master-[a-f0-9]+$', ''
# → "skills-aiskillstore.raindrop-io"
```

---

### 命名规范化（小写 + 空格处理 + 格式校验）

**PowerShell**
```powershell
$raw = "Project Manager"
$normalized = $raw.ToLower() -replace ' ', '-'
# → "project-manager"

# 校验
$normalized -match '^[a-z0-9]+(-[a-z0-9]+)*$'
```

---

### 读取 SKILL.md 中的名称（支持无 frontmatter 回退到 H1）

**PowerShell**
```powershell
$lines = Get-Content "SKILL.md" -TotalCount 20

# 优先 frontmatter name:
$nameLine = $lines -match '^name:\s+'
if ($nameLine) {
    $name = ($nameLine -split ':\s*')[1].Trim()
} else {
    # 回退到 H1 标题
    $h1 = $lines -match '^#\s+\S+'
    $name = ($h1[0] -replace '^#\s+', '').Trim()
}

# 更新 name（含空格修正）— 仅当有 frontmatter 时
$newName = $name.ToLower() -replace ' ', '-'
if ($nameLine) {
    (Get-Content "SKILL.md") -replace '^name: .*', "name: $newName" |
        Set-Content "SKILL.md"
}
# 无 frontmatter 不修改文件，仅提取名称用于安装
```

---

### 重命名目录

**PowerShell**
```powershell
Rename-Item -Path "old-name" -NewName "new-name"
```

---

### 复制目录

**PowerShell**
```powershell
Copy-Item -Path "source" -Destination "target" -Recurse
```

---

### 复制命令文件

根据安装位置（项目/全局）复制 `commands/` 下所有 `.md` 到对应命令目录。

**PowerShell**
```powershell
# 检测命令文件
$cmdFiles = Get-ChildItem "source/commands/*.md"

# 确定目标命令目录
$cmdTarget = if ($location -eq "project") {
    ".opencode/commands"
} else {
    if ($IsWindows) { "$env:USERPROFILE\.config\opencode\commands" }
    else { "$HOME/.config/opencode/commands" }
}
if (-not (Test-Path $cmdTarget)) { New-Item -ItemType Directory -Path $cmdTarget -Force }

# 逐个复制，已存在则询问覆盖
foreach ($cmd in $cmdFiles) {
    $dest = Join-Path $cmdTarget $cmd.Name
    if (Test-Path $dest) {
        $overwrite = Read-Host "命令 $($cmd.Name) 已存在，覆盖？(y/N)"
        if ($overwrite -eq 'y') { Copy-Item -Path $cmd.FullName -Destination $dest -Force }
    } else {
        Copy-Item -Path $cmd.FullName -Destination $dest
    }
}
```

---

### 修改或创建 opencode.json / opencode.jsonc

**PowerShell（项目级 .json）**
```powershell
$cfgPath = ".opencode/opencode.json"
$name = "my-skill"

if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
} else {
    $cfg = @{}
}
if (-not $cfg.skills) { $cfg.skills = @{} }
$cfg.skills."$name" = "allow"
$cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
```

**PowerShell（全局级 .jsonc — Windows）**
```powershell
$cfgPath = "$env:USERPROFILE\.config\opencode\opencode.jsonc"
$name = "my-skill"

if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
} else {
    $cfg = @{}
}
if (-not $cfg.skills) { $cfg.skills = @{} }
$cfg.skills."$name" = "allow"
# opencode.jsonc 允许注释，但写入标准 JSON 即可
$cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
```

**PowerShell（全局级 .jsonc — Linux）**
```powershell
$cfgPath = "$HOME/.config/opencode/opencode.jsonc"
$name = "my-skill"

if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
} else {
    $cfg = @{}
}
if (-not $cfg.skills) { $cfg.skills = @{} }
$cfg.skills."$name" = "allow"
$cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
```

**Python（跨平台，自动创建 — 项目/全局通用）**

---

### 安装位置选择（项目级 vs 全局）

先询问用户，根据选择设置目标路径：

**PowerShell**
```powershell
$location = Read-Host "安装位置？(project/global) [project]"
if (-not $location) { $location = "project" }

if ($location -eq "project") {
    $target = ".opencode/skills"
    # 也支持本地路径如 "path/to/project/.opencode/skills"
    $cfgTarget = ".opencode/opencode.json"
} else {
    if ($IsWindows) {
        $target = "$env:USERPROFILE\.config\opencode\skills"
        $cfgTarget = "$env:USERPROFILE\.config\opencode\opencode.jsonc"
    } else {
        $target = "$HOME/.config/opencode/skills"
        $cfgTarget = "$HOME/.config/opencode/opencode.jsonc"
    }
}
# 检查目标目录是否存在
if (-not (Test-Path $target)) { New-Item -ItemType Directory -Path $target -Force }
```

---

### 读取版本（安装版 vs 新版）

**PowerShell**
```powershell
# 读取已安装版本的 version
$installedMeta = ".opencode/skills/<name>/_meta.json"
$installedVersion = $null
if (Test-Path $installedMeta) {
    $meta = Get-Content $installedMeta | ConvertFrom-Json
    $installedVersion = $meta.version
}

# 读取新版（临时目录/源目录）的 version
$newMeta = ".opencode/.tmp/_meta.json"   # zip 解压后
# 或
$newMeta = "path/to/source/_meta.json"    # 目录模式
$newVersion = $null
if (Test-Path $newMeta) {
    $meta = Get-Content $newMeta | ConvertFrom-Json
    $newVersion = $meta.version
}

# 版本对比
function Compare-Versions {
    param($v1, $v2)
    if (-not $v1 -or -not $v2) { return "unknown" }
    $parts1 = $v1 -split '\.'
    $parts2 = $v2 -split '\.'
    for ($i = 0; $i -lt [Math]::Max($parts1.Count, $parts2.Count); $i++) {
        $a = if ($i -lt $parts1.Count) { [int]$parts1[$i] } else { 0 }
        $b = if ($i -lt $parts2.Count) { [int]$parts2[$i] } else { 0 }
        if ($a -gt $b) { return "downgrade" }   # 已安装 > 新版
        if ($a -lt $b) { return "upgrade" }     # 新版 > 已安装
    }
    return "equal"
}

$result = Compare-Versions $installedVersion $newVersion
switch ($result) {
    "upgrade"   { "⬆ 升级: v$installedVersion → v$newVersion" }
    "downgrade" { "⬇ 降级: v$installedVersion → v$newVersion" }
    "equal"     { "🔄 重装: v$newVersion（相同版本）" }
    "unknown"   { "📦 覆盖: 无法对比版本" }
}

```

---

### 清理临时目录

**PowerShell**
```powershell
Remove-Item ".opencode/.tmp" -Recurse -Force
```

---

### 预览单个 zip 内容

**PowerShell**
```powershell
$zipPath = "memory-tiering-1.0.0.zip"
$tmpDir = ".opencode/.tmp/query/$((Get-Item $zipPath).BaseName)"
Expand-Archive -Path $zipPath -DestinationPath $tmpDir -Force

if (Test-Path "$tmpDir/SKILL.md") {
    # Flat 结构
    $content = Get-Content "$tmpDir/SKILL.md" -TotalCount 20
    $name = ($content -match '^name: ')[0] -split ':\s*' | Select-Object -Last 1
    $desc = ($content -match '^description: ')[0] -split ':\s*' | Select-Object -Last 1
} else {
    # Single/Multi 结构
    $dirs = Get-ChildItem $tmpDir -Directory | Where-Object { Test-Path "$_/SKILL.md" }
    foreach ($dir in $dirs) {
        $content = Get-Content "$dir/SKILL.md" -TotalCount 20
        $name = ($content -match '^name: ')[0] -split ':\s*' | Select-Object -Last 1
        $desc = ($content -match '^description: ')[0] -split ':\s*' | Select-Object -Last 1
    }
}

Remove-Item $tmpDir -Recurse -Force
```

---

### 批量扫描目录下所有 zip

**PowerShell**
```powershell
$zips = Get-ChildItem -Filter "*.zip"
foreach ($zip in $zips) {
    Write-Host "=== $($zip.Name) ==="
    $tmpDir = ".opencode/.tmp/query/$($zip.BaseName)"
    try {
        Expand-Archive -Path $zip.FullName -DestinationPath $tmpDir -Force
        # 复用预览逻辑...
    } catch {
        Write-Host "  ❌ 无法识别（文件损坏）"
    }
    if (Test-Path $tmpDir) { Remove-Item $tmpDir -Recurse -Force }
}
```

---

### 列出已安装技能

**PowerShell**
```powershell
# 项目安装
Get-ChildItem ".opencode/skills/" -Directory

# 全局安装（Windows）
Get-ChildItem "$env:USERPROFILE\.config\opencode\skills\" -Directory

# 全局安装（Linux）
Get-ChildItem "$HOME/.config/opencode/skills/" -Directory
```

---

### 卸载技能（目录 + opencode.json / opencode.jsonc 清理）

**PowerShell**
```powershell
$name = "memory-tiering"

# 删除项目目录
if (Test-Path ".opencode/skills/$name") {
    Remove-Item ".opencode/skills/$name" -Recurse -Force
    Write-Host "  ✅ 已删除 .opencode/skills/$name/"
}

# 删除全局目录（Windows）
$globalPath = "$env:USERPROFILE\.config\opencode\skills\$name"
if (Test-Path $globalPath) {
    Remove-Item $globalPath -Recurse -Force
    Write-Host "  ✅ 已删除全局安装"
}

# 删除全局目录（Linux）
$globalPathNix = "$HOME/.config/opencode/skills/$name"
if (Test-Path $globalPathNix) {
    Remove-Item $globalPathNix -Recurse -Force
    Write-Host "  ✅ 已删除全局安装"
}

# 清理 opencode.json（项目级）
$cfgPath = ".opencode/opencode.json"
if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
    if ($cfg.skills.$name) {
        $cfg.skills.PSObject.Properties.Remove($name)
        $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
        Write-Host "  ✅ 已清理 opencode.json 中的 $name 条目"
    }
}

# 清理 opencode.jsonc（全局 — Windows）
$cfgPathGlobal = "$env:USERPROFILE\.config\opencode\opencode.jsonc"
if (Test-Path $cfgPathGlobal) {
    $cfg = Get-Content $cfgPathGlobal | ConvertFrom-Json
    if ($cfg.skills.$name) {
        $cfg.skills.PSObject.Properties.Remove($name)
        $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPathGlobal
        Write-Host "  ✅ 已清理全局 opencode.jsonc 中的 $name 条目"
    }
}

# 清理 opencode.jsonc（全局 — Linux）
$cfgPathGlobalNix = "$HOME/.config/opencode/opencode.jsonc"
if (Test-Path $cfgPathGlobalNix) {
    $cfg = Get-Content $cfgPathGlobalNix | ConvertFrom-Json
    if ($cfg.skills.$name) {
        $cfg.skills.PSObject.Properties.Remove($name)
        $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPathGlobalNix
        Write-Host "  ✅ 已清理全局 opencode.jsonc 中的 $name 条目"
    }
}
```

---

### 测试全局目录是否存在

**PowerShell**
```powershell
# Windows
Test-Path -LiteralPath "$env:USERPROFILE\.config\opencode\skills"

# Linux
Test-Path -LiteralPath "$HOME/.config/opencode/skills"
```

---

## 命名规范化规则

| 原始名称 | 处理后 | 说明 |
|----------|--------|------|
| `memory-tiering-1.0.0` | `memory-tiering` | 移除尾部 `-\d+\.\d+\.\d+` |
| `my-skill-v2.3.4` | `my-skill` | 移除尾部 `-v\d+\.\d+\.\d+` |
| `skill-name-beta` | `skill-name-beta` | 不匹配版本号模式，保留原样 |
| `a-b-c-0.1.0` | `a-b-c` | 移除尾部 `-\d+\.\d+\.\d+` |
| `Project Manager` | `project-manager` | 小写 + 空格替换为连字符 |
| `My Cool Skill v1.0` | `my-cool-skill` | 小写 + 空格替换 + 版本号裁剪 |
| `skills-aiskillstore.raindrop-io-master-382970d` | `raindrop-io` | 裁剪 hash 后缀 → `skills-aiskillstore.raindrop-io` → 取最后一段 `raindrop-io` |
| `github.com-user-repo-1.0.0` | `user-repo` | 裁剪域名前缀 + 版本号 |

### 回退和跨校验逻辑

当目录名裁剪后仍不符合命名规则时（如包含域名前缀、点号分隔等），需要通过多次处理和 frontmatter 跨校验来提取正确名称。

**PowerShell**
```powershell
function Extract-SkillName {
    param($DirName, $ZipName, $FrontmatterName)
    $candidates = @()

    # 1. 从目录名裁剪
    $cleaned = $DirName
    $cleaned = $cleaned -replace '-master-[a-f0-9]+$', ''
    $cleaned = $cleaned -replace '-v?\d+\.\d+\.\d+$', ''
    if ($cleaned -match '\.') {
        $cleaned = ($cleaned -split '\.')[-1]
    }
    foreach ($prefix in @('skills-', 'skill-', 'github-', 'git-')) {
        if ($cleaned -like "$prefix*") {
            $cleaned = $cleaned.Substring($prefix.Length)
            break
        }
    }
    $candidates += $cleaned

    # 2. 从 zip 文件名裁剪
    $base = [System.IO.Path]::GetFileNameWithoutExtension($ZipName)
    $base = $base -replace '-v?\d+\.\d+\.\d+$', ''
    $candidates += $base

    # 3. frontmatter 保底
    $candidates += $FrontmatterName

    foreach ($c in $candidates) {
        $normalized = $c.ToLower() -replace ' ', '-'
        if ($normalized -match '^[a-z0-9]+(-[a-z0-9]+)*$') {
            return $normalized
        }
    }
    return $FrontmatterName.ToLower() -replace ' ', '-'
}
```

## 多技能场景示例

假设 zip 解压后结构如下：
```
.opencode/.tmp/
├── skill-a/
│   ├── SKILL.md          # name: skill-a
│   └── references/
├── skill-b/
│   └── SKILL.md          # name: skill-b
└── skill-c-2.0.0/
    └── SKILL.md          # name: skill-c
```

**PowerShell**
```powershell
$skillDirs = Get-ChildItem ".opencode/.tmp" -Directory |
    Where-Object { Test-Path "$_/SKILL.md" }

# 输出：
# skill-a       → skill-a
# skill-b       → skill-b
# skill-c-2.0.0 → skill-c（自动裁剪版本号）
```

让用户选择安装哪些，然后逐个处理。每个技能安装前进行覆盖检测。

## 验证命令

### 检查命名合法性
```powershell
$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'
```

### 检查文件完整性
```powershell
$name = "my-skill"
$checks = @(
    (Test-Path ".opencode/skills/$name/SKILL.md"),
    (-not (Test-Path ".opencode/skills/$name/_meta.json") -or (Get-Content ".opencode/skills/$name/_meta.json" | ConvertFrom-Json) -ne $null)
)
$checks -contains $false ? $false : $true
```
