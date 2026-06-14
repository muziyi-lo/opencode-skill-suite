---
description: 为新项目搭建完整 opencode 骨架（git init + AGENTS.md + .opencode/opencode.json + skill-installer + self-improve + session 命令体系）
---

为新目录初始化 opencode 完整项目骨架。产出包含让 opencode 识别为独立项目、具备"安装一切能力"的安装器、以及自我改进知识管理体系的完整文件集。

**触发方式**：用户说"搭个新项目"、"创建项目骨架"、"scaffold init my-app"等。`$ARGUMENTS` 可含目标路径（默认在当前目录创建 `my-project`）。

## Workflow

### 1. 确定目标路径

```
$ARGUMENTS 含路径 → 目标路径 = $ARGUMENTS
$ARGUMENTS 为空  → 在当前目录创建 my-project/
```

验证目标路径不存在（或为空），否则询问用户是否覆盖。

**⚠️ 执行前必须向用户展示完整路径并确认：**
- 目标: `<targetPath>`
- 确认创建？(y/N)

用户确认后再进入下一步。

### 2. 询问开发环境

在执行前收集项目环境偏好，写入 AGENTS.md：

```markdown
项目语言/类型？
> Python / Node.js / Rust / 其他

如 Python：环境管理方案？
> conda / venv / pipenv / uv

版本要求？
> Python 3.13 / 3.12 / Node 20 / 22
```

记录后进入下一步，脚本执行完毕后 AI 自动将答案填入 AGENTS.md。

### 3. 询问文档技能

```markdown
安装文档格式统一技能 (doc-literacy)？可让项目文档带 UUID 元数据，跨项目可链接。
[y/N]
```

用户同意 → 后续脚本命令追加 `doc-literacy`

### 4. 运行脚本

所有机械操作通过脚本完成：

```bash
node .opencode/skills/scaffold/scripts/scaffold.mjs <targetPath> [doc-literacy]
```

脚本自动产出：

```
<targetPath>/
├── .git/
├── AGENTS.md                ← 项目规则 + 自我改进体系
└── .opencode/
    ├── opencode.json        ← skill-installer + self-improve (+ doc-literacy) 已注册
    ├── commands/
    │   ├── session-start.md    ← 新会话初始化
    │   ├── session-learn.md    ← 知识记录
    │   ├── session-diagnose.md ← 会话诊断
    │   └── session-end.md      ← 会话结束
    ├── learnings/
    │   ├── LEARNINGS.md
    │   └── ERRORS.md
    └── skills/
        ├── opencode-skill-installer/   ← 安装器
        ├── opencode-self-improve/               ← 知识管理
        └── doc-literacy/               ← 文档格式统一（可选）
```

### 5. 补全 AGENTS.md

脚本执行后，AI 将 step 2 收集的环境信息填入 AGENTS.md：
- 更新「技术栈」行（如 `Python 3.13 (conda env Python313), pytest`）
- 更新「环境与命令」中的开发命令（`conda run -n Python313` 等）

### 6. 告知用户

```
✅ scaffold 完成：<targetPath>

下一步（进入目录后）：
1. 说 "/session-start" → 加载新 AGENTS.md 约束和技能（必须，否则更新不生效）
2. 说 "安装 xx 技能"   → 通过安装器装更多能力
```
