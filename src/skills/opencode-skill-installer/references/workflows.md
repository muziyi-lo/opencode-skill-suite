# 工作流参考

## 安装工作流

```
用户提供 zip 路径 → 解压到 .opencode/.tmp/
→ 检测结构（flat/single/multi）+ 检测 agents/
→ 提取技能名（3 层回退）+ 裁剪版本号 + 小写化 + 空格→连字符
→ 一次性展示所有技能摘要（含配套 agent）
→ 用户确认 + 选择安装位置（项目/全局）
→ 【新增】检查目标 .opencode/skills/<name>/ 是否已存在
   ├─ 已存在 → 询问覆盖/跳过
   └─ 不存在 → 继续
→ 创建目录 + 修正 SKILL.md name（小写+空格处理+与目录名一致）
→ 完整复制到目标目录
→ 自动创建/更新 opencode.json：写入 skills.<name> = "allow"
→ 安装配套 agent（若存在 agents/），已存在则询问覆盖
→ 清理临时目录
→ 验证完整性（SKILL.md ✓ frontmatter ✓ 命名 ✓ 文件清单 ✓ opencode.json ✓ agent ✓）
→ 输出结果汇总
```

## 查询工作流

```
用户触发查询 → 批量扫描路径查找 *.zip 或单个指定 zip
→ 解压到 .opencode/.tmp/query/<zipname>/
→ 检测结构 + 读取 frontmatter + 提取 slug
→ 清理临时目录
→ 展示结果（按 zip 归组，含技能名、描述、结构类型）
→ 询问「是否安装某个 zip/skill？」→ 跳转到安装流程
```

## 卸载工作流

```
用户触发卸载 → 检测是否指定技能名
→ 未指定 → 列出所有已安装技能供选择
→ 已指定 → 同时检查项目 .opencode/skills/<name>/ 和全局位置
→ 展示检测结果（位置 + opencode.json 条目 + 配套 agent）
→ 用户确认
→ 删除选中位置的技能目录
→ 清理 opencode.json 中的 skills.<name> 条目（如文件不存在则跳过）
→ 询问是否一并删除同名校 agent（如有）
→ 输出结果
```
