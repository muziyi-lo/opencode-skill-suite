# Setup (Python — Linux/macOS/WSL)

本文件包含 `setup.md` 中所有 Python 命令的独立版本，供 Linux/macOS/WSL 环境使用。Windows 用户参照 `setup.md` 中的 PowerShell 命令。

---

## 解压 zip 到项目临时目录

```python
import zipfile
with zipfile.ZipFile("path/to/skills.zip") as zf:
    zf.extractall(".opencode/.tmp")
```

---

## 检测 zip 结构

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

# 配套命令
has_commands = os.path.isdir(f"{tmp}/commands")
```

---

## 读取 _meta.json 获取 slug

```python
import json
meta = json.load(open(".opencode/.tmp/_meta.json"))
slug = meta["slug"]
```

---

## 从文件名裁剪版本号

```python
import re
raw = "memory-tiering-1.0.0"
clean = re.sub(r'-v?\d+\.\d+\.\d+$', '', raw)

# 裁剪 git commit hash 后缀
raw2 = "skills-aiskillstore.raindrop-io-master-382970d"
clean2 = re.sub(r'-master-[a-f0-9]+$', '', raw2)
```

---

## 命名规范化（小写 + 空格处理 + 格式校验）

```python
import re
raw = "Project Manager"
normalized = raw.lower().replace(" ", "-")

