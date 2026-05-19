# 常见陷阱

| 陷阱 | 失败原因 | 修复方法 |
|------|----------|----------|
| 解释 X 是什么 | 模型已经知道 | 解释何时以及如何使用 |
| 描述中使用"当……时使用" | 浪费字符 | 只使用行为动词 |
| 描述中使用关键词列表 | 看起来像垃圾信息 | 一句简洁的话 |
| 内联模板 | 使 SKILL.md 臃肿 | 单独文件 |
| 模糊的"观察"指令 | 会被标记为可疑 | 明确具体的观察数据 |
| 未声明就创建文件 | 安全风险 | 添加数据存储部分 |
| bash 绕过只读 | `bash: allow` 可绕过 `write/edit: deny`（通过 PowerShell Set-Content/Out-File/Remove-Item 间接写入） | 只读 agent 必须设 `bash: deny` |
| task 委托绕过 | `task: allow` 可委托 `general` agent（有 bash）执行命令和写操作 | 约束中显式禁止 task 用于越权操作，仅限 wikivault 知识库查询 |
| **description 不含关键约束** | description 是 available_agents 中唯一可见内容，子代理仅凭此决定行为 | 在 description 末尾加入关键行为约束（如"首次响应必须输出模式声明"） |
| **不重启就测试** | agent `.md` 修改后不会在当前 session 生效，测试始终失败 | 改 agent 后告知用户重启 opencode |
| **规则藏在描述后面** | 模型优先执行用户请求而非 prompt 体中的规则 | 编号的强制规则放在 prompt 顶部，描述性内容放后面 |
