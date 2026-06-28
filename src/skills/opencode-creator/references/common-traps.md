# 常见陷阱

| 陷阱 | 失败原因 | 修复方法 |
|------|----------|----------|
| 解释 X 是什么 | 模型已经知道 | 解释何时以及如何使用 |
| 描述中使用"当……时使用" | 浪费字符 | 只使用行为动词 |
| 描述中使用关键词列表 | 看起来像垃圾信息 | 一句简洁的话 |
| 内联模板 | 使 SKILL.md 臃肿 | 单独文件 |
| 模糊的"观察"指令 | 会被标记为可疑 | 明确具体的观察数据 |
| 未声明就创建文件 | 安全风险 | 添加数据存储部分 |
| bash 绕过只读 | `bash: allow` 可绕过 `write/edit: deny`（通过 PowerShell Set-Content/Out-File/Remove-Item 间接写入） | **纯只读** agent 必须设 `bash: deny`（例外：若 bash 仅运行只读脚本且 prompt 中禁止写入命令，可接受 `bash: allow` + `edit: deny`，见 `checklists.md` §Agent 权限 例外条款）。**分析+输出** agent（需持久化报告）可用 `bash: allow` + prompt 中禁止写文件类命令（Set-Content/Out-File/Remove-Item）的约束模式 |
| task 委托绕过 | `task: allow` 可委托 `general` agent（有 bash+edit 全权限）执行命令和写操作 | 约束中显式禁止 task 用于越权操作。纯只读 agent 委托只读分析代理（如 explore、vision）属于正常功能委托，不视为越权。分析+输出 agent 委托子分析代理（如 explore、thinker）同样合法。**不要**用委托 general 替代自身的编辑能力——委托全权限代理比直接给自身 scoped write 更危险。审查依据见 `checklists.md` §Agent 权限 第 96 行 |
| **description 不含关键约束** | description 是 available_agents 中唯一可见内容，子代理仅凭此决定行为 | 在 description 末尾加入关键行为约束（如"首次响应必须输出模式声明"） |
| **不重启就测试** | agent `.md` 修改后不会在当前 session 生效，测试始终失败 | 改 agent 后告知用户重启 opencode |
| **规则藏在描述后面** | 模型优先执行用户请求而非 prompt 体中的规则 | 编号的强制规则放在 prompt 顶部，描述性内容放后面 |
| **新技能直接标 1.0.0** | 未经真实使用验证就标记为正式版 | 未经验证的新技能从 `0.1.0` 起步，稳定后再升 `1.0.0` |
| **MINOR 膨胀不跃迁 MAJOR** | 同一 MAJOR 下 MINOR 累积到 15+ 仍不升 MAJOR，版本号失去语义含义——1.18.2 和 2.15.1 无法直观体现技能成熟度 | MINOR ≥ 10 时审视是否值得 MAJOR 跃迁。MAJOR 应代表显著的能力阶段，而非技术上的"不兼容变更" |
| **改技能不主动触发审查** | 修改技能结构/核心逻辑后直接结束，错过审查时机 | 结构重组、核心逻辑变更或权限调整后，主动询问用户是否启动审查 |
| **把"何时使用"当注释** | 误认为 `## 何时使用` 是写给人类看的文档，AI 实际将它作为触发条件指令执行 | 将"何时使用"视为核心规则的补充路由逻辑，与核心规则一同放在 prompt 前部，不要单独后移 |
| **触发条件用精确短语表** | `## 何时使用` 写成 `\| 模式 \| 触发词 \|` 表格+精确短语列表（如 `"创建项目骨架"、"scaffold init"`），AI 只能精确匹配，无法泛化理解语义 | 用自然语言描述触发场景（如 `用户想要创建新技能或 agent 时`），让 AI 凭语义判断 |
| **辅助脚本放在 src/ 而非 scripts/** | 技能使用 `src/`、`lib/` 等非标目录名存放脚本，不符合 opencode 约定 | 统一使用 `scripts/` 目录，`src/` 不被识别为脚本目录 |
| **脚本依赖缺 package.json** | 脚本用 `require('xxx')` 但 `scripts/` 下无 `package.json`，installer 无法安装依赖 | 有外部依赖的脚本必须配套 `scripts/package.json`，依赖写入 `dependencies` 字段 |
| **缺少面向用户的 FAQ** | SKILL.md 的"常见陷阱"表是给 AI 读的系统提示，普通用户不会翻那里。遇到问题不知所措 | 在 `setup.md` 或独立文档中添加 FAQ，覆盖安装/配置/故障排除等常见场景 |
| **AI 做机械操作** | 检测/对比/计数/格式编排等确定性操作由 AI 手动做，耗时 tokens 且容易漏 | 提取为 `scripts/*.mjs`，脚本干机械活，AI 只做认知判断（总结/分类/决策） |
| **动态值破坏 KV 缓存** | system prompt 中嵌入 `{today}`、`{date}`、`{user}` 等动态模板变量，每次 session prompt 前缀都不同，LLM KV cache 全量失效 | 保持 system prompt 静态，动态内容通过 tool 调用结果或消息注入。`{today}` 换成 `memory --action read --target daily` 等方式运行时获取 |
| **运行时配置泄漏** | 技能有本地配置文件（如 `packager.json`），但未在 `_meta.json` 声明 `excludeFiles`，打包时被带进发布包 | `validate-skill.mjs` META-005 自动检测漏声明的 *.json 文件；已拦截时 `_meta.json` 加 `excludeFiles: ["xxx.json"]` |
| **示例暴露真实敏感数据** | 常见陷阱/示例/注释中写死真实用户名、路径、API key，FreeFileSync 同步到多设备或个人发布时泄漏 | 一律用 `<用户名>`、`<path>`、`<api-key>` 占位符替代；审查时 grep 全仓库确认无残留 |
| **插件提醒无频率限制** | `tool.execute.after` 每次工具调用都追加提醒，AI 被刷屏干扰甚至忽略 | 设置 `MIN_INTERVAL_MS`（如 60s）防刷，受限的工作流只保持一个激活提醒 |
| **tool.execute.before 阻断过宽** | if 条件匹配太泛（如 `args.filePath.includes("secret")`），正常路径也拦截 | 条件应精确匹配（用 `endsWith`、`startsWith`、正则而非 `includes`）|
| **临时文件用系统 temp** | 脚本用 `os.tmpdir()` / `$TEMP` 写临时文件，触发 `external_directory` 弹窗 | 一律用项目自有 `.opencode/.tmp/`，无跨目录风险 |
| **编辑前未读文件** | 假定内存中的文件结构正确，不读当前文件直接编辑——内存与实际文件不同步 | 修改文件前必读一次最新内容。与"文档参照"约束区别：前者侧重参照外部文档规范，前者侧重编辑目标文件本身 |
| **文档引用文件写裸名** | 命令/文档中引用数据文件或脚本只写裸名（如 `session-state.json`），不写相对路径前缀，AI 从项目根找不到 | 一律写完整相对路径 `.opencode/<category>/<file>`，创建侧和读取侧路径保持一致 |
| **subagent 声明 `write: allow`** | Write 工具的权限键是 `edit`，不是 `write`。声明 `write: allow` 不启用任何工具；同时设 `edit: deny` 则 Write 工具被禁用 | 需要写入能力时声明 `edit: allow`。Write/Edit/Patch 统一由 `edit` 键控制（`permission/index.ts:215-224`）。`permission` 直接控制工具出现，不是单纯开关 |
| **改技能不更新 CHANGELOG** | 只改了 SKILL.md/scripts 就结束，CHANGELOG 和版本号都没动，后续无法追踪变更历史 | 每次修改技能文件后同步更新 CHANGELOG.md + 版本号（`_meta.json` + SKILL.md frontmatter） |
| **损坏的测试文件留在源目录** | 测试文件已损坏或过时，但未删除或标记，新人看到以为项目质量有问题 | 发布前清理无效测试文件；若有意保留则加注释或放 `.opencode/.tmp/` |
| **创建特定类型技能的经验未沉淀** | 创建 chartkit（图表生成）这类特殊技能后，其特有教训（如 CSV 格式多样性、auto_recommend 时序、JSON 编码）未回写到 creator 共同陷阱 | 创建非常规技能后，将特有陷阱合并到 creator common-traps.md 中供后续参照 |
| **依赖不在采样文件列表中的辅助文件** | 技能加载时 `skill` tool 只列出最多 10 个辅助文件。若关键脚本或参考文件排在第 11+，AI 无法通过文件列表发现 | SKILL.md 正文中显式引用关键辅助文件的路径（如 `scripts/my-script.mjs`）。或将最关键文件放在目录根以减少命名排序竞争 |
