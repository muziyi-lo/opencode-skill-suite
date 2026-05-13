---
name: opencode-skill-packager
slug: opencode-skill-packager
version: 1.1.0
description: 将 skill 目录打包为 zip 发布包，自动生成 _meta.json 并验证包内容一致性。
---

## 何时使用

用户要求打包技能、创建发布包、生成 zip、准备分发时触发。用户提供技能目录路径或名称。

## 架构

```
opencode-skill-packager/
├── SKILL.md      # 核心指令
├── setup.md      # 集成指南
└── references/
    └── schema.md # _meta.json 字段说明
```

## 核心规则

### 1. 提取技能信息
从 `{skill-dir}/SKILL.md` frontmatter 读取 `name`、`slug`、`version`。若不存在则报错。

### 2. 创建 _meta.json
包内必须包含 `_meta.json`，格式：

```json
{
  "ownerId": "kn7a4249ckhw6m3gfq7hspvk9s82jsbp",
  "slug": "{slug}",
  "version": "{version}",
  "publishedAt": 当前时间戳
}
```

若技能目录已有 `_meta.json`，验证 `slug` 和 `version` 与 SKILL.md frontmatter 一致，不一致则报错。

### 3. 打包为 zip
- zip 文件名：`{slug}-{version}.zip`
- zip 内包含 SKILL.md、_meta.json 及所有子目录和文件（含 `references/`、`agents/` 等）
- 输出到 `MySKILLs/` 目录
- **正确打包命令**（避免 `cd &&` 混合语法）：
  ```powershell
  $skillDir = "C:\path\to\skill"
  $destPath = "C:\path\to\MySKILLs\{slug}-{version}.zip"
  Get-ChildItem -Path $skillDir | Compress-Archive -DestinationPath $destPath -Force
  ```
- **禁止使用** `cd ... && Compress-Archive`（PowerShell 不支持 `&&` 作为命令分隔符）

### 4. 验证包内容
- zip 内 `_meta.json` 的 slug 和 version 与文件名匹配
- zip 内 `SKILL.md` 的 name/slug 与 _meta.json 一致
- zip 内文件列表与技能目录一致
- 若技能目录含 `agents/`，确认 zip 内 `agents/` 也存在且文件对应

### 5. 输出结果

```
📦 {slug}-{version}.zip
├── _meta.json
├── SKILL.md
├── agents/ (如有)
├── references/ (如有)
├── ... (其他文件)
✅ 验证通过
```

### 6. 打包同时包含该技能对应的 zip 包，并移除旧的 zip 包

## 快速参考

| 操作 | 命令 |
|------|------|
| 读取 frontmatter | `(Get-Content "SKILL.md" -TotalCount 10) -match '^slug: '` |
| 获取时间戳 | `[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()` |
| 创建 _meta.json | `@{"ownerId"="...";"slug"=$s;"version"=$v;"publishedAt"=$ts} \| ConvertTo-Json \| Set-Content "_meta.json"` |
| 打包 zip | `$skillDir = "完整路径"; $dest = "MySKILLs\{slug}-{version}.zip"; Get-ChildItem -Path $skillDir \| Compress-Archive -DestinationPath $dest -Force` |
| 验证 zip 内容 | `Expand-Archive + Get-ChildItem` 后逐项对比 |
| 移除旧 zip | `Get-ChildItem "$slug*.zip" \| Remove-Item` |
