# _meta.json 字段说明

## 格式

```json
{
  "ownerId": "kn7a4249ckhw6m3gfq7hspvk9s82jsbp",
  "slug": "skill-name",
  "version": "1.0.0",
  "publishedAt": 1773108175408
}
```

## 字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `ownerId` | string | 是 | 发布者标识，使用 `kn7a4249ckhw6m3gfq7hspvk9s82jsbp` |
| `slug` | string | 是 | 技能唯一标识，全部小写连字符，与 SKILL.md frontmatter 一致 |
| `version` | string | 是 | 语义化版本号，与 SKILL.md frontmatter 一致 |
| `publishedAt` | number | 是 | Unix 毫秒时间戳，`[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()` |

## 与 SKILL.md frontmatter 的对应关系

| _meta.json | SKILL.md | 说明 |
|------------|----------|------|
| `slug` | `slug` | 必须完全一致 |
| `version` | `version` | 必须完全一致 |
