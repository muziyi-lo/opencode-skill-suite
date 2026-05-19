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

---

## 命令参考（PowerShell + Python 双语）

### 解压 zip 到项目临时目录

**PowerShell**
```powershell
Expand-Archive -Path "path/to/skills.zip" -DestinationPath ".opencode/.tmp" -Force
```

**Python（跨平台）**
```python
import zipfile
with zipfile.ZipFile("path/to/skills.zip") as zf:
    zf.extractall(".opencode/.tmp")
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
```

**Python（跨平台）**
```python
import os
tmp = ".opencode/.tmp"

# Flat
flat = os.path.isfile(f"{tmp}/SKILL.md")

# Single/Multi
skill_dirs = [d for d in os.listdir(tmp)
              if os.path.isfile(f"{tmp}/{d}/SKILL.md")]

# 配套 agent
has_agents = os.path.isdir(f"{tmp}/agents")
```

---

### 读取 _meta.json 获取 slug

**PowerShell**
```powershell
$meta = Get-Content ".opencode/.tmp/_meta.json" | ConvertFrom-Json
$slug = $meta.slug
```

**Python（跨平台）**
```python
import json
meta = json.load(open(".opencode/.tmp/_meta.json"))
slug = meta["slug"]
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

**Python（跨平台）**
```python
import re
raw = "memory-tiering-1.0.0"
clean = re.sub(r'-v?\d+\.\d+\.\d+$', '', raw)

# 裁剪 git commit hash 后缀
raw2 = "skills-aiskillstore.raindrop-io-master-382970d"
clean2 = re.sub(r'-master-[a-f0-9]+$', '', raw2)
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

**Python（跨平台）**
```python
import re
raw = "Project Manager"
normalized = raw.lower().replace(" ", "-")

# 校验
bool(re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', normalized))
```

---

### 读取并更新 SKILL.md frontmatter name

**PowerShell**
```powershell
# 读取 name
$line = (Get-Content "SKILL.md" -TotalCount 20) -match '^name: '
$oldName = ($line -split ':\s*')[1].Trim()

# 更新 name（含空格修正）
$newName = $oldName.ToLower() -replace ' ', '-'
(Get-Content "SKILL.md") -replace '^name: .*', "name: $newName" |
    Set-Content "SKILL.md"
```

**Python（跨平台）**
```python
with open("SKILL.md") as f:
    lines = f.readlines()

# 读取并修正 name
for i, line in enumerate(lines):
    if line.startswith("name:"):
        new_name = line.split(":", 1)[1].strip().lower().replace(" ", "-")
        lines[i] = f"name: {new_name}\n"
        break

with open("SKILL.md", "w") as f:
    f.writelines(lines)
```

---

### 重命名目录

**PowerShell**
```powershell
Rename-Item -Path "old-name" -NewName "new-name"
```

**Python（跨平台）**
```python
import os
os.rename("old-name", "new-name")
```

---

### 复制目录

**PowerShell**
```powershell
Copy-Item -Path "source" -Destination "target" -Recurse
```

**Python（跨平台）**
```python
import shutil
shutil.copytree("source", "target", dirs_exist_ok=True)
```

---

### 修改或创建 opencode.json

**PowerShell（更新已有配置）**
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

**Python（跨平台，自动创建）**
```python
import json, os
cfg_path = ".opencode/opencode.json"
name = "my-skill"

cfg = json.load(open(cfg_path)) if os.path.exists(cfg_path) else {}
cfg.setdefault("skills", {})[name] = "allow"
json.dump(cfg, open(cfg_path, "w"), indent=2)
```

---

### 清理临时目录

**PowerShell**
```powershell
Remove-Item ".opencode/.tmp" -Recurse -Force
```

**Python（跨平台）**
```python
import shutil, os
if os.path.exists(".opencode/.tmp"):
    shutil.rmtree(".opencode/.tmp")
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

**Python（跨平台）**
```python
import zipfile, os, shutil, re, json

zip_path = "raindrop-io.zip"
tmp = f".opencode/.tmp/query/{os.path.basename(zip_path).replace('.zip','')}"

with zipfile.ZipFile(zip_path) as zf:
    zf.extractall(tmp)

if os.path.isfile(f"{tmp}/SKILL.md"):
    # Flat 结构
    with open(f"{tmp}/SKILL.md") as f:
        for line in f.readlines()[:20]:
            if line.startswith("name:"):
                name = line.split(":",1)[1].strip()
            if line.startswith("description:"):
                desc = line.split(":",1)[1].strip()
else:
    # Single/Multi 结构
    for d in os.listdir(tmp):
        sm = f"{tmp}/{d}/SKILL.md"
        if os.path.isfile(sm):
            with open(sm) as f:
                for line in f.readlines()[:20]:
                    if line.startswith("name:"):
                        name = line.split(":",1)[1].strip()
                    if line.startswith("description:"):
                        desc = line.split(":",1)[1].strip()

