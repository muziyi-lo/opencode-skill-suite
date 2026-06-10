# opencode-skill-installer/scripts/install.ps1
# 可复用安装函数集 — AI 调用此脚本处理机械操作，AI 负责决策与用户交互

function Test-SkillSource {
    param([string]$Path)

    $isZip = $Path -like '*.zip'
    $result = [PSCustomObject]@{
        Type         = if ($isZip) { 'zip' } else { 'directory' }
        IsFlat       = $false
        SkillDirs    = @()
        HasAgents    = $false
        HasCommands  = $false
        HasScripts   = $false
    }

    $tmpDir = $null
    if ($isZip) {
        $tmpDir = ".opencode/.tmp/detect_$([System.IO.Path]::GetRandomFileName())"
        Expand-Archive -Path $Path -DestinationPath $tmpDir -Force -ErrorAction Stop
        $basePath = $tmpDir
    } else {
        $basePath = $Path
    }

    $result.IsFlat = Test-Path -LiteralPath "$basePath/SKILL.md" -PathType Leaf
    $result.SkillDirs = @(
        Get-ChildItem -LiteralPath $basePath -Directory |
            Where-Object { Test-Path -LiteralPath "$_/SKILL.md" -PathType Leaf } |
            Select-Object -ExpandProperty FullName
    )
    $result.HasAgents = Test-Path -LiteralPath "$basePath/agents" -PathType Container
    $result.HasCommands = Test-Path -LiteralPath "$basePath/commands" -PathType Container
    $result.HasScripts = Test-Path -LiteralPath "$basePath/scripts" -PathType Container

    if ($tmpDir -and (Test-Path -LiteralPath $tmpDir)) {
        Remove-Item -LiteralPath $tmpDir -Recurse -Force
    }

    return $result
}

function Get-SkillName {
    param(
        [string]$SourceDir,
        [string]$ZipName = '',
        [string]$FrontmatterName = ''
    )

    $candidates = @()

    $cleaned = Split-Path -Leaf $SourceDir
    $cleaned = $cleaned -replace '-master-[a-f0-9]+$', ''
    $cleaned = $cleaned -replace '-v?\d+\.\d+\.\d+$', ''
    if ($cleaned -match '\.') { $cleaned = ($cleaned -split '\.')[-1] }
    foreach ($p in @('skills-', 'skill-', 'github-', 'git-')) {
        if ($cleaned -like "$p*") { $cleaned = $cleaned.Substring($p.Length); break }
    }
    $candidates += $cleaned

    if ($ZipName) {
        $base = [System.IO.Path]::GetFileNameWithoutExtension($ZipName)
        $base = $base -replace '-v?\d+\.\d+\.\d+$', ''
        $candidates += $base
    }

    if ($FrontmatterName) { $candidates += $FrontmatterName }

    foreach ($c in $candidates) {
        if (-not $c) { continue }
        $n = $c.ToLower() -replace ' ', '-'
        if ($n -match '^[a-z0-9]+(-[a-z0-9]+)*$') { return $n }
    }

    return ($FrontmatterName.ToLower() -replace ' ', '-')
}

function Get-SkillVersion {
    param([string]$MetaPath)

    if (-not (Test-Path -LiteralPath $MetaPath -PathType Leaf)) { return $null }
    try {
        $meta = Get-Content -LiteralPath $MetaPath -Raw | ConvertFrom-Json
        return $meta.version
    } catch { return $null }
}

function Compare-SkillVersion {
    param([string]$InstalledVersion, [string]$NewVersion)

    if (-not $InstalledVersion -or -not $NewVersion) { return 'unknown' }

    function Split-Version($v) {
        try { return @($v -split '\.' | ForEach-Object { [int]$_ }) }
        catch { return $null }
    }

    $p1 = Split-Version $InstalledVersion
    $p2 = Split-Version $NewVersion
    if (-not $p1 -or -not $p2) { return 'unknown' }

    $maxLen = [Math]::Max($p1.Count, $p2.Count)
    while ($p1.Count -lt $maxLen) { $p1 += 0 }
    while ($p2.Count -lt $maxLen) { $p2 += 0 }

    for ($i = 0; $i -lt $maxLen; $i++) {
        if ($p1[$i] -gt $p2[$i]) { return 'downgrade' }
        if ($p1[$i] -lt $p2[$i]) { return 'upgrade' }
    }
    return 'equal'
}

function Copy-SkillToTarget {
    param(
        [string]$SourcePath,
        [string]$TargetBase,
        [string]$SkillName
    )

    $target = Join-Path $TargetBase $SkillName
    if (Test-Path -LiteralPath $target) {
        Remove-Item -LiteralPath $target -Recurse -Force
    }
    Copy-Item -Path $SourcePath -Destination $target -Recurse
    return $target
}

