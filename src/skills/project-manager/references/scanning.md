# 项目扫描规则

## 工作空间根目录

扫描前必须确认工作空间根目录路径。可通过以下方式确定：
1. 读取当前会话的 AGENTS.md 中的路径信息
2. 用户明确指定
3. 常见路径推断（如 `{WorkspaceRoot}\`）

**禁止假设**根目录位置，始终先确认。

## 扫描策略

### 1. 识别项目目录

项目目录通常包含以下特征之一：
- 存在 `AGENTS.md` 文件
- 存在版本控制文件（`.git/`、`package.json`、`requirements.txt`、`Cargo.toml` 等）
- 存在源代码目录（`src/`、`lib/`、`app/` 等）

### 2. 排除规则

扫描时排除以下目录：
- `.git/`、`node_modules/`、`__pycache__/`、`.venv/`、`venv/`
- `bin/`、`build/`、`dist/`、`target/`、`out/`
- `.opencode/`（技能运行时目录）
- 隐藏文件（以 `.` 开头的文件/目录，除非是项目配置如 `.env.example`）

### 3. 输出格式

扫描结果以表格形式返回：

| 项目名 | 类型 | 关键文件 | 状态 |
|--------|------|----------|------|
| MyProject | Python | AGENTS.md, requirements.txt | Active |

### 4. 深度控制

- 默认扫描深度：1 层（仅直接子目录）
- 用户可指定深度：`scan depth=2` 会扫描子目录

## 项目元数据提取

从以下文件提取项目信息（优先级从高到低）：
1. `AGENTS.md` — 项目特定指令和命令
2. `package.json` / `pyproject.toml` / `Cargo.toml` — 项目名称、版本、脚本
3. `README.md` — 项目描述（如果存在）
