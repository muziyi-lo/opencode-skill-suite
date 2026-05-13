# TDD 项目追踪模板

在当前工作目录的 `tdd-projects/` 下为每个技能项目创建此记忆文件。

## 文件位置

```
$PWD/tdd-projects/<技能名>/tdd-memory.json
```

## 数据结构

```json
{
  "project": "my-new-skill",
  "created": "2026-05-12",
  "version": "0.1.0",
  "cycle": {
    "current": "red",
    "history": [
      {
        "phase": "red",
        "tests": 7,
        "passed": 0,
        "failed": 7,
        "timestamp": "2026-05-12T10:00:00"
      },
      {
        "phase": "green",
        "tests": 7,
        "passed": 7,
        "failed": 0,
        "timestamp": "2026-05-12T10:15:00"
      },
      {
        "phase": "refactor",
        "testCases": 5,
        "passed": 3,
        "failed": 2,
        "passRate": 60,
        "timestamp": "2026-05-12T10:30:00"
      }
    ]
  },
  "iterations": [
    {
      "round": 1,
      "changes": "初始 prompt_template",
      "passRate": 60,
      "llmScore": 3.2
    },
    {
      "round": 2,
      "changes": "修改规则 2 措辞，精简描述",
      "passRate": 80,
      "llmScore": 4.1
    }
  ],
  "lastOutput": {
    "testResults": "4/5 passed (80%)",
    "failures": ["用例 3: description 超 25 词"],
    "nextAction": "修改 description 措辞，进入下一轮 RED"
  }
}
```

## 字段说明

| 字段 | 说明 |
|------|------|
| `cycle.current` | 当前阶段：red / green / refactor |
| `cycle.history` | 当前周期内的阶段记录 |
| `iterations` | 每个完整 TDD 迭代（一次 REFACTOR 后归零 cycle.history） |
| `lastOutput.testResults` | 最近的测试结果摘要 |
| `lastOutput.nextAction` | 下一步计划 |

## 使用方式

每个阶段转换后更新此记忆文件：

```powershell
$memPath = "$PWD/tdd-projects/$projectName/tdd-memory.json"
$mem = Get-Content $memPath | ConvertFrom-Json
$mem.cycle.current = "green"
$mem.cycle.history += @{
    phase = "green"
    tests = 7
    passed = 7
    failed = 0
    timestamp = (Get-Date -Format "o")
}
$mem | ConvertTo-Json -Depth 10 | Set-Content $memPath
```
