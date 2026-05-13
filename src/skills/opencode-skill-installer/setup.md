# Setup — Skill Installer

## 前置条件

- PowerShell 5.0+（`Expand-Archive` 可用）
- 用户已下载好 zip 包
- 写入权限：项目配置需要项目目录写入权限，全局配置需要 `~/.config/opencode/skills/` 写入权限

## PowerShell 命令参考

### 解压 zip 到项目临时目录
```powershell
Expand-Archive -Path "path/to/skills.zip" -DestinationPath ".opencode/.tmp" -Force
```

### 检测 zip 结构
```powershell
# Flat: SKILL.md 直接在根目录
$flat = Test-Path ".opencode/.tmp/SKILL.md"

# Single/Multi: 子目录中含 SKILL.md
$skillDirs = Get-ChildItem ".opencode/.tmp" -Directory |
    Where-Object { Test-Path "$_/SKILL.md" }
```

### 读取 _meta.json 获取 slug
```powershell
$meta = Get-Content ".opencode/.tmp/_meta.json" | ConvertFrom-Json
$slug = $meta.slug  # 最权威的技能名来源
```

### 从文件名裁剪版本号
```powershell
$rawName = "memory-tiering-1.0.0"
$cleanName = $rawName -replace '-v?\d+\.\d+\.\d+$', ''
# → "memory-tiering"
```

### 读取并更新 SKILL.md frontmatter name
```powershell
# 读取 name
$line = (Get-Content "SKILL.md" -TotalCount 20) -match '^name: '
$oldName = ($line -split ':\s*')[1]

# 更新 name
(Get-Content "SKILL.md") -replace '^name: .*', "name: $newName" |
    Set-Content "SKILL.md"
```

### 重命名目录
```powershell
Rename-Item -Path "old-name" -NewName "new-name"
```

### 复制目录
```powershell
Copy-Item -Path "source" -Destination "target" -Recurse
```

### 修改 opencode.json 为 allow（先检查文件是否存在）
```powershell
$cfgPath = ".opencode/opencode.json"
if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
    $cfg.skills."<技能名>" = "allow"
    $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
}
```

### 清理临时目录
```powershell
Remove-Item ".opencode/.tmp" -Recurse -Force
```

### 预览单个 zip 内容
```powershell
$zipPath = "memory-tiering-1.0.0.zip"
$tmpDir = ".opencode/.tmp/query/$((Get-Item $zipPath).BaseName)"
Expand-Archive -Path $zipPath -DestinationPath $tmpDir -Force

# 检测结构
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

# 清理
Remove-Item $tmpDir -Recurse -Force
```

### 批量扫描目录下所有 zip
```powershell
$zips = Get-ChildItem -Filter "*.zip"
foreach ($zip in $zips) {
    Write-Host "=== $($zip.Name) ==="
    $tmpDir = ".opencode/.tmp/query/$($zip.BaseName)"
    try {
        Expand-Archive -Path $zip.FullName -DestinationPath $tmpDir -Force
        # 复用上面的检测逻辑...
    } catch {
        Write-Host "  ❌ 无法识别（文件损坏）"
    }
    if (Test-Path $tmpDir) { Remove-Item $tmpDir -Recurse -Force }
}
```

### 列出已安装技能
```powershell
# 项目安装
Get-ChildItem ".opencode/skills/" -Directory

# 全局安装
Get-ChildItem "$env:USERPROFILE\.config\opencode\skills\" -Directory
```

### 卸载技能（目录 + opencode.json 清理）
```powershell
$name = "memory-tiering"

# 删除项目目录
if (Test-Path ".opencode/skills/$name") {
    Remove-Item ".opencode/skills/$name" -Recurse -Force
    Write-Host "  ✅ 已删除 .opencode/skills/$name/"
}

# 删除全局目录
$globalPath = "$env:USERPROFILE\.config\opencode\skills\$name"
if (Test-Path $globalPath) {
    Remove-Item $globalPath -Recurse -Force
    Write-Host "  ✅ 已删除 $globalPath"
}

# 清理 opencode.json
$cfgPath = ".opencode/opencode.json"
if (Test-Path $cfgPath) {
    $cfg = Get-Content $cfgPath | ConvertFrom-Json
    if ($cfg.skills.$name) {
        $cfg.skills.PSObject.Properties.Remove($name)
        $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath
        Write-Host "  ✅ 已清理 opencode.json 中的 $name 条目"
    }
}
```

### 测试全局目录是否存在
```powershell
Test-Path -LiteralPath "$env:USERPROFILE\.config\opencode\skills"
```

## 版本号裁剪规则

| 原始名称 | 处理后 | 说明 |
|----------|--------|------|
| `memory-tiering-1.0.0` | `memory-tiering` | 移除尾部 `-\d+\.\d+\.\d+` |
| `my-skill-v2.3.4` | `my-skill` | 移除尾部 `-v\d+\.\d+\.\d+` |
| `skill-name-beta` | `skill-name-beta` | 不匹配版本号模式，保留原样 |
| `a-b-c-0.1.0` | `a-b-c` | 移除尾部 `-\d+\.\d+\.\d+` |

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

检测命令：
```powershell
$skillDirs = Get-ChildItem ".opencode/.tmp" -Directory |
    Where-Object { Test-Path "$_/SKILL.md" }

# 输出：
# skill-a       → skill-a
# skill-b       → skill-b
# skill-c-2.0.0 → skill-c（自动裁剪版本号）
```

让用户选择安装哪些，然后逐个处理。

## 验证命令

### 检查命名合法性
```powershell
$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'
```
