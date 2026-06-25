# Changelog — opencode-skill-installer

## v3.0.3 (2026-06-25)

- **安全**: `extractZip` PowerShell 命令注入修复—zipPath 单引号转义（`escapePS`），消除命令逃逸风险（🔴 审查发现）
- **修复**: `deployCommandFiles` 单文件模式加 `.md` 扩展名校验，非 `.md` 文件不部署（🟠 审查发现）
- **修复**: `verifyInstall` `_meta.json` 缺失时判 pass → 必须存在且可读（🟡 审查发现）
- **修复**: `extractZip` 重试前清理目标目录，防止部分解压污染（🟡 审查发现）
- **元数据**: `_meta.json` 补 `requires: ["read"]`；SKILL.md frontmatter 补 `license: MIT`，同步 v3.0.3（🟡 审查发现）
- **文档**: §0 命令列表精简为速览+指引到 quickref.md，减少重复维护（🟠 审查发现）

## v3.0.2 (2026-06-24)

- **修复**: `syncDeployedFiles` 源目录不存在时静默返回空 → 加 stderr `[WARN]` 输出路径，AI 立即感知路径错误
- **文档**: §0 命令示例 CWD 矛盾 — `node scripts/install.mjs` 强迫 CWD=安装器目录，与"假设 CWD=项目根"冲突。改为 `<installer>/scripts/install.mjs`，CWD 始终为项目根
- **审查**: AGENTS.md 审查修复 — SQL 查询从 45 行压缩为 1 行，目录结构表改为行为式路径，日志压缩为 1 行；共 159→107 行

## v3.0.1 (2026-06-24)

## v3.0.0 (2026-06-18)

- **重构**: `updateOpencodeConfig()` 不再写入 `permission.skill.<name> = "allow"`（默认 `*:*:allow` 已覆盖），仅保留旧格式清理
- **修复**: `verifyInstall()` 移除权限配置检查，改为仅验证文件完整性
- **修复**: `cleanStaleConfigEntries()` 改为清理 `permissions` 数组条目，修复对 `skills` 字段的错误 schema 假设
- **修复**: SKILL.md 权限表：`skills.io` → `skill`（不存在的键名），`write` → `edit`（Write 工具的正确权限键）
- **文档**: 更新 SKILL.md 步骤⑦ 和 setup.md FAQ，移除 V1 格式误导描述
- **审计修复**: `deployCommandFiles/deployPluginFiles` 加 `force` 参数，未 force 遇冲突返回冲突列表而非静默覆盖
- **审计修复**: `updateOpencodeConfig` 配置文件缺失时自动创建；agents/commands 清理仅随其他变更触发
- **审计修复**: `testSkillSource` zip 解压加 try/finally 防临时文件泄露；`buildSourceResult` readdirSync 加 try/catch
- **审计修复**: `copySkillToTarget` 加 `force` 参数，未 force 遇存在目录返回 conflict；`clearTempDirectory` 改用 `op()` 路径
- **修复**: `extractZip` 移除 `\\?\` 路径前缀（不兼容 PowerShell `Expand-Archive`），加 `-ExecutionPolicy Bypass` 解决模块自动加载被拦截问题（根因：`-NoProfile` 下执行策略阻止 `Microsoft.PowerShell.Archive` 模块加载）
- **增强**: `readConfigSafe()` 容错 JSON 尾部逗号，修复 AI 手动编辑 opencode.json 引入尾部逗号后 `update-config` 和 `clean-stale` 崩溃的问题
- **文档**: SKILL.md 步骤 ① 重写——明确 `test-skill-source` 为一站式 zip 解压+检测命令，消除"7z x 还是 testSkillSource"歧义（根源：AI 误读后手动解压到 `%TEMP%` 触发外部目录请求）
- **审计修复**: 全局替换 `src/install.mjs` → `scripts/install.mjs` 注释；SKILL.md §7d 文档同步代码
- **元数据**: `_meta.json` 新增 `requires` 字段
- **CLI**: `copy-skill`, `update-config`, `deploy-commands`, `deploy-plugins` 新增 CLI 入口，AI 不再需要 `node -e` 调用脚本函数（消除 Windows ESM import 路径踩坑）
- **简化**: §0a 外来包风险提示去掉审查选项接管（依赖外部技能不可靠），改为纯提醒+建议安装审查工具
- **修复**: `copy-skill` CLI `--target-base` 改为 `--scope`，消除 AI 手动计算路径导致的定位错误

## v2.11.1 (2026-06-17)

- 简化: §0a 去掉"受信/非受信"二分法，所有外来包一视同仁，安装前统一提示风险

## v2.11.0 (2026-06-17)

- 修复: 步骤⑦ 配置路径逻辑——优先更新已存在的 `.opencode/opencode.json`，均不存在才新建
- 陷阱: 新增"在根目录新建 opencode.json 而非更新已有 .opencode/opencode.json"
- 权限: 新增 `external_directory: ask` 声明（全局路径访问）
- 描述: 补充"卸载"功能
- 路径: 统一命令路径风格（相对路径 + CWD 注释）
- **自举**: 新增 `setTargetRoot()` + `op()` 机制，所有路径操作基于 targetRoot 而非硬编码 CWD
- **CLI**: 新增 `--target <path>` 全局选项，自举安装时指定目标项目根目录
- **安全**: 新增 §0a 外来包风险提示

## v2.9.1 (2026-06-16)

- 同步: AGENTS.md 约束更新与多技能对齐
- 修复: 配置清理与多项目兼容

## v2.8.0 (2026-06-15)

- 插件: 安装器支持插件部署（`plugins/` 目录复制）
- 脚本: 依赖安装步骤识别 `scripts/package.json`

## v2.5.1 (2026-06-12)

- 迁移: 从旧 `src/` 路径迁移到 `scripts/install.mjs`
- 修复: PowerShell 函数引用

## v2.5.0 (2026-06-11)

- `setup.md` 新增 FAQ 章节
- 安装流程新增依赖安装步骤

## v2.4.1 (2026-06-10)

- 迁移: PowerShell → Node.js 脚本
- 新增: verify CLI（verify-integrity + verify-install）
- 修复: Windows 路径处理
- 清理: `clean-stale` config 条目命令

## v2.3.0 (2026-06-09)

- 新增: §7a 源包完整性验证、§7b 安装后验证

## v2.0.0 (2026-06-07)

- 架构重写: 完整安装/升级/降级/卸载流程
- 新增: 技能名提取 5 层回退
- 新增: 版本对比 + slug 迁移检测

## v1.0.0 (2026-06-05)

- 初始版本: 基础安装与卸载
