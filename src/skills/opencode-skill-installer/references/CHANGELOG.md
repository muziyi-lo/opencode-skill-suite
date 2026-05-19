# Changelog — opencode-skill-installer

## [1.7.0] — 2025-05-15

### 新增

- **覆盖检测**：安装前检查目标目录是否已存在，询问覆盖或跳过，避免误覆盖
- **配套 Agent 安装**：解压目录下含 `agents/` 时自动复制 `.md` 到 `.opencode/agents/`，已存在时询问覆盖
- **卸载时 Agent 清理**：卸载技能后询问是否一并删除同名校 agent
- **安装位置选择**：支持用户选择安装到项目 (`project`) 或全局 (`global`) 路径
- **查询后安装**：批量扫描 zip 展示摘要后，支持一键跳转到安装流程

### 增强

- **4 层命名回退**：`_meta.json slug` → 解压目录名（裁剪版本/hash 后缀）→ zip 文件名 → frontmatter name，附跨校验
- **命名规范化**：自动大写转小写、空格转连字符、裁剪版本号后缀、处理域名前缀和 git hash 后缀
- **验证清单**：完整验证 SKILL.md 存在 / frontmatter name 可解析 / 命名合法 / _meta.json 无错 / agent 完整 / opencode.json 已配置
- **opencode.json 自动管理**：安装时自动创建/更新配置项为 `"allow"`，卸载时自动清理
- **多技能包支持**：正确识别 flat/single/multi 三种 zip 结构，一次性安装多个技能

### 修复

- 修复卸载时目录已删除但配置残留的问题
- 修复全局配置文件名 `.jsonc` 扩展名的正确处理
- 修复首次安装时 opencode.json 不存在的自动创建

### 文档

- 新增 `references/quickref.md` 命令速查表
- 新增 `references/workflows.md` 安装/查询/卸载工作流说明
- `setup.md` 完善密码令参考，PowerShell + Python 双语覆盖所有操作场景
- `SKILL.md` 新增常见陷阱表（14 条经验总结）

---

## [1.4.1] — 早期版本

基础安装/卸载/查询功能，单平台命令参考。
