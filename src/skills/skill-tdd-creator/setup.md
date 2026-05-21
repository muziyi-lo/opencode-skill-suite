# 设置 — Skill TDD Creator

集成指南与前置条件。

## 前置条件

- **Python 3.8+**：测试脚本依赖 python（推荐，所有测试使用 Python 实现）
- **可选：PowerShell 7+**：若使用 PowerShell 运行测试（作为 Python 的 fallback）
- **可选：LLM 访问**：行为评估若使用真实模型需要 API 访问

## 初始步骤

1. 确认 `skill-tdd-creator` 技能已安装到 `.opencode/skills/`
2. 阅读 `SKILL.md` 了解 TDD 工作流
3. 阅读 `spec.md` 了解 SKILL.md 规范
4. 在当前工作目录创建 `tdd-projects/` 目录（参考 `memory-template.md`）

## 验证安装

```python
import os
base = ".opencode/skills/skill-tdd-creator"
files = ["SKILL.md", "spec.md", "setup.md", "memory-template.md",
         "references/validation.md", "references/evaluation.md"]
missing = [f for f in files if not os.path.isfile(os.path.join(base, f))]
if not missing:
    print("Skill installation complete")
else:
    print(f"Missing: {', '.join(missing)}")
```

## 新技能项目初始化

```python
import os
project = "tdd-projects/my-new-skill"
os.makedirs(project, exist_ok=True)
os.makedirs(f"{project}/tests", exist_ok=True)
with open(f"{project}/SKILL.md", "w") as f:
    f.write("---\n---\n")
print(f"Project created: {project}")
print("Next: enter RED phase — write tests from references/validation.md")
```