shutil.rmtree(tmp)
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

**Python（跨平台）**
```python
import os, glob, zipfile, shutil

for zip_path in sorted(glob.glob("*.zip")):
    print(f"=== {os.path.basename(zip_path)} ===")
    tmp = f".opencode/.tmp/query/{os.path.basename(zip_path).replace('.zip','')}"
    try:
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(tmp)
        # 复用预览逻辑...
    except Exception:
        print("  ❌ 无法识别（文件损坏）")
    if os.path.exists(tmp):
        shutil.rmtree(tmp)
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

**Python（跨平台）**
```python
import os
base = ".opencode/skills"
installed = [d for d in os.listdir(base) if os.path.isdir(f"{base}/{d}")]
print(f"已安装（项目）: {installed}")

home = os.path.expanduser("~")
global_dir = f"{home}/.config/opencode/skills"
if os.path.isdir(global_dir):
    global_installed = [d for d in os.listdir(global_dir) if os.path.isdir(f"{global_dir}/{d}")]
    print(f"已安装（全局）: {global_installed}")
```

---

### 卸载技能（目录 + opencode.json 清理）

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

**Python（跨平台）**
```python
import os, shutil, json

name = "memory-tiering"
home = os.path.expanduser("~")

# 删除项目目录
proj_dir = f".opencode/skills/{name}"
if os.path.isdir(proj_dir):
    shutil.rmtree(proj_dir)
    print(f"  ✅ 已删除 {proj_dir}/")

# 删除全局目录
global_dir = f"{home}/.config/opencode/skills/{name}"
if os.path.isdir(global_dir):
    shutil.rmtree(global_dir)
    print(f"  ✅ 已删除全局安装")

# 清理 opencode.json
cfg_path = ".opencode/opencode.json"
if os.path.exists(cfg_path):
    cfg = json.load(open(cfg_path))
    if cfg.get("skills", {}).pop(name, None):
        json.dump(cfg, open(cfg_path, "w"), indent=2)
        print(f"  ✅ 已清理 opencode.json 中的 {name} 条目")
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

**Python（跨平台）**
```python
import os
path = os.path.expanduser("~/.config/opencode/skills")
print(os.path.isdir(path))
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

**处理链示例**（`skills-aiskillstore.raindrop-io-master-382970d` → `raindrop-io`）：

**Python（推荐）**
```python
import re, os

def extract_skill_name(dir_name, zip_name, frontmatter_name):
    """4 层回退 + 跨校验"""
    candidates = []

    # 1. 从目录名裁剪
    cleaned = dir_name
    cleaned = re.sub(r'-master-[a-f0-9]+$', '', cleaned)  # git hash
    cleaned = re.sub(r'-v?\d+\.\d+\.\d+$', '', cleaned)   # 版本号
    # 处理域名前缀: 以 . 分割取最后一段
    if '.' in cleaned:
        cleaned = cleaned.split('.')[-1]
    # 跳过常见前缀
    known_prefixes = ['skills-', 'skill-', 'github-', 'git-']
    for p in known_prefixes:
        if cleaned.startswith(p):
            cleaned = cleaned[len(p):]
            break
    candidates.append(cleaned)

    # 2. 从 zip 文件名裁剪
    base = os.path.basename(zip_name).replace('.zip', '')
    base = re.sub(r'-v?\d+\.\d+\.\d+$', '', base)
    candidates.append(base)

    # 3. frontmatter 保底
    candidates.append(frontmatter_name)

    # 选取第一个符合规则的
    for c in candidates:
        c = c.lower().replace(" ", "-")
        if re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', c):
            return c
    # 全都不合法则用 frontmatter name（强制修正）
    return frontmatter_name.lower().replace(" ", "-")
```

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

**Python**
```python
import os
tmp = ".opencode/.tmp"
skill_dirs = [d for d in os.listdir(tmp)
              if os.path.isfile(f"{tmp}/{d}/SKILL.md")]
# skill_dirs ≈ ['skill-a', 'skill-b', 'skill-c-2.0.0']
```

让用户选择安装哪些，然后逐个处理。每个技能安装前进行覆盖检测。

## 验证命令

### 检查命名合法性
```powershell
$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'
```
```python
import re
bool(re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', name))
```

### 检查文件完整性
```python
import os
name = "my-skill"
base = f".opencode/skills/{name}"
checks = [
    os.path.isfile(f"{base}/SKILL.md"),
    os.path.isfile(f"{base}/_meta.json") if os.path.exists(f"{base}/_meta.json") else True,
]
all(checks)
```
