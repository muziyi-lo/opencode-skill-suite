# _meta.json 字段说明

## 字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `ownerId` | string | 是 | 发布者标识 `kn7a4249ckhw6m3gfq7hspvk9s82jsbp` |
| `slug` | string | 是 | 与 SKILL.md frontmatter slug 一致 |
| `version` | string | 是 | 与 SKILL.md frontmatter version 一致 |
| `publishedAt` | number | 是 | Unix 毫秒时间戳 |
| `name` | string | 否 | 英文名称 |
| `displayName` | string | 否 | 展示名称（中文等本地化名） |
| `description` | string | 否 | 简短描述 |
| `license` | string | 否 | MIT、Apache-2.0 等 |
| `tags` | string[] | 否 | 分类标签 |
| `excludeFiles` | string[] | 否 | 打包时排除的文件列表（运行时配置，不进发布包） |

## 行为规则

- SKILL.md 的 `slug` / `version` 是唯一真实来源，`_meta.json` 以此为准
- 已有 `_meta.json` 的扩展字段（name/displayName 等）**保留不变**，仅更新 slug/version/publishedAt
