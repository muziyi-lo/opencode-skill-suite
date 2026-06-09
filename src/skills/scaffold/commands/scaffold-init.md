---
description: 为新项目搭建完整 opencode 骨架（git init + opencode.json + AGENTS.md + skill-installer + self-improve + session 命令体系）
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

### 2. 运行脚本

所有机械操作（目录创建、文件写入、git init、技能复制）通过脚本完成，无需手动逐项执行：

```bash
node .opencode/skills/scaffold/scripts/scaffold.mjs <targetPath>
```

脚本自动产出：

```
<targetPath>/
├── .git/
├── AGENTS.md                ← 项目规则 + 自我改进体系
├── opencode.json            ← skill-installer + self-improve 已注册
└── .opencode/
    ├── commands/
    │   ├── session-start.md ← 新会话初始化
    │   ├── session-learn.md ← 知识记录
    │   └── session-end.md   ← 会话结束
    ├── learnings/
    │   ├── LEARNINGS.md
    │   └── ERRORS.md
    └── skills/
        ├── opencode-skill-installer/   ← 安装器
        └── self-improve/               ← 知识管理
```

### 3. 告知用户

```
✅ scaffold 完成：<targetPath>

下一步（进入目录后）：
1. 说 "/session-start" → 初始化工作区，加载技能
2. 说 "安装 xx 技能"   → 通过安装器装更多能力
```
