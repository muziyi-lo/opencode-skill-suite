# 设置 — Skill TDD Creator

集成指南与前置条件。

## 前置条件

- **PowerShell 7+**：测试脚本依赖 pwsh
- **可选：Python 3.8+**：若使用 Python 测试方式
- **可选：LLM 访问**：行为评估若使用真实模型需要 API 访问

## 初始步骤

1. 确认 `skill-tdd-creator` 技能已安装到 `.opencode/skills/`
2. 阅读 `SKILL.md` 了解 TDD 工作流
3. 阅读 `spec.md` 了解 SKILL.md 规范
4. 在当前工作目录创建 `tdd-projects/` 目录（参考 `memory-template.md`）

## 验证安装

```powershell
# 检查技能文件完整性
$base = ".opencode/skills/skill-tdd-creator"
$files = @("SKILL.md", "spec.md", "setup.md", "memory-template.md",
           "references/validation.md", "references/evaluation.md")
$missing = $files | Where-Object { -not (Test-Path "$base/$_") }
if ($missing.Count -eq 0) { "✅ 技能安装完整" }
else { "❌ 缺失: $($missing -join ', ')" }
```

## 新技能项目初始化

```powershell
# 创建新技能项目目录
$project = "$PWD/tdd-projects/my-new-skill"
New-Item -ItemType Directory -Path $project -Force | Out-Null

# 初始化测试目录
New-Item -ItemType Directory -Path "$project/tests" -Force | Out-Null

# 创建空的 SKILL.md
"---`n---" | Set-Content "$project/SKILL.md"

Write-Host "✅ 项目已创建: $project"
Write-Host "下一步: 进入 RED 阶段 — 从 references/validation.md 编写测试"
```
