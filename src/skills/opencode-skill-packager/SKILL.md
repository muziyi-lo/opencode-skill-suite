---
name: opencode-skill-packager
slug: opencode-skill-packager
version: 1.2.0
description: 将 skill 目录打包为 zip 发布包，自动生成 _meta.json 并验证包内容一致性。
---

## 何时使用

用户要求打包技能、创建发布包、生成 zip、准备分发时触发。

## 数据存储

打包输出到 `MySKILLs/{slug}-{version}.zip`，同时更新技能目录的 `_meta.json`。

## 核心规则

1. 读取 `{skill-dir}/SKILL.md` frontmatter 的 `slug` 和 `version`；缺少任意一个则报错。
2. `_meta.json` 存在时保留已有扩展字段（name/displayName/description/license/tags），只更新 `slug`、`version`、`publishedAt`。若 slug 或 version 与 SKILL.md 不一致则报错。
3. 打包前先移除 `MySKILLs/{slug}-*.zip`，确保只保留最新版。
4. 使用 `Get-ChildItem -Path $skillDir | Compress-Archive` 直接打包——禁止 `cd &&` 混合语法。
5. 打包后逐项验证：_meta.json slug/version 与文件名匹配 → SKILL.md slug 与 _meta.json 一致 → 文件列表与源目录一致 → 如有 `agents/` 则确认包内对应文件存在。
6. 验证通过后输出 `📦 {slug}-{version}.zip` 并显示包内文件清单。任意失败则报错不输出。

格式详情见 `references/schema.md`，命令见 `setup.md`。

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| cd && Compress-Archive | PowerShell 不支持 `&&` | 用 `Get-ChildItem \| Compress-Archive` 管道 |
| zip 含多余文件 | 未清理临时文件 | 只打包技能目录 |
| version 不匹配 | SKILL.md vs _meta.json 不一致 | 以 SKILL.md frontmatter 为准 |

## 反馈

在项目仓库提交 Issue 或 PR。
