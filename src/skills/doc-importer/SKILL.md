---
name: doc-importer
slug: doc-importer
version: 0.3.1
description: "从网页、PDF、API 和剪贴板采集内容，转换为带 UUID 元数据的 markdown 文档，自动注入来源追踪。"
---

## 何时使用

- 用户说"收集/采集/导入/转换这篇内容"时
- 需要把外部内容（网页/PDF/API/笔记）转为本地文档时

## 核心规则

### 1. 输出格式

所有输出文档必须符合 `doc-literacy` 元数据契约：frontmatter 含 `uuid/crypto.randomUUID()`、`title`、`description`、`created/YYYY-MM-DD`、`tags`、`links`、`source: {url, fetchedAt}`。`url` 可能为空（剪贴板场景）。

### 2. 输入处理

| 来源 | 采集方式 | 说明 |
|------|---------|------|
| 网页 URL | `fetch()` + `scripts/readability.js` 提取正文 + `scripts/html-to-md.mjs` 转 md | `fetch()` HTML → Readability 解析 → turndown 转 md |
| 本地 HTML 文件 | `scripts/html-to-md.mjs <input.html> [output.md]` | 直接读取文件并转换 |
| 本地 Office / PDF（.docx/.xlsx/.pptx/.pdf） | `scripts/office-to-md.mjs <输入> [输出]` | 统一调用，见下方说明 |
| 本地 MD/TXT 文件 | `scripts/import-file.mjs --preview <input>` + `scripts/import-file.mjs --commit <input> <output>` | 两步法（见 §3a），避免全文通过 AI output |
| 本地 TXT 文件（纯转换） | `scripts/txt-to-md.mjs <input.txt> [output.md]` | 自动嗅探编码，按空行分段落 |
| API 响应 | 用户提供 JSON/文本 | 直接包装为 markdown |
| 剪贴板 | 用户粘贴文本 | 直接包装为 markdown |

### 3a. 本地 MD/TXT 两步导入

核心原则：不用 `read` 工具读全文再写回（output 2× 费用）。用 `import-file.mjs` 替代：

1. `--preview <input>` → 脚本内读文件，输出 JSON `{title, summary, suggestedTags[], wordCount}`，AI 确认 metadata
2. `--commit <input> <output> --title "..." --description "..." --tags "..."` → 脚本内注入 UUID+frontmatter 并写文件

不适用：HTML→md、Office→md 等格式转换场景。

**多文件批量导入：** 预览多个文件后，向用户汇总展示全部预览结果（标题 + 摘要），逐一询问确认后再 `--commit`。不跳过未问。

### 3. 转换规则

- 网页：`fetch()` HTML → 提取 `<title>` 为标题 → 用 `scripts/html-to-md.mjs` 转正文为 md
- HTML 文件：直接调用 `scripts/html-to-md.mjs <input.html> <output.md>`
- TXT 文件：调用 `scripts/txt-to-md.mjs <input.txt> <output.md>`，自动嗅探编码（BOM → UTF-8 → GBK → Shift-JIS → EUC），按空行分段落，文件名去扩展名为标题
- 剪贴板：用户提供标题，内容逐段转为 markdown
- API：用户说明用途，AI 组织结构
- PDF：**不承诺可读**，PDF 解析精度依赖库支持

### 4. Office / PDF 文档处理

统一调用 `scripts/office-to-md.mjs <输入> [输出]`，依赖装在 `.opencode/node_modules/`（mammoth / xlsx / pdfjs-dist / fflate）。

| 格式 | 方式 |
|------|------|
| `.docx` | mammoth→html→turndown→md（高保真） |
| `.xlsx` | SheetJS 逐 sheet 拼为 markdown 表格 |
| `.pptx` | fflate 解压 ZIP 提取 slide XML 文本（仅文本） |
| `.pdf` | pdfjs-dist 逐页提取文本（纯文本，无表格/图片） |

### 5. 来源追踪

- 网页和 API 导入必须填写 `source.url`
- 剪贴板导入时 `source.url` 留空，`source.fetchedAt` 仍填写
- 保留原始格式特征（代码块、列表、表格）不降级

## 数据存储

输出文档写入用户指定路径（`source.url` 和 `fetchedAt` 记录在 frontmatter）。本技能不维护自有存储。

## 所需权限

| 权限 | 用途 |
|------|------|
| `filesystem.read` | 读取本地 PDF 等文件 |
| `filesystem.write` | 写入转换后的 md 文档 |
| `bash` | Node.js fetch 或外部工具调用 |
| `grep` | 元数据搜索 |

## 常见陷阱

| 陷阱 | 原因 | 解决 |
|------|------|------|
| PDF 转换失败 | Node.js 无原生 PDF→md 能力 | 跳过 PDF 正文提取，仅注入元数据 + 说明无法转换 |
| HTML 提取不干净 | `<nav>`/`<footer>` 等非正文混入 | 优先提取 `<article>` 或 `<main>`，fallback 到 `<body>` |
| 来源 URL 遗漏 | 采集后忘记记录 | 强制要求 `source.url` 字段（剪贴板除外） |
| Office COM 进程残留 | 转换后未关闭 Office 进程，导致后台驻留 | 转换完成后调用 `$process.Quit()` 并 `[System.Runtime.Interopservices.Marshal]::ReleaseComObject()` |
| TXT 编码错误 | 无 BOM 文件编码不确定 | 自动轮询 UTF-8 → GBK → Shift-JIS → EUC-JP → EUC-KR → Big5，含 `�` 即跳过 |
| TXT 超大文件 | 纯文本可能数百 KB，AI 上下文存不下 | stdout 模式截断至 50KB 并注明显告；指定输出路径可获取完整文件 |
| TXT 无结构 | 纯文本无标题/段落标记 | 按空行分割为段落，短段落平铺、长段落标 `## 段落 N` |
| **用 read 工具导入本地文件** | `read` 工具 output 返回全文到对话，output 2× 费用。中型文件（~21KB）单次就浪费 40KB+ output | 用 `import-file.mjs --preview`（脚本内读文件，只输出摘要 JSON），output 仅 ~500 字节 |
| **多文件预览后跳过未确认** | 预览多个文件后自行决定跳过某几篇，未问用户 | 预览后汇总展示全部结果，逐一向用户确认后再 commit |

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
