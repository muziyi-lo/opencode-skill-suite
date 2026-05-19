# Setup — opencode-skill-packager

## 前置条件

- PowerShell 5.0+（`Compress-Archive` 可用）或 Python 3.5+（`zipfile`）
- 技能目录包含有效的 SKILL.md（前端含 slug + version）

## 命令参考

### 读取 frontmatter slug 和 version

**PowerShell**
```powershell
$front = Get-Content "SKILL.md" -TotalCount 10
$slug = ($front -match '^slug: ')[0] -split ':\s*' | Select-Object -Last 1
$version = ($front -match '^version: ')[0] -split ':\s*' | Select-Object -Last 1
```

**Python**
```python
import re
with open("SKILL.md") as f:
    front = f.read(500)
slug = re.search(r'^slug:\s*(.+)', front, re.M).group(1)
version = re.search(r'^version:\s*(.+)', front, re.M).group(1)
```

### 更新 _meta.json

**Python（跨平台）**
```python
import json, time, os
meta_path = "path/to/skill/_meta.json"
meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
meta["slug"] = slug
meta["version"] = version
meta["publishedAt"] = int(time.time() * 1000)
json.dump(meta, open(meta_path, "w"), indent=2)
```

### 打包 zip

**PowerShell**
```powershell
$skillDir = "path/to/skill"
$destPath = "MySKILLs/$slug-$version.zip"
Get-ChildItem -Path $skillDir | Compress-Archive -DestinationPath $destPath -Force
```

**Python**
```python
import zipfile, os
with zipfile.ZipFile(f"MySKILLs/{slug}-{version}.zip", "w", zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(skill_dir):
        for f in files:
            full = os.path.join(root, f)
            zf.write(full, os.path.relpath(full, skill_dir))
```

### 移除旧包

**PowerShell**
```powershell
Remove-Item "MySKILLs/$slug-*.zip" -Force -ErrorAction SilentlyContinue
```

**Python**
```python
import glob, os
for old in glob.glob(f"MySKILLs/{slug}-*.zip"):
    os.remove(old)
```

### 验证 zip 内容

**Python**
```python
import json, re, zipfile
with zipfile.ZipFile(zip_path) as zf:
    names = zf.namelist()
    meta = json.loads(zf.read("_meta.json"))
    sm = zf.read("SKILL.md").decode("utf-8")
    sm_slug = re.search(r'^slug:\s*(.+)', sm, re.M).group(1)
    assert meta["slug"] == slug
    assert meta["version"] == version
    assert sm_slug == slug
    # 一致性验证通过
```

## 验证清单

- [ ] zip 文件名匹配 `{slug}-{version}.zip`
- [ ] _meta.json 的 slug/version 与文件名一致
- [ ] SKILL.md slug 与 _meta.json 一致
- [ ] 包内文件列表与源目录一致
- [ ] agents/（如有）已包含
