# Changelog — scaffold

## v3.0.0 (2026-06-18)

- **重构**: `cmdInit()` opencode.json 模板移除 `permission.skill` 嵌套对象（默认 `*:*:allow` 已覆盖）
- **重构**: `cmdUpdate()` 移除 `permission.skill.<name>` 注册补全逻辑
- **修复**: `cmdAudit()` 技能计数改为扫描 `.opencode/skills/` 目录，不再依赖无效的 `skills` 对象格式

## v2.1.0 (2026-06-17)

- 模板: AGENTS.md 核心约束表同步新增"决策升级"
- 审计: `cmdAudit()` requiredConstraints 同步新增"决策升级"

## v2.0.0 (2026-06-16)

- 重构: 内联模板机制改为实时复制 session 命令（废止 agentsMd 模板函数）
- 修复: scaffold init 缺少 agents/plugins 部署
- 修复: opencode.json 写入旧格式 `skills.<name>` 改为 `permission.skill.<name>`
- 审计: 新增完整审计模式（AGENTS.md + .opencode/ 结构 + opencode.json）

## v1.2.0 (2026-06-14)

- 修复: audit 检查过浅——逐条校验全部核心约束
- 新增: 修改 AGENTS.md 后提示重启会话

## v1.0.0 (2026-06-12)

- 架构: 三模式拆分（init + update + audit）
- 新增: `scaffold-init.md`、`scaffold-update.md`、`scaffold-audit.md` 命令
- 新增: `project-init-zh` 中文交互命令
- 修复: scaffold update 三防（结构守卫/命令同步/注册补全）

## v0.1.0 (2026-06-05)

- 初始版本: 基础项目骨架搭建
