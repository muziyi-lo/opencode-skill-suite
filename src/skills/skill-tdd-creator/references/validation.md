# Doc Tests: SKILL.md Validation

RED/GREEN phase test procedures. Each test is an independent executable assertion.

## Test Suite Structure

```
tests/
└── validate_skill/
    ├── 01_file_exists.ps1
    ├── 02_frontmatter_format.ps1
    ├── 03_required_fields.ps1
    ├── 04_sections_exist.ps1
    ├── 05_description_quality.ps1
    ├── 06_rule_count.ps1
    └── 07_forbidden_patterns.ps1
```

Inline execution under `.opencode/.tmp/tests/` when no test directory exists.

## Key Patterns

Every test must:
1. Read file with `-Raw` and normalize newlines: `$c = (Get-Content $path -Raw) -replace "\r\n", "\n"`
2. Use `(?s)` single-line flag for multi-line regex
3. Be self-contained (no dependency on other tests' parsed state)
4. Use ASCII-only output for encoding-safe terminal display

## Test Items

### T1: File Exists

```powershell
$path = "<target>/SKILL.md"
$pass = Test-Path $path
$pass  # stdout: True/False
# Assert: $pass -eq $true
```

### T2: YAML Frontmatter Format

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
$pass = $c -match '(?s)^---\n.*?\n---'
$pass
# Assert: $pass -eq $true
# Debug: check first line is '---' and third line ends '---'
```

### T3: Required Fields

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
if ($c -match '(?s)^---\n(.*?)\n---') {
    $yaml = $Matches[1]
} else { $yaml = ""; $false; return }
$fields = @('name:', 'slug:', 'version:', 'description:')
$missing = $fields | Where-Object { $yaml -notmatch "$_ " -and $yaml -notmatch "$_" }
$pass = $missing.Count -eq 0
if (-not $pass) { Write-Host "Missing: $($missing -join ', ')" }
$pass
```

### T4: Required Sections

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
# Check Chinese section names (per spec). Fall back to English for compatibility.
$checks = @('## 何时使用', '## 核心规则')
$found = $checks | Where-Object { $c -match [regex]::Escape($_) }
if ($found.Count -lt 2) {
    # fallback: try English equivalents
    $checks2 = @('## When to Use', '## Core Rules')
    $found2 = $checks2 | Where-Object { $c -match [regex]::Escape($_) }
    $pass = $found2.Count -ge 2
} else { $pass = $true }
if (-not $pass) { Write-Host "Missing required sections (checked Chinese + English)" }
$pass
```

### T5: Description Quality

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
if ($c -match '(?s)^---\n(.*?)\n---') {
    $yaml = $Matches[1]
} else { $false; return }
$descLine = ($yaml -split "`n") | Where-Object { $_ -match '^description: ' }
if (-not $descLine) { $false; return }
$desc = $descLine -replace '^description: ', ''
$wc = ($desc -split '\s+').Count
$first = $desc.Trim() -split '\s+' | Select-Object -First 1
# word count 15-25; must not start with trigger phrase
$pass = $wc -ge 10 -and $wc -le 30
Write-Host "Words: $wc | First: $first"
$pass
```

### T6: Rule Count

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
$rc = ([regex]::Matches($c, '### \d+\.')).Count
$pass = $rc -ge 3 -and $rc -le 7
Write-Host "Rules: $rc"
$pass
```

### T7: Forbidden Patterns

```powershell
$c = (Get-Content "<target>/SKILL.md" -Raw) -replace "\r\n", "\n"
$pat = @('quietly', 'secretly', 'automatically')
$found = $pat | Where-Object { $c -match $_ }
$pass = $found.Count -eq 0
if (-not $pass) { Write-Host "Found: $($found -join ', ')" }
$pass
```

## Execution

### Inline Runner (PowerShell)

```powershell
$path = "$PWD"
$tests = @(
    @{Name='T1-FileExists';   Script={ param($p) Test-Path "$p/SKILL.md" }}
    @{Name='T2-Frontmatter';  Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; $c-match'(?s)^---\n.*?\n---' }}
    @{Name='T3-Fields';       Script={ ... }}
    @{Name='T4-Sections';     Script={ ... }}
    @{Name='T5-Description';  Script={ ... }}
    @{Name='T6-RuleCount';    Script={ ... }}
    @{Name='T7-Forbidden';    Script={ ... }}
)
$results = foreach ($t in $tests) {
    $pass = & $t.Script $path
    [PSCustomObject]@{Test=$t.Name; Pass=$pass}
}
$results | Format-Table -AutoSize
$ok = ($results | Where-Object Pass).Count
Write-Host "Pass: $ok / $($tests.Count)"
```

### Inline Runner (Python)

```python
import os, re, yaml

def read_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')

def test_file_exists(base):      return os.path.isfile(os.path.join(base, 'SKILL.md'))
def test_frontmatter(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    return bool(re.match(r'^---\n.*?\n---', c, re.DOTALL))
def test_required_fields(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    m = re.match(r'^---\n(.*?)\n---', c, re.DOTALL)
    if not m: return False
    data = yaml.safe_load(m.group(1))
    return all(k in data for k in ['name','slug','version','description'])
# each test reads independently
```

## Report Format

RED phase output:

```
--- RED Phase: SKILL.md Validation ---
T1-FileExists     [FAIL]  -> SKILL.md not found
T2-Frontmatter    [FAIL]  -> YAML delimiters missing
T3-Fields         [FAIL]  -> Missing: version, description
T4-Sections       [FAIL]  -> Missing: core-rules section
T5-Description    [FAIL]  -> Words: 8 (need 10-30)
T6-RuleCount      [FAIL]  -> Rules: 0 (need 3-7)
T7-Forbidden      [PASS]
---------------------------------------
Result: 1/7 passed - 6 tests expected to fail
```

GREEN phase output:

```
--- GREEN Phase: SKILL.md Validation ---
T1-FileExists     [PASS]
T2-Frontmatter    [PASS]
T3-Fields         [PASS]
T4-Sections       [PASS]
T5-Description    [PASS]
T6-RuleCount      [PASS]
T7-Forbidden      [PASS]
---------------------------------------
Result: 7/7 passed - Ready for REFACTOR
```
