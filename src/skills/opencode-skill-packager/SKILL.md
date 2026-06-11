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

## 脚本辅助

优先调用 `src/pack.mjs` 完成完整打包流程（读取 frontmatter → 更新 _meta.json → 清理旧包 → 创建 zip → 验证 → 报告），避免手动造命令：

```bash
node .opencode/skills/opencode-skill-packager/src/pack.mjs <skill-dir> [output-dir]
```

AI 负责路径参数和用户交互，脚本执行具体操作。

## 核心规则

6 步打包流程已整合到 `src/pack.mjs`，已涵盖：

| 步骤 | 操作 | 自动化 |
|------|------|--------|
| ① | 读取 SKILL.md frontmatter slug + version | ✅ |
| ② | 更新 _meta.json（保留扩展字段，更新 slug/version/publishedAt） | ✅ |
| ③ | 清理 `MySKILLs/{slug}-*.zip` 旧包 | ✅ |
| ④ | 创建 zip（禁止 `cd &&`，用 `Get-ChildItem \| Compress-Archive`） | ✅ |
| ⑤ | 逐项验证（_meta.json slug/version 一致、SKILL.md slug 一致、文件列表完整、agents/ 存在性） | ✅ |
| ⑥ | 输出结果或报错退出 | ✅ |

格式详情见 `references/schema.md`。

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| cd && Compress-Archive | PowerShell 不支持 `&&` | 使用 `src/pack.mjs` 自动处理 |
| zip 含多余文件 | 未清理临时文件 | 只打包技能目录 |
| version 不匹配 | SKILL.md vs _meta.json 不一致 | 以 SKILL.md frontmatter 为准 |

## 反馈

在 [opencode-skill-suite](https://github.com/anomalyco/opencode-skill-suite) 提交 Issue 或 PR。
