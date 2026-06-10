# 命令速查

| 操作 | 方式 |
|------|------|
| 检测源结构（zip/flat/multi/agent/命令/scripts） | `Test-SkillSource -Path <path>` |
| 提取并规范技能名 | `Get-SkillName -SourceDir <dir> -ZipName <zip> -FrontmatterName <name>` |
| 读取版本 | `Get-SkillVersion -MetaPath <path>` |
| 版本对比 | `Compare-SkillVersion -InstalledVersion <v1> -NewVersion <v2>` |
| 复制技能到目标 | `Copy-SkillToTarget -SourcePath <src> -TargetBase <base> -SkillName <name>` |
| 部署命令文件 | `Deploy-CommandFiles -SourceCommandsDir <dir> -Scope <project\|global>` |
| 清理已部署命令 | `Remove-DeployedCommands -CommandNames <names[]> -Scope <project\|global>` |
| 更新 opencode.json[c]（自动清理无效的 agents 条目） | `Update-OpencodeConfig -SkillName <name> -Scope <project\|global> [-Remove]` |
| 卸载技能目录 | `Remove-SkillDirectory -SkillName <name> -Scope <project\|global>` |
| 列出已安装技能 | `Get-InstalledSkills -Scope <project\|global>` |
| 清理临时目录 | `Clear-TempDirectory` |

> 用法：`. .opencode/skills/opencode-skill-installer/scripts/install.ps1` 加载所有函数。
>
> Linux/macOS/WSL 用户参考 `setup-python.md` 中的 Python 命令。
