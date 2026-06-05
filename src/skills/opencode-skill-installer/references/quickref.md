# 命令速查

| 操作 | PowerShell（Windows） | Python（跨平台） |
|------|----------------------|-------------------|
| 判断源类型（zip/目录） | `-not (Test-Path "<src>" -PathType Container)` | `os.path.isfile("<src>")`（zip 时为 True） |
| 解压 zip | `Expand-Archive -Path <zip> -DestinationPath .opencode/.tmp/` | `zipfile.ZipFile('<zip>').extractall('.opencode/.tmp')` |
| 检测 flat 结构（通用） | `Test-Path "<src>/SKILL.md"` | `os.path.isfile(f"{src}/SKILL.md")` |
| 检测 multi 结构（通用） | `Get-ChildItem "<src>/" -Dir \| Where Test-Path "$_/SKILL.md"` | `[d for d in os.listdir(src) if os.path.isfile(f"{src}/{d}/SKILL.md")]` |
| 检测配套 agent（通用） | `Test-Path "<src>/agents"` | `os.path.isdir(f"{src}/agents")` |
| 读取技能名（优先 frontmatter，回退 H1） | `($lines -match '^name: ') ?? ($lines -match '^# \S+') -replace '^# ','')` | `next((l.split(':')[1].strip() for l in lines if l.startswith('name:')), next((l[2:].strip() for l in lines if l.startswith('# ') and not l.startswith('## ')), ''))` |
| 命名规范化 | `$n.ToLower() -replace ' ', '-'` | `n.lower().replace(' ', '-')` |
| 验证命名 | `$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'` | `re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', name)` |
| 复制目录 | `Copy-Item src dst -Recurse` | `shutil.copytree(src, dst, dirs_exist_ok=True)` |
| 修改/创建 opencode.json（项目） | `ConvertFrom-Json → .skills.<n>="allow" → ConvertTo-Json` | `json.load → cfg["skills"][n]="allow" → json.dump` |
| 修改/创建 opencode.jsonc（全局） | 同上，路径换为 `$env:USERPROFILE\.config\opencode\opencode.jsonc` | 同上，路径换为 `os.path.expanduser("~/.config/opencode/opencode.jsonc")` |
| 安装位置选择 | `Read-Host "位置？(project/global)"` → 设 `$target` + `$cfgTarget` | `input("位置？")` → 设 `target` + `cfg_target` |
| 批量扫描 zip | `Get-ChildItem -Filter "*.zip"` | `glob.glob("*.zip")` |
| 列出已安装（项目） | `Get-ChildItem .opencode/skills/ -Directory` | `os.listdir(".opencode/skills/")` |
| 列出已安装（全局） | Windows: `$env:USERPROFILE\.config\opencode\skills\` — Linux: `$HOME/.config/opencode/skills/` | `os.listdir(os.path.expanduser("~/.config/opencode/skills/"))` |
| 卸载技能目录 | `Remove-Item .opencode/skills/<name>/ -Recurse -Force` | `shutil.rmtree(f".opencode/skills/{name}")` |
| 清理 opencode.json（项目） | `.skills.PSObject.Properties.Remove("<name>")` | `cfg["skills"].pop(name, None)` |
| 清理 opencode.jsonc（全局） | 同上，路径换为全局 `.jsonc` | 同上，路径换为 `f"{home}/.config/opencode/opencode.jsonc"` |
| 清理临时目录 | `Remove-Item .opencode/.tmp -Recurse -Force` | `shutil.rmtree(".opencode/.tmp")` |
