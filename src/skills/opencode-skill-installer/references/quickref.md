# 命令速查

| 操作 | PowerShell（Windows） | Python（跨平台） |
|------|----------------------|-------------------|
| 解压 zip | `Expand-Archive -Path <zip> -DestinationPath .opencode/.tmp/` | `zipfile.ZipFile('<zip>').extractall('.opencode/.tmp')` |
| 检测 flat 结构 | `Test-Path ".opencode/.tmp/SKILL.md"` | `os.path.isfile(".opencode/.tmp/SKILL.md")` |
| 检测 multi 结构 | `Get-ChildItem .opencode/.tmp/ -Dir \| Where Test-Path "$_/SKILL.md"` | `[d for d in os.listdir(t) if os.path.isfile(f"{t}/{d}/SKILL.md")]` |
| 检测配套 agent | `Test-Path .opencode/.tmp/agents` | `os.path.isdir(".opencode/.tmp/agents")` |
| 读取 frontmatter name | `(Get-Content SKILL.md -TotalCount 20) -match '^name: '` | `next(l for l in open('SKILL.md') if l.startswith('name:'))` |
| 命名规范化 | `$n.ToLower() -replace ' ', '-'` | `n.lower().replace(' ', '-')` |
| 验证命名 | `$name -match '^[a-z0-9]+(-[a-z0-9]+)*$'` | `re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', name)` |
| 复制目录 | `Copy-Item src dst -Recurse` | `shutil.copytree(src, dst, dirs_exist_ok=True)` |
| 修改/创建 opencode.json | `ConvertFrom-Json → .skills.<n>="allow" → ConvertTo-Json` | `json.load → cfg["skills"][n]="allow" → json.dump` |
| 批量扫描 zip | `Get-ChildItem -Filter "*.zip"` | `glob.glob("*.zip")` |
| 列出已安装（项目） | `Get-ChildItem .opencode/skills/ -Directory` | `os.listdir(".opencode/skills/")` |
| 列出已安装（全局） | Windows: `$env:USERPROFILE\.config\opencode\skills\` — Linux: `$HOME/.config/opencode/skills/` | `os.listdir(os.path.expanduser("~/.config/opencode/skills/"))` |
| 卸载技能目录 | `Remove-Item .opencode/skills/<name>/ -Recurse -Force` | `shutil.rmtree(f".opencode/skills/{name}")` |
| 清理 opencode.json | `.skills.PSObject.Properties.Remove("<name>")` | `cfg["skills"].pop(name, None)` |
| 清理临时目录 | `Remove-Item .opencode/.tmp -Recurse -Force` | `shutil.rmtree(".opencode/.tmp")` |
