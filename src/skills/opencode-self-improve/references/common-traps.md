# 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| 忘记录入 | 事后想不起来细节 | 触发即记自动调用 `/session-learn`，收到本 SKILL.md 时立即执行知识管理流程 |
| 重复条目 | 同事件记了多次 | 写前先搜 Pattern-Key；用规范化键而非原文减少碰撞 |
| 记录无关信息 | 太琐碎 | 只记"下次 session 值得知道"的，其余跳过 |
| Pattern-Key 碰撞 | 不同事件选了相同键 | 键名要足够具体，含范畴前缀（如 `ts-`、`network-`、`git-`） |
| ERRORS.md 膨胀 | 无自动归档 | 定期检查 Status=resolved 的条目，手动清理或标记 wont_fix |
| 冷知识失联 | 归档后遗忘可 grep | 在本 SKILL.md 常见陷阱中保留概括性提示，含 ARCHIVED 条目 ID |
| 成本失控 | 频繁全文搜索 | 限制到 2-3 个关键词、单条子任务 grep ≤1 次 |
| 漏标 Scope | 不区分条目类型，跨项目经验被归档 | 写入时检查 Scope 字段；cross-project/opencode-self 永不归档 |
| 跳过 verified | 标记 fixed 后未验证修复有效性 | 必须走 new → fixed → verified，fixed 后描述验证方法 |
| **以记录替代修复** | 用户说"修复 X"时直接记录 learning 而非修源码 | 先修源码/配置，再（可选）记录 learning，不可用记录替代修复 |
| **命令步骤描述手动操作** | session-learn 列出 5 步手动流程，但 learnings.mjs add 脚本已全覆盖 | 命令应改为准备 JSON → pipe 给脚本 → 解析报告 → 执行晋升/归档 |
| **命令/agent 文件不同步** | skill 源文件（`commands/`、`agents/`）已修改但 `.opencode/commands/`、`.opencode/agents/` 部署副本未更新，审查时误判为"高严重度问题"实为副本滞后 | 修改源文件后立即同步部署副本（`cpSync`）；考虑由 installer 或 validate 脚本自动检测差异 |
| **无界重试烧 token** | 同一操作反复失败后不停止，继续重试消耗大量 token | 遵循电路熔断约束：连续 3 次失败后停止，文档化，问人类。熔断后自动触发 `/session-learn` 记录失败序列 |
| **误以为 skill() 在 system prompt 中注入全量内容** | session-start 优化时声称节省 91KB 技能加载，但 system prompt 仅含 name+description 索引，91KB 从未进入上下文 | 查阅 `packages/core/src/tool/skill.ts` 和 `packages/opencode/src/session/system.ts` 确认注入范围，不假设加载机制 |
| **session-start 中批量 skill() 加载是反优化** | 在 session-start 步骤 3 加「调用 skill() 加载所有技能」指令，导致 5 个全量 SKILL.md（~30KB）进上下文，抵消了 session-brief 的节省 | 启动时只读元数据目录，技能按需加载——AI 需要时自会调用 skill() |
| **不参照文档直接写代码** | 接到代码生成任务后不先读相关文档/约定，直接按默认风格写，违反「文档参照」原则 | 任务要求写代码时，先 grep/glob 寻找相关参考文件，读完再写 |
| **Designer 重复建议** | Designer 多次建议相同修改方向，前次已回滚但未记录 | 回滚时必须写入 skill-bank.json evolution history（`rolledBack: true`），Designer 下次生成时注入到 prompt 防止重复 |
| **Designer 冷启动 empty** | Buffer 为空时 Designer 无法触发 | 首次运行 `--bootstrap` 种子化存量 learnings；连续 3 个 broken session 触发逃生舱 |
| **changeset apply 后语法错误** | declarative 文件修改后 JSON 无法解析或 MD 损坏 | Level 1 即时验证检查 JSON.parse 和文件完整性，失败自动回滚 |
| **LLM 聚类不稳定** | 纯 LLM 聚类可能输出非 JSON、幻觉分组 | 两级策略：一级确定性前缀分组 + 二级 LLM 仅 >3 条目时触发，异常回退到一级结果 |
| **code-proposal 误自动应用** | 把 code-proposal 类型的 changeset 当成 declarative 类型自动 apply | `--apply` 前检查 type 字段，code-proposal/new-skill 不允许自动 apply |
