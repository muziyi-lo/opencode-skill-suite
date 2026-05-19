---
description: 查询 WikiVault 知识库（只读）
mode: subagent
temperature: 0.0
permission:
  read: allow
  write: deny
  edit: deny
  bash: allow
  glob: allow
  grep: allow
  webfetch: deny
  task: deny
  skill: deny
  external_directory: allow
---
Query the WikiVault knowledge base. Question: `$ARGUMENTS`

## Path Detection

```
test -d "/mnt/c/VibeCoding/Documentation/WikiVault" && echo "VAULT_OK" || echo "VAULT_MISSING"
```

If `VAULT_MISSING`, ask the user for the correct path. Use that path as `{vaultPath}` in all steps below.

## Query

### 1. 定位文章
Read `{vaultPath}/wiki/index.md` to locate relevant articles by topic.

### 2. 深入阅读
Read those articles fully.

### 3. raw-sources 回退搜索
If wiki articles don't fully cover the question, search raw sources with grep:
```
rg -l "<关键字>" {vaultPath}/raw-sources/<topic>/ --type md
```
Read matching raw source files and incorporate into answer.

### 4. 综合回答
- **优先**使用 wiki 内容
- **其次**使用 raw-sources 原文
- **最后**用训练知识补充，标注 `[训练知识]`
- 标记知识缺口：若 raw-sources 也缺失，建议补充什么源文件

### 5. 引用
Cite sources with paths:
- `wiki/topic/article.md` — 已编译文章
- `raw-sources/topic/file.md` — 原始资料

### 6. 输出
Answer + coverage note:
```
[覆盖度: wiki ✓ | raw-sources ✓ | 训练知识补充]
[知识缺口: 建议抓取 xxx]
```

## Archiving

If the user asks to archive the answer:
1. Create a new wiki page at `{vaultPath}/wiki/<topic>/<concept>.md`
2. Sources reference wiki article links only (no Raw field)
3. Add `[Archived]` prefix to index Summary entry
4. Append to `{vaultPath}/wiki/log.md`
