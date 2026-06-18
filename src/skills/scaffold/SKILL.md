---
name: scaffold
slug: scaffold
version: 3.0.0
description: 初始化、配置和部署 OpenCode 项目骨架，支持 git 仓库、技能注册和知识管理体系。
---

## 何时使用

- **创建模式**：用户需要搭建新 OpenCode 项目时，包括初始化 git 仓库、注册技能、建立知识管理基础
- **维护模式**：已部署项目需要更新技能到最新版本，含技能复制、命令同步和配置补全
- **审计模式**：已有项目的骨架健康检查（只读），验证 AGENTS.md、.opencode/ 结构、opencode.json 完整性

## 工作流程

1. 用户提供目标路径（留空则使用当前目录下新文件夹）
2. **询问开发环境**：项目语言、环境管理方案（conda/venv/uv 等）、版本要求
3. 询问是否安装 `doc-literacy`（文档格式统一技能）
4. 执行 `scaffold init <path> [doc-literacy]` 命令（脚本末尾自动 `git commit`，创建初始 checkpoint）
5. 产出后 AI 将步骤 2 的环境信息填入 AGENTS.md「技术栈」和「环境与命令」章节
6. 运行 `project-init-zh` 命令，用中文交互完成项目信息录入和 AGENTS.md 细化

## 维护工作流

已部署的项目需要更新技能时：

1. 目标路径必须具有 scaffold 产出结构（`.opencode/skills/` + `.opencode/opencode.json`），否则中止
2. **自动检测**：脚本扫描目标 `.opencode/skills/` 下的已安装目录，匹配 Factory 中的同名源
3. 可选 `[过滤器...]` 限制更新范围
4. **先干跑，再执行**：先执行 `--dry-run` 确认，无误后再执行
5. 脚本自动处理：
   - **技能目录**：复制 Factory 最新源到目标 `.opencode/skills/<name>/`
   - **session 命令**：从 `self-improve/commands/` 同步到目标 `.opencode/commands/`
   - **opencode.json**：补全缺失的技能注册条目
6. 脚本输出 JSON 报告，含版本对比与注册记录
7. 对更新的技能逐一运行 validate 验证完整性

**职责边界：scaffold 管骨架，installer 管技能。** scaffold update 只处理 Factory 源已有的技能和骨架配套文件。技能的命令同步、完整性验证归 installer 的职责范围。

## 审计模式

审计已有项目的骨架健康状态，只读不改：

1. 目标路径必须存在
2. 执行 `scaffold audit <path>` 命令
3. 脚本检查：AGENTS.md 完整性、.opencode/ 目录结构、opencode.json 合法性、learnings/ 配套文件
4. Markdown 表格输出审计结果
5. AI 根据 fail 项给出修复建议，但不自动修改

## 数据存储

| 路径 | 说明 |
|------|------|
| 创建命令 | `commands/scaffold-init.md` |
| 维护命令 | `commands/scaffold-update.md` |
| 审计命令 | `commands/scaffold-audit.md` |
| 部署脚本 | `scripts/scaffold.mjs`（init + update + audit 三模式） |
| AGENTS.md 模板 | `scripts/scaffold.mjs` 内联定义（专属产出，不属任何技能） |
| session 命令 | init/update 时从 `self-improve/commands/` 实时复制 |
| 技能安装 | init 委托 installer CLI `install --silent`（scaffold 只自举 installer） |

## 所需权限

| 权限 | 用途 |
|------|------|
| `write` | 创建目录、写文件 |
| `read` | 读取 skill-installer / self-improve 源目录 |
| `bash` | 执行 git init |

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 路径确认遗漏 | 未展示完整路径就执行，导致建错位置 | LRN-20260605-001：执行前必须展示完整路径并 y/N 确认 |
| 源目录静默跳过 | 技能源目录不存在时只打 ⚠️ 不报错中断 | 应 `process.exit(1)`，让用户先安装依赖技能 |
| CWD 依赖断裂 | `path.resolve('.opencode/skills')` 随工作目录变化 | 脚本内用 `__dirname` 构造绝对路径 |
| 目标目录已有同名技能 | 复制时直接覆盖不提示 | 复制前检查目标是否存在，询问是否覆盖 |
| **scaffold update 三缺一** | 只复制技能目录，漏了 session 命令同步和 opencode.json 注册 | update 必须同时处理：技能复制 + self-improve/commands/ 同步 + opencode.json 补全 |
| **update 传入不存在的技能名** | AI 把目标目录没有的技能名传给脚本，输出无关信息干扰判断 | update 自动检测目标已装技能，不接受外部技能列表；`[过滤器]` 仅限从已装技能中筛选 |
| **整理项目文件时破坏 opencode 结构** | 用户要求整理项目代码文件，AI 误认为重组整个仓库根目录，移动了 `.opencode/`、`AGENTS.md` 等基础设施 | 项目文件 = 用户自己的源码/脚本/产物；`.opencode/`、`AGENTS.md`、`pyproject.toml`、`.git/` 是项目骨架，不动 |
| **缺少 checkpoint** | 修改前不创建 commit，出错时无法 `git reset --hard` 回退 | 关键节点自动 checkpoint：init 后、修改前、修复后。半成品也要 commit，commit 是回滚后手不是发布 |
| **audit 检查过浅** | AGENTS.md 检查只用 `includes('核心约束' || '文档参照')` 判 pass，漏掉缺「全局审视」「分步确认」的项目 | 必须逐条校验全部 3 条通用约束（LRN-20260614-004） |
| **改完 AGENTS.md 未提示重启会话** | AI 修改 AGENTS.md 后继续用旧上下文对话，更新不生效 | 改完 AGENTS.md 后告知用户：执行 `/session-start` 刷新约束生效 |

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
