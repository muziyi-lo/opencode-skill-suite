# doc-importer 安装与使用

## 安装

```bash
# 通过 opencode-skill-installer 安装
node .opencode/skills/opencode-skill-installer/scripts/install.mjs <源路径>
```

安装时选择步骤 ⑪ 安装脚本依赖（mammoth、xlsx、pdfjs-dist、fflate）。

## 依赖

`scripts/` 下的工具脚本（html-to-md、office-to-md、import-file）为纯 Node.js 内建 + npm 依赖，无外部系统依赖。

## 常见问题

**Q: 导入后文件在哪？**
A: 你指定的输出路径。本技能不维护自有存储。

**Q: PDF 导入后格式乱？**
A: PDF 解析精度有限（纯文本提取，无表格/图片），这是 pdfjs-dist 的固有限制。

**Q: 重复导入同一 URL 会怎样？**
A: 用 `import-file.mjs --check-dedup <input> <targetDir>` 可在导入前检测重复（按 source.url 和内容 SHA256）。

**Q: 超大 TXT 文件导入不了？**
A: 指定输出路径即可（stdout 模式截断至 50KB，写文件模式无限制）。

## 反馈

在 [opencode-skill-suite](https://cnb.cool/lbaiyu/opencode-skill-suite) 提交 Issue 或 PR。
