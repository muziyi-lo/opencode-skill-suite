# Doc Tests: SKILL.md Validation

RED/GREEN phase test procedures. Each test is an independent executable assertion.

## Test Suite Structure

```
tests/
└── validate_skill/
    ├── 01_file_exists.py
    ├── 02_frontmatter_format.py
    ├── 03_required_fields.py
    ├── 04_sections_exist.py
    ├── 05_description_quality.py
    ├── 06_rule_count.py
    └── 07_forbidden_patterns.py
```

Inline execution under `.opencode/.tmp/tests/` when no test directory exists.

## Key Patterns

Every test must:
1. Normalize line endings before processing: `content = raw.replace('\r\n', '\n')`
2. Use `re.DOTALL` flag for multi-line regex matching
3. Be self-contained (no dependency on other tests' parsed state)
4. Use ASCII-only output for encoding-safe terminal display

## Test Items

### T1: File Exists

```python
import os
path = "<target>/SKILL.md"
pass_ = os.path.isfile(path)
print(pass_)  # stdout: True/False
# Assert: pass_ is True
```

### T2: YAML Frontmatter Format

```python
import re
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
pass_ = bool(re.match(r'^---\n.*?\n---', c, re.DOTALL))
print(pass_)
# Assert: pass_ is True
# Debug: check first line is '---' and third line ends '---'
```

### T3: Required Fields

```python
import re, yaml
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
m = re.match(r'^---\n(.*?)\n---', c, re.DOTALL)
if not m:
    print(False)
    raise SystemExit(0)
data = yaml.safe_load(m.group(1))
required = ['name', 'slug', 'version', 'description']
missing = [k for k in required if k not in data]
pass_ = len(missing) == 0
if not pass_:
    print(f"Missing: {', '.join(missing)}")
print(pass_)
```

### T4: Required Sections

```python
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
checks_cn = ['## \u4f55\u65f6\u4f7f\u7528', '## \u6838\u5fc3\u89c4\u5219']
checks_en = ['## When to Use', '## Core Rules']
found_cn = sum(1 for s in checks_cn if s in c)
if found_cn >= 2:
    pass_ = True
else:
    found_en = sum(1 for s in checks_en if s in c)
    pass_ = found_en >= 2
if not pass_:
    print("Missing required sections (checked Chinese + English)")
print(pass_)
```

### T5: Description Quality

```python
import re, yaml
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
m = re.match(r'^---\n(.*?)\n---', c, re.DOTALL)
if not m:
    print(False)
    raise SystemExit(0)
data = yaml.safe_load(m.group(1))
desc = data.get('description', '')
wc = len(desc.split())
first = desc.split()[0] if desc else ''
pass_ = 10 <= wc <= 30
print(f"Words: {wc} | First: {first}")
print(pass_)
```

### T6: Rule Count

```python
import re
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
rc = len(re.findall(r'### \d+\.', c))
pass_ = 3 <= rc <= 7
print(f"Rules: {rc}")
print(pass_)
```

### T7: Forbidden Patterns

```python
with open("<target>/SKILL.md", encoding="utf-8") as f:
    c = f.read().replace('\r\n', '\n')
pat = ['quietly', 'secretly', 'automatically']
found = [p for p in pat if p in c.lower()]
pass_ = len(found) == 0
if not pass_:
    print(f"Found: {', '.join(found)}")
print(pass_)
```

## Execution

### Inline Runner (Python — Primary)

```python
import os, re, yaml

def read_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')

def test_file_exists(base):
    return os.path.isfile(os.path.join(base, 'SKILL.md'))

def test_frontmatter(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    return bool(re.match(r'^---\n.*?\n---', c, re.DOTALL))

def test_required_fields(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    m = re.match(r'^---\n(.*?)\n---', c, re.DOTALL)
    if not m: return False
    data = yaml.safe_load(m.group(1))
    return all(k in data for k in ['name','slug','version','description'])

def test_sections(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    checks_cn = ['## \u4f55\u65f6\u4f7f\u7528', '## \u6838\u5fc3\u89c4\u5219']
    if sum(1 for s in checks_cn if s in c) >= 2: return True
    checks_en = ['## When to Use', '## Core Rules']
    return sum(1 for s in checks_en if s in c) >= 2

def test_description_quality(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    m = re.match(r'^---\n(.*?)\n---', c, re.DOTALL)
    if not m: return False
    data = yaml.safe_load(m.group(1))
    desc = data.get('description', '')
    return 10 <= len(desc.split()) <= 30

def test_rule_count(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    rc = len(re.findall(r'### \d+\.', c))
    return 3 <= rc <= 7

def test_forbidden_patterns(base):
    c = read_file(os.path.join(base, 'SKILL.md'))
    pat = ['quietly', 'secretly', 'automatically']
    return not any(p in c.lower() for p in pat)

tests = [
    ('T1-FileExists',       test_file_exists),
    ('T2-Frontmatter',      test_frontmatter),
    ('T3-Fields',           test_required_fields),
    ('T4-Sections',         test_sections),
    ('T5-Description',      test_description_quality),
    ('T6-RuleCount',        test_rule_count),
    ('T7-Forbidden',        test_forbidden_patterns),
]

base = os.getcwd()
results = []
for name, fn in tests:
    p = fn(base)
    results.append((name, p))
    print(f"  {name:20s} {'[PASS]' if p else '[FAIL]'}")

ok = sum(1 for _, p in results if p)
print(f"Pass: {ok} / {len(tests)}")
```

### Inline Runner (PowerShell — Fallback)

```powershell
$path = "$PWD"
$tests = @(
    @{Name='T1-FileExists';   Script={ param($p) Test-Path "$p/SKILL.md" }}
    @{Name='T2-Frontmatter';  Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; $c-match'(?s)^---\n.*?\n---' }}
    @{Name='T3-Fields';       Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; if($c-match'(?s)^---\n(.*?)\n---'){$y=$Matches[1]}else{$false;return} $data=$y|ConvertFrom-Yaml; @('name','slug','version','description').Where({ -not ($data.PSObject.Properties.Name -contains $_) }).Count -eq 0 }}
    @{Name='T4-Sections';     Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; ($c-match[regex]::Escape('## 何时使用')-and$c-match[regex]::Escape('## 核心规则'))-or($c-match[regex]::Escape('## When to Use')-and$c-match[regex]::Escape('## Core Rules')) }}
    @{Name='T5-Description';  Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; if($c-match'(?s)^---\n(.*?)\n---'){$y=$Matches[1]}else{$false;return} $desc=($y-split"`n"|Where-Object{$_-match'^description: '})-replace'^description: ',''; ($desc-split'\s+').Count -ge 10 -and ($desc-split'\s+').Count -le 30 }}
    @{Name='T6-RuleCount';    Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; $rc=([regex]::Matches($c,'### \d+\.')).Count; $rc -ge 3 -and $rc -le 7 }}
    @{Name='T7-Forbidden';    Script={ param($p) $c=(Get-Content "$p/SKILL.md" -Raw)-replace"`r`n","`n"; $pat=@('quietly','secretly','automatically'); ($pat|Where-Object{$c-match$_}).Count -eq 0 }}
)
$results = foreach ($t in $tests) {
    $pass = & $t.Script $path
    [PSCustomObject]@{Test=$t.Name; Pass=$pass}
}
$results | Format-Table -AutoSize
$ok = ($results | Where-Object Pass).Count
Write-Host "Pass: $ok / $($tests.Count)"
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