# 校验
bool(re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', normalized))
```

---

## 读取 SKILL.md 中的名称

```python
import re

with open("SKILL.md") as f:
    lines = f.readlines()[:20]

# 优先 frontmatter name:
name = None
for line in lines:
    if line.startswith("name:"):
        name = line.split(":", 1)[1].strip()
        break

# 回退到 H1 标题
if not name:
    for line in lines:
        if line.startswith("# ") and not line.startswith("## "):
            name = line[2:].strip()
            break

# 更新 name — 仅当有 frontmatter 时
if name:
    new_name = name.lower().replace(" ", "-")
    has_fm = any(l.startswith("name:") for l in open("SKILL.md").readlines()[:3])
    if has_fm:
        with open("SKILL.md") as f:
            all_lines = f.readlines()
        for i, line in enumerate(all_lines):
            if line.startswith("name:"):
                all_lines[i] = f"name: {new_name}\n"
                break
        with open("SKILL.md", "w") as f:
            f.writelines(all_lines)
```

---

## 重命名目录

```python
import os
os.rename("old-name", "new-name")
```

---

## 复制目录

```python
import shutil
shutil.copytree("source", "target", dirs_exist_ok=True)
```

---

## 复制命令文件

```python
import os, shutil, glob

cmd_files = glob.glob("source/commands/*.md")

home = os.path.expanduser("~")
cmd_target = ".opencode/commands" if location == "project" else f"{home}/.config/opencode/commands"
os.makedirs(cmd_target, exist_ok=True)

for cmd in cmd_files:
    dest = os.path.join(cmd_target, os.path.basename(cmd))
    if os.path.exists(dest):
        overwrite = input(f"命令 {os.path.basename(cmd)} 已存在，覆盖？(y/N): ").strip().lower()
        if overwrite == 'y':
            shutil.copy2(cmd, dest)
    else:
        shutil.copy2(cmd, dest)
```

---

## 修改或创建 opencode.json / opencode.jsonc

```python
import json, os
cfg_path = ".opencode/opencode.json"
name = "my-skill"

cfg = json.load(open(cfg_path)) if os.path.exists(cfg_path) else {}
cfg.setdefault("skills", {})[name] = "allow"
# 清除无效的 agents 条目（代理通过 .opencode/agents/*.md 自动发现）
if "agents" in cfg:
    removed = cfg.pop("agents")
    print(f"⚠️ 已移除无效的 agents 条目：{json.dumps(removed)}")
    print("⚠️ 代理通过 .opencode/agents/*.md 文件自动发现，无需在 opencode.json 中注册")
json.dump(cfg, open(cfg_path, "w"), indent=2)
```

---

## 安装位置选择

```python
import os

location = input("安装位置？(project/global) [project]: ").strip().lower()
if not location:
    location = "project"

if location == "project":
    target = ".opencode/skills"
    cfg_target = ".opencode/opencode.json"
else:
    home = os.path.expanduser("~")
    target = f"{home}/.config/opencode/skills"
    cfg_target = f"{home}/.config/opencode/opencode.jsonc"

os.makedirs(target, exist_ok=True)
```

---

## 读取版本（安装版 vs 新版）

```python
import os, json, re

def semver_cmp(v1, v2):
    if not v1 or not v2:
        return "unknown"
    try:
        p1 = [int(x) for x in str(v1).split('.')]
        p2 = [int(x) for x in str(v2).split('.')]
        max_len = max(len(p1), len(p2))
        p1 += [0] * (max_len - len(p1))
        p2 += [0] * (max_len - len(p2))
        for a, b in zip(p1, p2):
            if a > b: return "downgrade"
            if a < b: return "upgrade"
        return "equal"
    except (ValueError, AttributeError):
        return "unknown"

installed_meta = f".opencode/skills/{name}/_meta.json"
installed_version = None
if os.path.exists(installed_meta):
    meta = json.load(open(installed_meta))
    installed_version = meta.get("version")

new_meta = ".opencode/.tmp/_meta.json"
new_version = None
if os.path.exists(new_meta):
    meta = json.load(open(new_meta))
    new_version = meta.get("version")

result = semver_cmp(installed_version, new_version)
labels = {
    "upgrade": f"⬆ 升级: v{installed_version} → v{new_version}",
    "downgrade": f"⬇ 降级: v{installed_version} → v{new_version}",
    "equal": f"🔄 重装: v{new_version}（相同版本）",
    "unknown": f"📦 覆盖: 无法对比版本",
}
print(labels.get(result, "📦 覆盖"))
```

---

## 清理临时目录

```python
import shutil, os
if os.path.exists(".opencode/.tmp"):
    shutil.rmtree(".opencode/.tmp")
```

---

## 预览单个 zip 内容

```python
import zipfile, os, shutil, re, json

zip_path = "raindrop-io.zip"
tmp = f".opencode/.tmp/query/{os.path.basename(zip_path).replace('.zip','')}"

with zipfile.ZipFile(zip_path) as zf:
    zf.extractall(tmp)

if os.path.isfile(f"{tmp}/SKILL.md"):
    with open(f"{tmp}/SKILL.md") as f:
        for line in f.readlines()[:20]:
            if line.startswith("name:"):
                name = line.split(":",1)[1].strip()
            if line.startswith("description:"):
                desc = line.split(":",1)[1].strip()
else:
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

## 批量扫描目录下所有 zip

```python
import os, glob, zipfile, shutil

for zip_path in sorted(glob.glob("*.zip")):
    print(f"=== {os.path.basename(zip_path)} ===")
    tmp = f".opencode/.tmp/query/{os.path.basename(zip_path).replace('.zip','')}"
    try:
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(tmp)
    except Exception:
        print("  ❌ 无法识别（文件损坏）")
    if os.path.exists(tmp):
        shutil.rmtree(tmp)
```

---

## 列出已安装技能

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

## 卸载技能

```python
import os, shutil, json

name = "memory-tiering"
home = os.path.expanduser("~")

proj_dir = f".opencode/skills/{name}"
if os.path.isdir(proj_dir):
    shutil.rmtree(proj_dir)
    print(f"  ✅ 已删除 {proj_dir}/")

global_dir = f"{home}/.config/opencode/skills/{name}"
if os.path.isdir(global_dir):
    shutil.rmtree(global_dir)
    print(f"  ✅ 已删除全局安装")

cfg_path = ".opencode/opencode.json"
if os.path.exists(cfg_path):
    cfg = json.load(open(cfg_path))
    if cfg.get("skills", {}).pop(name, None):
        json.dump(cfg, open(cfg_path, "w"), indent=2)
        print(f"  ✅ 已清理 opencode.json 中的 {name} 条目")

cfg_path_global = f"{home}/.config/opencode/opencode.jsonc"
if os.path.exists(cfg_path_global):
    cfg = json.load(open(cfg_path_global))
    if cfg.get("skills", {}).pop(name, None):
        json.dump(cfg, open(cfg_path_global, "w"), indent=2)
        print(f"  ✅ 已清理全局 opencode.jsonc 中的 {name} 条目")
```

---

## 测试全局目录是否存在

```python
import os
path = os.path.expanduser("~/.config/opencode/skills")
print(os.path.isdir(path))
```

---

## 命名规范化（提取技能名）

```python
import re, os

def extract_skill_name(dir_name, zip_name, frontmatter_name):
    candidates = []
    cleaned = dir_name
    cleaned = re.sub(r'-master-[a-f0-9]+$', '', cleaned)
    cleaned = re.sub(r'-v?\d+\.\d+\.\d+$', '', cleaned)
    if '.' in cleaned:
        cleaned = cleaned.split('.')[-1]
    known_prefixes = ['skills-', 'skill-', 'github-', 'git-']
    for p in known_prefixes:
        if cleaned.startswith(p):
            cleaned = cleaned[len(p):]
            break
    candidates.append(cleaned)
    base = os.path.basename(zip_name).replace('.zip', '')
    base = re.sub(r'-v?\d+\.\d+\.\d+$', '', base)
    candidates.append(base)
    candidates.append(frontmatter_name)
    for c in candidates:
        c = c.lower().replace(" ", "-")
        if re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', c):
            return c
    return frontmatter_name.lower().replace(" ", "-")
```

---

## 多技能场景检测

```python
import os
tmp = ".opencode/.tmp"
skill_dirs = [d for d in os.listdir(tmp)
              if os.path.isfile(f"{tmp}/{d}/SKILL.md")]
```

---

## 验证：命名合法性

```python
import re
bool(re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', name))
```

---

## 验证：文件完整性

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
