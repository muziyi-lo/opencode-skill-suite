# Deploy skills + agents from suite (source of truth) to .opencode/ (runtime)
# Run from SKILLs project root: pwsh opencode-skill-suite/scripts/deploy-to-runtime.ps1

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$srcSkills = Join-Path $root "opencode-skill-suite\src\skills"
$srcAgents = Join-Path $root "opencode-skill-suite\src\agents"
$dstSkills = Join-Path $root ".opencode\skills"
$dstAgents = Join-Path $root ".opencode\agents"

# Pre-check: ensure .opencode/ exists (OpenCode runtime required)
if (-not (Test-Path "$root\.opencode")) {
    Write-Host "⚠ 目标项目尚无 .opencode/，OpenCode 运行时未初始化" -ForegroundColor Yellow
    Write-Host "  脚本将为你创建 .opencode/skills/ 和 .opencode/agents/ 并部署内容，" -ForegroundColor Yellow
    Write-Host "  但技能暂时不可用——需要先初始化 OpenCode 环境。" -ForegroundColor Yellow
    $confirm = Read-Host "  是否继续？(y/N)"
    if ($confirm -ne 'y' -and $confirm -ne 'Y') {
        Write-Host "已取消。请先初始化 OpenCode 环境后重试。" -ForegroundColor Red
        exit 1
    }
    Write-Host "  → 继续部署，完成后请记得初始化 OpenCode" -ForegroundColor Yellow
}

# Deploy skills
Write-Host "Deploying skills..." -ForegroundColor Cyan
Get-ChildItem $srcSkills -Directory | ForEach-Object {
    $target = Join-Path $dstSkills $_.Name
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Get-ChildItem $_.FullName | Copy-Item -Destination $target -Recurse -Force
    Write-Host "  ✔ $($_.Name)" -ForegroundColor Green
}

# Deploy agents
Write-Host "Deploying agents..." -ForegroundColor Cyan
if (Test-Path $srcAgents) {
    New-Item -ItemType Directory -Path $dstAgents -Force | Out-Null
    Get-ChildItem "$srcAgents\*.md" | Copy-Item -Destination $dstAgents -Force
    Get-ChildItem "$srcAgents\*.md" | ForEach-Object { Write-Host "  ✔ $($_.Name)" -ForegroundColor Green }
}

Write-Host "Deploy complete." -ForegroundColor Cyan