function Deploy-CommandFiles {
    param(
        [string]$SourceCommandsDir,
        [string]$Scope  # 'project' or 'global'
    )

    $cmdFiles = Get-ChildItem -LiteralPath $SourceCommandsDir -Filter '*.md'
    if (-not $cmdFiles) { return @() }

    if ($Scope -eq 'project') {
        $cmdTarget = ".opencode/commands"
    } else {
        $cmdTarget = "$env:USERPROFILE\.config\opencode\commands"
    }

    if (-not (Test-Path -LiteralPath $cmdTarget)) {
        New-Item -ItemType Directory -Path $cmdTarget -Force | Out-Null
    }

    $deployed = @()
    foreach ($cmd in $cmdFiles) {
        $dest = Join-Path $cmdTarget $cmd.Name
        if (Test-Path -LiteralPath $dest) {
            Write-Warning "命令已存在: $($cmd.Name) — 等待 AI 确认覆盖"
        }
        Copy-Item -Path $cmd.FullName -Destination $dest -Force
        $deployed += $cmd.Name
    }
    return $deployed
}

function Remove-DeployedCommands {
    param(
        [string[]]$CommandNames,
        [string]$Scope
    )

    if ($Scope -eq 'project') {
        $cmdDir = ".opencode/commands"
    } else {
        $cmdDir = "$env:USERPROFILE\.config\opencode\commands"
    }

    $removed = @()
    foreach ($name in $CommandNames) {
        $path = Join-Path $cmdDir $name
        if (Test-Path -LiteralPath $path -PathType Leaf) {
            Remove-Item -LiteralPath $path -Force
            $removed += $name
        }
    }
    return $removed
}

function Update-OpencodeConfig {
    param(
        [string]$SkillName,
        [string]$Scope,  # 'project' or 'global'
        [switch]$Remove
    )

    if ($Scope -eq 'project') {
        $cfgPath = ".opencode/opencode.json"
    } else {
        $cfgPath = "$env:USERPROFILE\.config\opencode\opencode.jsonc"
    }

    $cfg = @{}
    if (Test-Path -LiteralPath $cfgPath -PathType Leaf) {
        $cfg = Get-Content -LiteralPath $cfgPath -Raw | ConvertFrom-Json
        $cfg = ConvertTo-PSFHashtable $cfg
    }

    if (-not $cfg.skills) { $cfg.skills = @{} }

    if ($Remove) {
        $cfg.skills.Remove($SkillName)
    } else {
        $cfg.skills.$SkillName = 'allow'
    }

    if ($cfg.ContainsKey('agents')) {
        $removedAgents = $cfg['agents']
        $cfg.Remove('agents')
        Write-Warning "已移除 opencode.json 中无效的 agents 条目：$(ConvertTo-Json $removedAgents -Compress)"
        Write-Warning "代理通过 .opencode/agents/*.md 文件自动发现，无需在 opencode.json 中注册"
    }

    $cfg | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $cfgPath
}

function ConvertTo-PSFHashtable {
    param($InputObject)
    if ($InputObject -is [PSCustomObject]) {
        $hash = @{}
        $InputObject.PSObject.Properties | ForEach-Object {
            $hash[$_.Name] = ConvertTo-PSFHashtable $_.Value
        }
        return $hash
    } elseif ($InputObject -is [System.Collections.IList]) {
        return @($InputObject | ForEach-Object { ConvertTo-PSFHashtable $_ })
    } else {
        return $InputObject
    }
}

function Remove-SkillDirectory {
    param(
        [string]$SkillName,
        [string]$Scope  # 'project' or 'global'
    )

    if ($Scope -eq 'project') {
        $path = ".opencode/skills/$SkillName"
    } else {
        $path = "$env:USERPROFILE\.config\opencode\skills\$SkillName"
    }

    if (Test-Path -LiteralPath $path -PathType Container) {
        Remove-Item -LiteralPath $path -Recurse -Force
        return $true
    }
    return $false
}

function Get-InstalledSkills {
    param([string]$Scope)

    if ($Scope -eq 'project') {
        $base = ".opencode/skills"
    } else {
        $base = "$env:USERPROFILE\.config\opencode\skills"
    }

    if (-not (Test-Path -LiteralPath $base -PathType Container)) { return @() }

    return @(
        Get-ChildItem -LiteralPath $base -Directory |
            Where-Object { Test-Path -LiteralPath "$_/SKILL.md" -PathType Leaf } |
            Select-Object -ExpandProperty Name
    )
}

function Clear-TempDirectory {
    $tmp = ".opencode/.tmp"
    if (Test-Path -LiteralPath $tmp -PathType Container) {
        Remove-Item -LiteralPath $tmp -Recurse -Force
    }
}
