# Setup — opencode-skill-packager

## 前置条件

- PowerShell 5.0+（`Compress-Archive` 可用）
- 技能目录位于 `.opencode/skills/{slug}/`
- SKILL.md 包含标准 frontmatter（name、slug、version）

## 打包工作流

```
用户提供技能目录或名称
   ↓
读取 SKILL.md frontmatter（slug + version）
   ↓
检查/创建 _meta.json
   ↓
移除旧的 {slug}-*.zip 包
   ↓
打包成 {slug}-{version}.zip
   ↓
验证 zip 内容一致性
   ↓
输出结果汇总
```

## 命名规范

| 部分 | 规则 | 示例 |
|------|------|------|
| zip 文件名 | `{slug}-{version}.zip` | `opencode-skill-packager-1.0.0.zip` |
| zip 内结构 | 与技能目录一致 | SKILL.md、_meta.json、references/ 等 |
| 输出位置 | 项目根目录 | `skill-builder-1.0.5/` |

## 验证清单

- [ ] zip 文件名匹配 `{slug}-{version}`
- [ ] zip 内 `_meta.json slug` 与文件名 slug 一致
- [ ] zip 内 `SKILL.md name` 与 `_meta.json slug` 一致
- [ ] zip 内文件列表与源目录一致
- [ ] 旧版本 zip 已移除
